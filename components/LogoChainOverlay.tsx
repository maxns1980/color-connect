import React, { useEffect, useRef, useState } from 'react';
import { BALL_COLORS } from '../constants';
import { BALL_EXPLOSION_PALETTES } from '../lib/explosions';

interface OrbitAnchor {
  nx: number; // normalized [0..1] X inside the overlay canvas
  ny: number; // normalized [0..1] Y inside the overlay canvas
  entryDx: number; // normalized entry offset X
  entryDy: number; // normalized entry offset Y
}

interface BurstParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  sparkle: boolean;
}

interface LogoChainOverlayProps {
  children: React.ReactNode;
}

// 6 anchors framing the main menu TitleLogo spot before it zooms in.
const ORBIT_ANCHORS: readonly OrbitAnchor[] = [
  { nx: 0.14, ny: 0.24, entryDx: -0.22, entryDy: -0.34 }, // yellow (top-left)
  { nx: 0.50, ny: 0.10, entryDx: -0.04, entryDy: -0.36 }, // red (top-center)
  { nx: 0.86, ny: 0.24, entryDx: 0.22, entryDy: -0.32 }, // blue (top-right)
  { nx: 0.90, ny: 0.72, entryDx: 0.24, entryDy: 0.28 }, // white (bottom-right)
  { nx: 0.50, ny: 0.90, entryDx: 0.04, entryDy: 0.36 }, // black (bottom-center)
  { nx: 0.10, ny: 0.72, entryDx: -0.24, entryDy: 0.28 }, // green (bottom-left)
];

// One-shot entrance timeline (ms) — NO looping.
const FLY_IN_END_MS = 620;
const CONNECT_END_MS = 1420;
const RING_DURATION_MS = 460;
const BALL_POP_MS = 180;
const MAX_TOTAL_MS = 2700;

function easeOutCubic(t: number): number {
  const p = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - p, 3);
}

function easeOutBack(t: number): number {
  const p = Math.max(0, Math.min(1, t));
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2);
}

