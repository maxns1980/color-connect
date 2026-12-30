import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

// Stubbed for AI Studio migration (@netlify/functions and @netlify/blobs stripped)
interface HandlerEvent {
  httpMethod: string;
  headers: Record<string, string | undefined>;
  body?: string | null;
  queryStringParameters?: Record<string, string | undefined>;
  rawUrl?: string;
  rawQuery?: string;
}

type HandlerResponse = {
  statusCode: number;
  headers?: Record<string, string>;
  body?: string;
};

type Handler = (event: HandlerEvent) => Promise<HandlerResponse>;

const mockBlobStores = new Map<string, Map<string, unknown>>();
const connectLambda = (_event: HandlerEvent) => {};
const getStore = ({ name }: { name: string }) => {
  let store = mockBlobStores.get(name);
  if (!store) {
    store = new Map<string, unknown>();
    mockBlobStores.set(name, store);
  }
  return {
    get: async (key: string, _opts?: { type?: string }) => store!.get(key) ?? null,
    setJSON: async (key: string, value: unknown) => { store!.set(key, value); },
    delete: async (key: string) => { store!.delete(key); },
  };
};

/**
 * Secure high-score endpoint for Color Connect.
 *
 * Flow:
 *  1. POST { action: "start", mode?: "normal" | "daily" }
 *     -> one-time, HMAC-signed game session token (includes server-assigned
 *        mode and UTC challengeDate for daily runs).
 *  2. POST { action: "submit", token, name, score, moves, maxChain }
 *     -> token, elapsed time, score plausibility, name and rate limits are
 *        verified here, then the score is written to Supabase with the
 *        service-role key (server-side only, from Netlify env vars).
 *        challenge_date is taken strictly from the signed token (null for normal).
 *  3. GET -> current normal top scores (challenge_date IS NULL).
 *     GET ?mode=daily -> today's (UTC) daily challenge top 20.
 *
 * The browser never inserts into Supabase directly any more. The anon key in
 * the client is only used for reading, and RLS must block anon INSERT
 * (see RANKING-SECURITY.md in the project root).
 *
 * Required Netlify environment variables (never hard-code these):
 *  - SCORE_TOKEN_SECRET        long random string used to sign tokens
 *  - SUPABASE_URL              e.g. https://<project-ref>.supabase.co
 *  - SUPABASE_SERVICE_ROLE_KEY service-role / secret key (server only!)
 */

type GameMode = "normal" | "daily";

interface HighScoreEntry {
  name: string;
  score: number;
  date: string;
  challenge_date?: string | null;
}

interface TokenPayload {
  v: 1;
  nonce: string;
  iat: number; // issued-at, unix seconds
  exp: number; // expiry, unix seconds
  mode?: GameMode; // omitted on legacy tokens -> treated as "normal"
  challengeDate?: string | null; // YYYY-MM-DD (UTC) for daily, null for normal
}

const UTC_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const getUtcDateString = (date: Date = new Date()): string =>
  date.toISOString().slice(0, 10);

const getQueryMode = (event: HandlerEvent): string | undefined => {
  if (event.queryStringParameters && typeof event.queryStringParameters.mode === "string") {
    return event.queryStringParameters.mode;
  }
  if (event.rawQuery) {
    return new URLSearchParams(event.rawQuery).get("mode") ?? undefined;
  }
  if (event.rawUrl) {
    try {
      return new URL(event.rawUrl).searchParams.get("mode") ?? undefined;
    } catch {
      return undefined;
    }
  }
  return undefined;
};

const MAX_HIGH_SCORES = 20;
const TOKEN_TTL_SECONDS = 60 * 60; // player may idle on the name form
const MIN_GAME_SECONDS = 5; // a real game cannot produce a score faster
const MAX_SCORE_ABSOLUTE = 100_000;
const MAX_BODY_BYTES = 4096;
const SECURITY_STORE_NAME = "colorConnectSecurity";

// Rate limits per IP per hour. Blobs counters are best-effort (read-modify-
// write can race), which is acceptable for a small game leaderboard.
const START_LIMIT_PER_HOUR = 30;
const SUBMIT_LIMIT_PER_HOUR = 10;

const jsonHeaders = {
  "Content-Type": "application/json",
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
};

const respond = (statusCode: number, body: unknown) => ({
  statusCode,
  headers: jsonHeaders,
  body: JSON.stringify(body),
});

