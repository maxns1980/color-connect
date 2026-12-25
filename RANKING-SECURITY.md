# Zabezpieczenie rankingu Color Connect — instrukcja wdrożenia

Data zmiany: 2026-12-25

## Co się zmieniło w kodzie

- Gra **nie zapisuje już wyniku bezpośrednio do Supabase** z przeglądarki.
- Przy starcie gry klient prosi funkcję Netlify (`/api/high-scores`) o
  jednorazowy token sesji gry (podpisany HMAC sekretem z env, ważny 1 godzinę).
- Przy zapisie wyniku funkcja sprawdza:
  - podpis i ważność tokenu oraz to, czy nie był już użyty (jednorazowy),
  - czas od startu gry (minimum 5 s),
  - wiarygodność wyniku względem mechaniki gry (wynik wielokrotnością 5,
    sufit 100 000, maks. 3000 pkt na ruch, maks. tempo 600 pkt/s + 2000,
    liczba ruchów zgodna z czasem animacji),
  - format nazwy (1–15 znaków, litery/cyfry i bezpieczna interpunkcja),
  - limity zapytań z jednego IP (30 startów i 10 zapisów na godzinę),
  - datę ustawia serwer, nie klient.
- Dopiero po tych sprawdzeniach funkcja zapisuje wynik do Supabase kluczem
  **service-role**, który istnieje tylko w zmiennych środowiskowych Netlify.
- Odczyt rankingu nadal działa publicznie kluczem anon (tylko SELECT).
- Jeśli funkcja jest niedostępna (np. lokalny `vite dev` bez Netlify), gra
  działa normalnie, ale wynik się nie zapisze i pokaże się błąd. Nie ma
  powrotu do bezpośredniego zapisu z przeglądarki.

Ranking nadal mieszka w Supabase, więc istniejące wyniki zostają. Stary
ranking w Netlify Blobs został zastąpiony tą funkcją (Blobs służą teraz tylko
do jednorazowych tokenów i limitów IP).

Kopie zapasowe sprzed zmiany: `App.tsx.bak-2026-12-25`,
`netlify/functions/high-scores.ts.bak-2026-12-25`,
`netlify.toml.bak-2026-12-25`.

## Krok 1: zmienne środowiskowe w Netlify

W panelu Netlify: **Site configuration → Environment variables → Add a variable**.
Dodaj trzy zmienne (zakres: Functions albo wszystkie; kontekst: Production,
ewentualnie też Deploy Previews, jeśli testujesz na podglądach):

| Nazwa | Wartość |
|---|---|
| `SCORE_TOKEN_SECRET` | długi losowy sekret, minimum 32 znaki (patrz niżej) |
| `SUPABASE_URL` | adres projektu Supabase, ten sam co w `supabaseClient.ts`, np. `https://<ref>.supabase.co` |
| `SUPABASE_SERVICE_ROLE_KEY` | klucz **service_role** (albo nowy klucz `sb_secret_...`) z Supabase: **Project Settings → API Keys** |

Wygeneruj sekret np. w terminalu (Node):

```powershell
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

⚠️ Klucz service-role omija wszystkie zabezpieczenia bazy. Wklej go **tylko**
do zmiennych środowiskowych Netlify. Nigdy do kodu, nigdy do repozytorium,
nigdy nikomu nie wysyłaj. To samo dotyczy `SCORE_TOKEN_SECRET`.

## Krok 2: deploy

Wdróż nową wersję gry na Netlify (tak jak zwykle). Sprawdź w ustawieniach
site'a, czy komenda budowania to `npm run build`, a katalog publikacji `dist`
— tak jest teraz zapisane w `netlify.toml`.

Po deployu zagraj jedną grę do końca i zapisz wynik. Powinien pojawić się
w rankingu. Jeśli zapis się nie uda, sprawdź logi funkcji w Netlify:
**Logs → Functions → high-scores**. Najczęstsza przyczyna to brakująca albo
błędna zmienna środowiskowa (funkcja zwraca wtedy błąd 503).

## Krok 3: zablokuj bezpośredni zapis w Supabase (ważne!)

Dopiero po udanym teście z kroku 2 zamknij starą furtkę. W Supabase otwórz
**SQL Editor** i uruchom:

```sql
-- 1) Zobacz obecne polityki tabeli (informacyjnie)
select policyname, cmd, roles
from pg_policies
where schemaname = 'public' and tablename = 'high_scores';