function drawGlossyBall(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  colorKey: (typeof BALL_COLORS)[number],
  alpha: number,
  pulse: number
) {
  if (alpha <= 0.01 || radius <= 0.5) return;
  const palette = BALL_EXPLOSION_PALETTES[colorKey];
  const r = radius * (1 + pulse * 0.24);

  ctx.save();
  ctx.globalAlpha = alpha;

  // Soft outer halo
  const halo = ctx.createRadialGradient(x, y, r * 0.25, x, y, r * 2.0);
  halo.addColorStop(0, palette.light);
  halo.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.globalAlpha = alpha * (0.3 + pulse * 0.38);
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(x, y, r * 2.0, 0, Math.PI * 2);
  ctx.fill();

  // Sphere body
  ctx.globalAlpha = alpha;
  const body = ctx.createRadialGradient(x - r * 0.34, y - r * 0.36, r * 0.1, x, y, r);
  body.addColorStop(0, palette.core);
  body.addColorStop(0.45, palette.main);
  body.addColorStop(1, palette.dark);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();

  // Crisp rim so black & white orbs stand out clearly on any backdrop
  ctx.strokeStyle = colorKey === 'black' ? 'rgba(203,213,225,0.78)' : 'rgba(255,255,255,0.58)';
  ctx.lineWidth = Math.max(0.9, r * 0.12);
  ctx.stroke();

  // Specular highlight droplet
  ctx.fillStyle = '#FFFFFF';
  ctx.globalAlpha = alpha * 0.8;
  ctx.beginPath();
  ctx.ellipse(x - r * 0.32, y - r * 0.34, r * 0.28, r * 0.18, -0.55, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawFourPointStar(ctx: CanvasRenderingContext2D, r: number) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const rad = i % 2 === 0 ? r : r * 0.32;
    const a = (i * Math.PI) / 4;
    const px = Math.cos(a) * rad;
    const py = Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

/**
 * One-shot main menu logo entrance animation (no looping):
 * 6 colored balls fly in -> connect with a glowing chain -> burst ->
 * the wrapped TitleLogo zooms smoothly from the distance to its resting size
 * and remains motionless. Easily removable by deleting this file and unwrapping
 * `<TitleLogo />` in `App.tsx`.
 */
const LogoChainOverlay: React.FC<LogoChainOverlayProps> = ({ children }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [logoRevealed, setLogoRevealed] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    return Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  });

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      setLogoRevealed(true);
      return;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      setLogoRevealed(true);
      return;
    }

    let width = 0;
    let height = 0;
    let rafId: number | null = null;
    let startTs = 0;
    let lastTs = 0;
    let burstSpawned = false;
    let particles: BurstParticle[] = [];

    const resize = () => {
      const rect = container.getBoundingClientRect();
      width = Math.max(120, Math.round(rect.width));
      height = Math.max(70, Math.round(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    resizeObserver?.observe(container);

    const getAnchorPoints = () =>
      ORBIT_ANCHORS.map((a) => ({
        x: a.nx * width,
        y: a.ny * height,
      }));

    const spawnBurst = (points: { x: number; y: number }[]) => {
      particles = [];
      points.forEach((pt, idx) => {
        const colorKey = BALL_COLORS[idx];
        const palette = BALL_EXPLOSION_PALETTES[colorKey];
        const count = 10;
        for (let i = 0; i < count; i++) {
          const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
          const speed = 52 + Math.random() * 105;
          particles.push({
            x: pt.x,
            y: pt.y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            size: 2.4 + Math.random() * 3.6,
            color: i % 3 === 0 ? '#FFFFFF' : i % 2 === 0 ? palette.light : palette.main,
            life: 0,
            maxLife: 0.58 + Math.random() * 0.4,
            sparkle: i % 3 === 0,
          });
        }
      });
    };

    const drawFrame = (ts: number) => {
      if (startTs === 0) startTs = ts;
      const dt = lastTs === 0 ? 0.016 : Math.min(0.05, Math.max(0, (ts - lastTs) / 1000));
      lastTs = ts;
      const elapsed = ts - startTs;

      ctx.clearRect(0, 0, width, height);

      const ballRadius = Math.max(7, Math.min(11.5, width * 0.023));
      const basePoints = getAnchorPoints();

      const orbs = ORBIT_ANCHORS.map((anchor, i) => {
        const stagger = i * 52;
        const flyProgress = Math.max(
          0,
          Math.min(1, (elapsed - stagger) / (FLY_IN_END_MS - 200))
        );
        const eased = easeOutBack(flyProgress);
        const startX = (anchor.nx + anchor.entryDx) * width;
        const startY = (anchor.ny + anchor.entryDy) * height;
        const targetX = basePoints[i].x;
        const targetY = basePoints[i].y;
        const bob =
          elapsed >= FLY_IN_END_MS && elapsed < CONNECT_END_MS
            ? Math.sin(elapsed * 0.009 + i * 1.1) * 2.5
            : 0;
        return {
          x: startX + (targetX - startX) * eased,
          y: startY + (targetY - startY) * eased + bob,
          visible: flyProgress > 0.02,
          flyAlpha: Math.min(1, flyProgress * 1.7),
        };
      });

      // Chain line sweep across [FLY_IN_END_MS .. CONNECT_END_MS]
      if (elapsed >= FLY_IN_END_MS && elapsed < CONNECT_END_MS + 320) {
        const connectPhase = Math.max(
          0,
          Math.min(1, (elapsed - FLY_IN_END_MS) / (CONNECT_END_MS - FLY_IN_END_MS))
        );
        const fadeOut =
          elapsed >= CONNECT_END_MS
            ? Math.max(0, 1 - (elapsed - CONNECT_END_MS) / 260)
            : 1;
        const totalSegments = ORBIT_ANCHORS.length - 1;
        const exactSeg = connectPhase * totalSegments;

        if (fadeOut > 0.01 && exactSeg > 0) {
          ctx.save();
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';

          for (let s = 0; s < totalSegments; s++) {
            const segT = Math.max(0, Math.min(1, exactSeg - s));
            if (segT <= 0) break;
            const p0 = orbs[s];
            const p1 = orbs[s + 1];
            const ex = p0.x + (p1.x - p0.x) * easeOutCubic(segT);
            const ey = p0.y + (p1.y - p0.y) * easeOutCubic(segT);
            const c0 = BALL_EXPLOSION_PALETTES[BALL_COLORS[s]].main;
            const c1 = BALL_EXPLOSION_PALETTES[BALL_COLORS[s + 1]].light;

            const grad = ctx.createLinearGradient(p0.x, p0.y, ex, ey);
            grad.addColorStop(0, c0);
            grad.addColorStop(1, c1);

            ctx.globalAlpha = 0.45 * fadeOut;
            ctx.strokeStyle = grad;
            ctx.lineWidth = Math.max(5.5, ballRadius * 0.94);
            ctx.beginPath();
            ctx.moveTo(p0.x, p0.y);
            ctx.lineTo(ex, ey);
            ctx.stroke();

            ctx.globalAlpha = 0.92 * fadeOut;
            ctx.strokeStyle = '#FFFFFF';
            ctx.lineWidth = Math.max(1.9, ballRadius * 0.3);
            ctx.beginPath();
            ctx.moveTo(p0.x, p0.y);
            ctx.lineTo(ex, ey);
            ctx.stroke();
          }
          ctx.restore();
        }
      }

      // Trigger burst and start zooming the logo in from the distance
      if (elapsed >= CONNECT_END_MS && !burstSpawned) {
        burstSpawned = true;
        spawnBurst(orbs.map((o) => ({ x: o.x, y: o.y })));
        setLogoRevealed(true);
      }

      // Expanding shockwave rings from all 6 balls at burst
      if (elapsed >= CONNECT_END_MS && elapsed < CONNECT_END_MS + RING_DURATION_MS) {
        const ringT = (elapsed - CONNECT_END_MS) / RING_DURATION_MS;
        const ringAlpha = (1 - ringT) * 0.7;
        ctx.save();
        basePoints.forEach((pt, idx) => {
          const palette = BALL_EXPLOSION_PALETTES[BALL_COLORS[idx]];
          ctx.globalAlpha = ringAlpha;
          ctx.strokeStyle = palette.ring;
          ctx.lineWidth = Math.max(1.2, (1 - ringT) * 3.2);
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, ballRadius * (0.9 + ringT * 2.8), 0, Math.PI * 2);
          ctx.stroke();
        });
        ctx.restore();
      }

      // Draw balls before and during brief pop-out
      if (elapsed < CONNECT_END_MS + BALL_POP_MS) {
        const connectPhase =
          elapsed >= FLY_IN_END_MS
            ? Math.max(
                0,
                Math.min(1, (elapsed - FLY_IN_END_MS) / (CONNECT_END_MS - FLY_IN_END_MS))
              )
            : 0;
        const popT =
          elapsed >= CONNECT_END_MS
            ? Math.min(1, (elapsed - CONNECT_END_MS) / BALL_POP_MS)
            : 0;

        orbs.forEach((orb, idx) => {
          if (!orb.visible) return;
          const threshold = idx / (ORBIT_ANCHORS.length - 1);
          const linkedDist = Math.abs(connectPhase - threshold);
          const pulse =
            elapsed >= FLY_IN_END_MS && elapsed < CONNECT_END_MS && linkedDist < 0.14
              ? 1 - linkedDist / 0.14
              : 0;
          const alpha = orb.flyAlpha * (1 - popT);
          const radius = ballRadius * (1 + popT * 0.42);
          drawGlossyBall(ctx, orb.x, orb.y, radius, BALL_COLORS[idx], alpha, pulse);
        });
      }

      // Update & draw burst particles
      if (particles.length > 0) {
        const nextParticles: BurstParticle[] = [];
        for (const p of particles) {
          p.life += dt;
          if (p.life >= p.maxLife) continue;
          const pt = p.life / p.maxLife;
          const drag = Math.exp(-3.1 * dt);
          p.vx *= drag;
          p.vy = p.vy * drag + 52 * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          const alpha = Math.max(0, 1 - Math.pow(pt, 1.45));
          const sz = Math.max(0.8, p.size * (1 - pt * 0.45));

          ctx.save();
          ctx.globalAlpha = alpha * 0.92;
          ctx.translate(p.x, p.y);
          ctx.fillStyle = p.color;
          if (p.sparkle) {
            ctx.rotate(pt * 2.5);
            drawFourPointStar(ctx, sz * 1.48);
            ctx.fill();
          } else {
            ctx.beginPath();
            ctx.arc(0, 0, sz, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();

          nextParticles.push(p);
        }
        particles = nextParticles;
      }

      // Stop completely once the one-shot burst finishes — no loop, zero idle CPU.
      const finished =
        burstSpawned &&
        particles.length === 0 &&
        elapsed >= CONNECT_END_MS + RING_DURATION_MS;
      if (finished || elapsed >= MAX_TOTAL_MS) {
        ctx.clearRect(0, 0, width, height);
        rafId = null;
        return;
      }

      rafId = requestAnimationFrame(drawFrame);
    };

    rafId = requestAnimationFrame(drawFrame);

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
    };
  }, []);

  return (
    <div className="relative inline-flex items-center justify-center">
      {/* Logo stays hidden until the balls burst, then approaches smoothly from the distance and rests motionless */}
      <div
        className={`relative z-10 origin-center transition-all duration-[920ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
          logoRevealed
            ? 'opacity-100 scale-100 blur-0'
            : 'opacity-0 scale-[0.16] blur-[5px]'
        }`}
      >
        {children}
      </div>
      <div
        ref={containerRef}
        aria-hidden="true"
        className="pointer-events-none select-none absolute -inset-x-6 -inset-y-5 sm:-inset-x-12 sm:-inset-y-7 z-20"
      >
        <canvas ref={canvasRef} className="block w-full h-full" />
      </div>
    </div>
  );
};

export default LogoChainOverlay;