const getConfig = () => {
  const secret = process.env.SCORE_TOKEN_SECRET;
  const supabaseUrl = process.env.SUPABASE_URL?.replace(/\/+$/, "");
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!secret || secret.length < 32 || !supabaseUrl || !serviceRoleKey) {
    return null;
  }
  return { secret, supabaseUrl, serviceRoleKey };
};

const base64UrlEncode = (input: Buffer | string): string =>
  Buffer.from(input).toString("base64url");

const sign = (payloadB64: string, secret: string): string =>
  createHmac("sha256", secret).update(payloadB64).digest("base64url");

const issueToken = (secret: string, mode: GameMode = "normal"): { token: string; challengeDate: string | null } => {
  const now = Math.floor(Date.now() / 1000);
  const challengeDate = mode === "daily" ? getUtcDateString() : null;
  const payload: TokenPayload = {
    v: 1,
    nonce: randomBytes(24).toString("base64url"),
    iat: now,
    exp: now + TOKEN_TTL_SECONDS,
    mode,
    challengeDate,
  };
  const payloadB64 = base64UrlEncode(JSON.stringify(payload));
  return {
    token: `${payloadB64}.${sign(payloadB64, secret)}`,
    challengeDate,
  };
};

const verifyToken = (token: unknown, secret: string): (TokenPayload & { mode: GameMode; challengeDate: string | null }) | null => {
  if (typeof token !== "string" || token.length > 512) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payloadB64, signature] = parts;

  const expected = Buffer.from(sign(payloadB64, secret));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) {
    return null;
  }

  try {
    const payload = JSON.parse(
      Buffer.from(payloadB64, "base64url").toString("utf8"),
    ) as TokenPayload;
    const now = Math.floor(Date.now() / 1000);
    if (payload.v !== 1 || typeof payload.nonce !== "string") return null;
    if (typeof payload.iat !== "number" || typeof payload.exp !== "number") return null;
    if (payload.iat > now + 60) return null; // issued in the future
    if (payload.exp < now) return null; // expired

    // Backwards compatibility: legacy tokens without mode are treated as "normal".
    const mode: GameMode = payload.mode === undefined ? "normal" : payload.mode;
    if (mode !== "normal" && mode !== "daily") return null;

    let challengeDate: string | null = null;
    if (mode === "daily") {
      if (typeof payload.challengeDate !== "string" || !UTC_DATE_RE.test(payload.challengeDate)) {
        return null;
      }
      challengeDate = payload.challengeDate;
    }

    return { ...payload, mode, challengeDate };
  } catch {
    return null;
  }
};

const sha256Hex = (value: string): string =>
  createHash("sha256").update(value).digest("hex");

const getClientIp = (event: HandlerEvent): string => {
  const direct = event.headers["x-nf-client-connection-ip"];
  if (direct) return direct;
  const forwarded = event.headers["x-forwarded-for"];
  if (forwarded) return forwarded.split(",")[0].trim();
  return "unknown";
};

/** Same-origin check: blocks casual cross-site posts. Curl can omit Origin,
 *  so this is only one layer; the token + plausibility checks do the work. */
