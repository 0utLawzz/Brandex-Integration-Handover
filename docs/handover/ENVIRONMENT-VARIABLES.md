# Environment Variable Checklist

Only the two public Supabase configuration values below belong in the Vercel Preview environment for the browser application. No Production values are required or authorized for this testing deployment.

| Variable | Purpose | Classification | Vercel environment | Required now |
|---|---|---|---|---|
| `VITE_SUPABASE_URL` | URL of the disposable Supabase testing project used by the browser client | Public configuration; embedded in the browser bundle | Preview only | Yes, after test project creation |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Supabase publishable/anonymous client key for the disposable test project; database RLS and Auth remain the security boundary | Public client key; embedded in the browser bundle and not a secret | Preview only | Yes, after test project creation |

Obtain both values from the **disposable test project** dashboard and enter them directly in Vercel's Environment Variables settings. Do not paste the values into GitHub, source files, markdown, chat, or issue comments. Do not use values copied from a production project.

## Not Vercel variables

These are not required by the browser frontend and must not be added as `VITE_*` variables:

| Variable/name | Purpose | Classification | Configure in |
|---|---|---|---|
| `SUPABASE_SERVICE_ROLE_KEY` | Elevated server-side access used by optional Deno Edge Functions | Secret; never expose to browser code | Supabase Edge Function secrets only, if the function is explicitly needed |
| `SUPABASE_URL` | Supabase Edge Function project URL; normally injected by Supabase | Server-side configuration | Supabase Edge Functions |
| `GOOGLE_APPS_SCRIPT_URL` | Endpoint for optional spreadsheet synchronization | Private integration endpoint | Supabase Edge Function secrets, only if approved |
| `GOOGLE_APPS_SCRIPT_SECRET` | Shared secret for optional spreadsheet synchronization | Secret | Supabase Edge Function secrets, only if approved |
| `SHEET_SYNC_CRON_SECRET` | Authorization for optional scheduled spreadsheet sync | Secret | Supabase Edge Function secrets, only if approved |
| `LEDGER_PAYMENT_STATUS_URL` | Optional external ledger payment-status endpoint | Private integration endpoint/configuration | Supabase Edge Function secrets, only if approved |
| `LEDGER_CMS_INTEGRATION_SECRET` | Optional shared credential for the separate payment-status integration | Secret | Supabase Edge Function secrets, only if approved |
| Database password, Supabase access token, Vercel token | Administration/deployment credentials, not browser runtime values | Secret | Secure owner-controlled provider/CLI authentication; never repository variables exposed to builds |

`GOOGLE_APPS_SCRIPT_URL`, `GOOGLE_APPS_SCRIPT_SECRET`, `SHEET_SYNC_CRON_SECRET`, `LEDGER_PAYMENT_STATUS_URL`, and `LEDGER_CMS_INTEGRATION_SECRET` appear in optional Edge Function source; the application source does not invoke those functions directly. Do not configure unused integrations just to make the UI build.

## Environment policy

- Configure only **Preview** for this branch. Leave Vercel Production variables unset for this project until separately authorized.
- Keep Vercel Preview values isolated from future Production values.
- Use a new disposable Supabase project; never connect real production credentials.
- Keep Vercel deployment protection enabled for Preview and configure only exact test redirect URLs in Supabase Auth.
- Local `.env`, `.env.local`, `.env.*.local`, and `.vercel` paths are ignored by `.gitignore`; verify no environment files are tracked before committing.
- Vite exposes every `VITE_*` value in the generated browser bundle. Only public, restricted Supabase client configuration is suitable for these names.
