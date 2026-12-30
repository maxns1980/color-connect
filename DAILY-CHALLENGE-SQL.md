# Daily Challenge — SQL migration for Supabase

> **IMPORTANT:** Run this SQL manually in the Supabase SQL Editor **BEFORE** deploying the updated code / Netlify function (`netlify/functions/high-scores.ts`).
> If you deploy before adding the `challenge_date` column, both ranking reads (`challenge_date=is.null` / `challenge_date=eq.<date>`) and score inserts will fail.

## SQL to run in Supabase

```sql
-- 1. Add nullable challenge_date column to the existing high_scores table.
--    Existing rows keep challenge_date = NULL and remain in the general leaderboard.
alter table public.high_scores
  add column if not exists challenge_date date;

-- 2. Add index to speed up both general (NULL) and daily (YYYY-MM-DD) top-score queries.
create index if not exists idx_high_scores_challenge_date_score
  on public.high_scores (challenge_date, score desc);
```

## Notes

- **General leaderboard:** rows where `challenge_date IS NULL`.
- **Daily leaderboard:** rows where `challenge_date = CURRENT_DATE` (UTC date `YYYY-MM-DD`, stamped server-side in the HMAC-signed session token by `netlify/functions/high-scores.ts`).
- **RLS:** no policy changes are needed — public `SELECT` continues to work with the anon key, and `INSERT` stays blocked for anon (only the Netlify function inserts with the `service_role` key).
- **Rollback:** if needed, normal queries ignore `challenge_date` once the code commit is reverted; the nullable column is harmless to keep or can be dropped with:
  ```sql
  drop index if exists public.idx_high_scores_challenge_date_score;
  alter table public.high_scores drop column if exists challenge_date;
  ```