const isSameOrigin = (event: HandlerEvent): boolean => {
  const origin = event.headers.origin;
  if (!origin) return true;
  const host = event.headers.host;
  if (!host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
};

type SecurityStore = ReturnType<typeof getStore>;

const checkRateLimit = async (
  store: SecurityStore,
  bucket: string,
  ip: string,
  secret: string,
  limit: number,
): Promise<boolean> => {
  const hourBucket = Math.floor(Date.now() / 3_600_000);
  const key = `rate/${bucket}/${sha256Hex(`${secret}:${ip}`)}/${hourBucket}`;
  try {
    const current = (await store.get(key, { type: "json" })) as
      | { count?: number }
      | null;
    const count = typeof current?.count === "number" ? current.count : 0;
    if (count >= limit) return false;
    await store.setJSON(key, { count: count + 1 });
    return true;
  } catch (error) {
    // Fail open on storage errors so a Blobs outage does not break the game;
    // token + plausibility checks still apply.
    console.error("Rate limit check failed:", error);
    return true;
  }
};

const validateName = (raw: unknown): string | null => {
  if (typeof raw !== "string") return null;
  const name = raw.trim().replace(/\s+/g, " ");
  const length = [...name].length;
  if (length < 1 || length > 15) return null;
  // Letters (incl. Polish), digits, space and a few safe punctuation marks.
  if (!/^[\p{L}\p{N}][\p{L}\p{N} ._'’-]*$/u.test(name)) return null;
  return name;
};

/**
 * Score plausibility, derived from the game mechanics:
 *  - 60 s base time, chains of 4+ add +2..+12 s,
 *  - points per chain = chainLength^2 * 10, bomb bonuses are +10/+5 per ball,
 *    so every legitimate total is a multiple of 5,
 *  - each move locks the board for dissolve+fall animation (300+350 ms),
 *    so moves cannot arrive faster than ~0.65 s each, plus dragging time.
 * The caps are deliberately generous for a very good player; they exist to
 * reject absurd forged scores (e.g. 999999 after 3 seconds), not to judge
 * borderline legitimate play.
 */
const isPlausibleScore = (
  score: unknown,
  moves: unknown,
  maxChain: unknown,
  elapsedSeconds: number,
): boolean => {
  if (typeof score !== "number" || !Number.isInteger(score)) return false;
  if (typeof moves !== "number" || !Number.isInteger(moves)) return false;
  if (typeof maxChain !== "number" || !Number.isInteger(maxChain)) return false;

  if (score <= 0 || score > MAX_SCORE_ABSOLUTE) return false;
  if (score % 5 !== 0) return false;
  if (moves < 1 || moves > 400) return false;
  if (maxChain < 2 || maxChain > 48) return false; // board is 8x6 = 48 cells
  if (elapsedSeconds < MIN_GAME_SECONDS) return false;

  const maxMovesByTime = Math.floor(elapsedSeconds / 0.65) + 5;
  if (moves > maxMovesByTime) return false;

  // Per-move cap: a 17-ball chain is 2890 points before bomb bonuses.
  if (score > moves * 3000) return false;

  // Sustained-rate cap: 600 pts/s means e.g. an 8-chain (640 pts) roughly
  // every second including animation, for the whole game. Very generous.
  if (score > 2000 + elapsedSeconds * 600) return false;

  return true;
};

const supabaseHeaders = (serviceRoleKey: string): Record<string, string> => {
  const headers: Record<string, string> = {
    apikey: serviceRoleKey,
    "Content-Type": "application/json",
  };
  // Legacy service-role JWTs are also sent as Bearer; new sb_secret_ keys
  // must only go in the apikey header.
  if (!serviceRoleKey.startsWith("sb_")) {
    headers.Authorization = `Bearer ${serviceRoleKey}`;
  }
  return headers;
};

const fetchTopScores = async (
  supabaseUrl: string,
  serviceRoleKey: string,
  challengeDate: string | null = null,
): Promise<HighScoreEntry[]> => {
  const filter =
    challengeDate === null
      ? "challenge_date=is.null"
      : `challenge_date=eq.${encodeURIComponent(challengeDate)}`;
  const response = await fetch(
    `${supabaseUrl}/rest/v1/high_scores?select=name,score,date&${filter}&order=score.desc&limit=${MAX_HIGH_SCORES}`,
    { headers: supabaseHeaders(serviceRoleKey) },
  );
  if (!response.ok) {
    throw new Error(`Supabase read failed with status ${response.status}`);
  }
  const data = (await response.json()) as HighScoreEntry[];
  return Array.isArray(data) ? data : [];
};

const insertScore = async (
  supabaseUrl: string,
  serviceRoleKey: string,
  entry: HighScoreEntry,
): Promise<void> => {
  const response = await fetch(`${supabaseUrl}/rest/v1/high_scores`, {
    method: "POST",
    headers: {
      ...supabaseHeaders(serviceRoleKey),
      Prefer: "return=minimal",
    },
    body: JSON.stringify(entry),
  });
  if (!response.ok) {
    throw new Error(`Supabase insert failed with status ${response.status}`);
  }
};

/** Server-side date, DD.MM.YYYY, matching the format the UI already shows. */
const todayFormatted = (): string => {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/London",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).formatToParts(new Date());
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${get("day")}.${get("month")}.${get("year")}`;
};

const handler: Handler = async (event: HandlerEvent) => {
  if (event.httpMethod === "OPTIONS") {
    return { statusCode: 204, headers: jsonHeaders };
  }

  if (!isSameOrigin(event)) {
    return respond(403, { message: "Forbidden." });
  }

  const config = getConfig();
  if (!config) {
    console.error(
      "Missing SCORE_TOKEN_SECRET (min 32 chars), SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY env var.",
    );
    return respond(503, { message: "High scores are not configured." });
  }

  if (event.httpMethod === "GET") {
    try {
      const requestedMode = getQueryMode(event);
      const challengeDate = requestedMode === "daily" ? getUtcDateString() : null;
      const scores = await fetchTopScores(
        config.supabaseUrl,
        config.serviceRoleKey,
        challengeDate,
      );
      return respond(200, scores);
    } catch (error) {
      console.error("Error reading high scores:", error);
      return respond(502, { message: "Failed to retrieve high scores." });
    }
  }

  if (event.httpMethod !== "POST") {
    return respond(405, { message: "Method not allowed." });
  }

  if (!event.body || event.body.length > MAX_BODY_BYTES) {
    return respond(400, { message: "Invalid request body." });
  }

  let body: Record<string, unknown>;
  try {
    body = JSON.parse(event.body) as Record<string, unknown>;
  } catch {
    return respond(400, { message: "Invalid JSON." });
  }

  connectLambda(event);
  const store = getStore({ name: SECURITY_STORE_NAME });
  const ip = getClientIp(event);

  if (body.action === "start") {
    if (body.mode !== undefined && body.mode !== "normal" && body.mode !== "daily") {
      return respond(400, { message: "Invalid game mode." });
    }
    const mode: GameMode = body.mode === "daily" ? "daily" : "normal";
    const allowed = await checkRateLimit(
      store, "start", ip, config.secret, START_LIMIT_PER_HOUR,
    );
    if (!allowed) {
      return respond(429, { message: "Too many games started. Try again later." });
    }
    const issued = issueToken(config.secret, mode);
    return respond(200, {
      token: issued.token,
      mode,
      challengeDate: issued.challengeDate,
    });
  }

  if (body.action === "submit") {
    const allowed = await checkRateLimit(
      store, "submit", ip, config.secret, SUBMIT_LIMIT_PER_HOUR,
    );
    if (!allowed) {
      return respond(429, { message: "Too many submissions. Try again later." });
    }

    const payload = verifyToken(body.token, config.secret);
    if (!payload) {
      return respond(401, { message: "Invalid or expired game session." });
    }

    const name = validateName(body.name);
    if (!name) {
      return respond(400, { message: "Invalid player name." });
    }

    const elapsedSeconds = Math.floor(Date.now() / 1000) - payload.iat;
    if (!isPlausibleScore(body.score, body.moves, body.maxChain, elapsedSeconds)) {
      return respond(422, { message: "Score rejected." });
    }
    const score = body.score as number;

    // One-time token: reserve the nonce before inserting. The installed
    // @netlify/blobs version has no conditional write, so this is
    // check-then-set on a strongly consistent store; two submissions with
    // the same token in the exact same instant could both pass, which the
    // rate limit and plausibility caps still bound.
    const nonceKey = `used-nonces/${sha256Hex(payload.nonce)}`;
    try {
      const existing = await store.get(nonceKey, { type: "json" });
      if (existing) {
        return respond(409, { message: "This game session was already submitted." });
      }
      await store.setJSON(nonceKey, { usedAt: new Date().toISOString() });
    } catch (error) {
      console.error("Nonce reservation failed:", error);
      return respond(502, { message: "Failed to submit score." });
    }

    // challenge_date is taken strictly from the server-signed token, never from the client body.
    const challengeDate = payload.challengeDate;

    try {
      await insertScore(config.supabaseUrl, config.serviceRoleKey, {
        name,
        score,
        date: todayFormatted(),
        challenge_date: challengeDate,
      });
    } catch (error) {
      console.error("Error inserting high score:", error);
      // Release the nonce so the player can retry after a transient failure.
      try {
        await store.delete(nonceKey);
      } catch {
        // ignore; token expiry will bound the damage
      }
      return respond(502, { message: "Failed to submit score." });
    }

    try {
      const scores = await fetchTopScores(
        config.supabaseUrl,
        config.serviceRoleKey,
        challengeDate,
      );
      return respond(200, scores);
    } catch {
      // The score was saved; the client will re-read the ranking itself.
      return respond(200, []);
    }
  }

  return respond(400, { message: "Unknown action." });
};

export { handler };