-- 2) Włącz Row Level Security
alter table public.high_scores enable row level security;

-- 3) Odbierz przeglądarce (anon i zalogowanym) prawo zapisu.
--    Zapis robi od teraz tylko funkcja Netlify kluczem service-role,
--    którego te ograniczenia nie dotyczą.
revoke insert, update, delete on public.high_scores from anon, authenticated;
grant select on public.high_scores to anon, authenticated;

-- 4) Upewnij się, że istnieje polityka publicznego odczytu
drop policy if exists "Public can read high scores" on public.high_scores;
create policy "Public can read high scores"
  on public.high_scores
  for select
  to anon, authenticated
  using (true);
```

Jeśli w wynikach zapytania (1) zobaczysz polityki `INSERT`, `UPDATE`,
`DELETE` albo `ALL` dla ról `anon`/`public`, możesz je dodatkowo usunąć:

```sql
drop policy if exists "NAZWA_POLITYKI" on public.high_scores;
```

(zamień `NAZWA_POLITYKI` na nazwę z listy; krok 3 i tak blokuje zapis
na poziomie uprawnień, polityki to druga warstwa).

Opcjonalnie, po wyczyszczeniu tabeli z fałszywych wyników, możesz dodać
ograniczenia w bazie jako kolejną warstwę:

```sql
alter table public.high_scores
  add constraint high_scores_score_range check (score > 0 and score <= 100000),
  add constraint high_scores_name_length check (char_length(name) between 1 and 15);
```

Uwaga: jeśli w tabeli są stare, sfałszowane wyniki spoza tych zakresów,
dodanie ograniczeń się nie uda — najpierw usuń je ręcznie w **Table Editor**.

## Krok 4: test końcowy

1. Odśwież grę — ranking powinien się wczytać (odczyt publiczny działa).
2. Zagraj i zapisz wynik — powinien się zapisać przez funkcję.
3. Opcjonalnie: próba bezpośredniego INSERT-a kluczem anon (tak jak robił to
   stary klient) powinna teraz kończyć się błędem uprawnień.

## Rozwój lokalny

Sam `npm run dev` (Vite) nie uruchamia funkcji Netlify, więc `/api/high-scores`
nie zadziała: gra działa, ale wyniku nie zapiszesz. Do testów rankingu użyj
`netlify dev` i lokalnego pliku `.env` z tymi samymi trzema zmiennymi.
Pliku `.env` nie commituj do repozytorium.

## Czego to zabezpieczenie NIE robi (uczciwie)

To gra przeglądarkowa, więc pełny anti-cheat jest niemożliwy bez liczenia
rozgrywki na serwerze. Zdeterminowana osoba nadal może:

- zagrać „uczciwie” przez skrypt automatyzujący prawdziwe ruchy,
- wysłać wynik mieszczący się w limitach wiarygodności, jeśli odczeka
  odpowiedni czas gry i poda sensowną liczbę ruchów — token dowodzi tylko,
  że sesja gry została rozpoczęta i minął czas, a nie że ruchy były prawdziwe.

Zabezpieczenie zamyka natomiast to, co było problemem: natychmiastowe
wstawianie dowolnego wyniku (np. 999999) prosto do bazy, powtarzanie tego
samego zapisu, spam z jednego IP i fałszowanie daty. Poprzeczka jest teraz
dużo wyżej, a limity wyniku są dobrane z zapasem dla bardzo dobrego gracza,
więc prawdziwe rekordy nie powinny być odrzucane.
