# Environment Variable Checklist

Only the two public Supabase configuration values below belong in the Vercel Preview environment for the browser application. The owner-supplied initial Brandex project is `https://wkbyogrbplmdtbaklzmv.supabase.co`; its URL/reference is public configuration, not a credential. No Production values are required or authorized for this Preview.

| Variable | Purpose | Classification | Vercel environment | Required now |
|---|---|---|---|---|
| `VITE_SUPABASE_URL` | URL of the owner-supplied Brandex Supabase project (`https://wkbyogrbplmdtbaklzmv.supabase.co`) used by the browser client | Public configuration; embedded in the browser bundle | Preview only | Yes |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Supabase publishable client key for the supplied project; the current code does not read `VITE_SUPABASE_ANON_KEY`. Database RLS and Auth remain the security boundary | Public client key; embedded in the browser bundle and not a secret | Preview only | Yes |

Obtain both values from the supplied project's Supabase dashboard and enter them directly in Vercel's Preview Environment Variables settings. The owner will do this securely. The project URL is public configuration, not a credential; do not put the publishable key in GitHub files, source code, markdown, or chat. Do not enter service-role keys, database passwords, or other privileged credentials.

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

- Configure only **Preview** for this branch. Leave Vercel Production variables unset until separately authorized.
- Treat the supplied Supabase project as non-production but persistent; it may be retained and must not be casually reset, deleted, or replaced.
- Use only synthetic records and test users in it. The Supabase project URL does not establish that its database is empty or that migrations have been applied.
- Keep Vercel deployment protection enabled for Preview and configure only exact test redirect URLs in Supabase Auth.
- Local `.env`, `.env.local`, `.env.*.local`, and `.vercel` paths are ignored by `.gitignore`; verify no environment files are tracked before committing.
- Vite exposes every `VITE_*` value in the generated browser bundle. Only public, restricted Supabase client configuration is suitable for these names.
