# New Supabase + Render deploy

## 1. Apply the database schema

From this folder, with the Supabase CLI:

```bash
npx supabase link --project-ref grthuxfkdnrxtebryyvo
npx supabase db push
```

The CLI asks for the database password you set when creating the project.
It applies, in order:

1. `20261203000000_preflight.sql` — enables pg_cron / pg_net
2. `20261203000001_master-sql-editor.sql` — full CaseDiary schema
3. `20261203000002_step39-render-fixes.sql` — email column, invite/create-firm
   RPCs, tightened firm SELECT policy, usage RPC fix

If `CREATE EXTENSION pg_cron` fails, enable `pg_cron` and `pg_net` first in
Supabase Dashboard → Database → Extensions, then run `db push` again.

## 2. Supabase Auth settings

- Authentication → Providers → Email: **Confirm email OFF** (the app creates
  the firm/profile immediately after signup).
- Authentication → URL Configuration:
  - Site URL: the Render URL (e.g. `https://casediary.onrender.com`)
  - Redirect URLs: `<Render URL>/**` and `http://localhost:8080/**`
- Google login: add the Google provider later, with redirect URI
  `https://grthuxfkdnrxtebryyvo.supabase.co/auth/v1/callback`.

## 3. Render

Create a Render Web Service from `shojbahmed330/casediary24`, branch `main`.
Render reads `render.yaml`; set the secret env vars:

- `CASEDIARY_SUPABASE_SERVICE_ROLE_KEY` (Supabase Settings → API, secret)
- `OPENROUTER_API_KEY` (optional, AI/OCR)
- `RESEND_API_KEY` and `RESEND_FROM` (optional, email)
- `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` (optional, push)
- `BACKUP_CRON_SECRET` (optional, weekly backup)

The Supabase URL and publishable key are already set in `render.yaml`.
