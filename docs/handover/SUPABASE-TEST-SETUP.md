# Disposable Supabase Test Setup

## Decision

**Supabase is required by the current application.** The browser application uses PostgreSQL-backed Supabase tables and RPCs, Supabase Auth, Supabase Storage, and Row-Level Security (RLS). Vercel only hosts the static frontend; it does not replace the database or authentication service.

The current checkout has no `supabase/config.toml`, no seed SQL file, and no configured project reference. The migration tests use PGlite with mocked Supabase Auth/Storage schemas. They do not prove compatibility with a deployed Supabase project. No Supabase project was created or modified for this task.

## Create an isolated project

1. The owner creates a **new disposable Supabase project** in the approved account. Use a distinct test project name and region; do not select, link, or reuse any production project.
2. Store the project name and reference in the owner's secure project-management system, not in this repository. Do not put database passwords, access tokens, or service-role credentials in GitHub or chat.
3. Disable public sign-up; invite only test staff. Configure the project Auth Site URL and exact redirect URLs only after the Vercel Preview URL is known.
4. Keep production credentials and test credentials separate. Use only synthetic people, case identifiers, documents, and financial data.
5. Before any schema command, verify the project reference in the Supabase dashboard against the newly created disposable test project.

## Migration readiness and sequence

There are 25 checked-in SQL migrations under `supabase/migrations/`. They must be applied in ascending filename order. The current PGlite test reads all `.sql` files, sorts filenames, and applies them in that order. The migration suite passed 16 tests, but it emulates `auth` and `storage`; it is not a substitute for testing on a new Supabase project.

Exact migration sequence:

1. `202608280001_brandex_datasheet.sql`
2. `202608280002_allow_duplicate_case_references.sql`
3. `202609070001_phase1_query_indexes.sql`
4. `202609120001_form_journal_registry.sql`
5. `202609200001_match_engine_publication.sql`
6. `202609200002_agents_fees.sql`
7. `202609220001_fix_match_engine_security_and_logic.sql`
8. `202609220002_trademark_workflow_history.sql`
9. `202609220003_stage_payment_columns.sql`
10. `202609220004_trademark_files_stage_columns.sql`
11. `202609220005_fix_agent_summary_security.sql`
12. `202609220006_workflow_creation_trigger.sql`
13. `202609240001_branding_settings.sql`
14. `202609250001_workflow_enforcement.sql`
15. `202609260001_restore_branding_settings.sql`
16. `20260929212118_admin_viewer_role_closure.sql`
17. `20260929212404_admin_viewer_privilege_hardening.sql`
18. `20260929213046_storage_acl_hardening.sql`
19. `20261003121144_unique_tm_number.sql`
20. `20261023210602_ledger_payment_cache_guard.sql`
21. `20261024000100_unified_client_ledger.sql`
22. `20261028020000_harden_ledger_trigger_rpcs.sql`
23. `20261028090000_harden_consolidated_ledger_payment_gates.sql`
24. `202612120001_brandex_integration_distinctions.sql`
25. `202612120002_integration_operations.sql`

The earliest migration creates the `pgcrypto` extension if needed. Other migrations depend on Supabase-managed `auth.users`, `auth.uid()`, `storage.buckets`, and `storage.objects`; they create project roles, policies, triggers, RPCs, and the private `trademark-files` bucket. Do not manually create a partial schema or apply only the two latest migrations to a fresh project.

There are no down migrations. The integration migrations are forward-only, and the first integration migration temporarily defines an approval-request function that the second replaces with stricter role checks. Apply and validate the full sequence as a unit on the disposable project. If a failure occurs, stop and inspect the failed migration and remote migration history; do not rerun or modify production.

## Safe setup procedure

1. Install the Supabase CLI in an approved local development environment and use its documented `supabase init` process to create local CLI configuration if required. The current checkout does not include that config; do not invent or commit credentials.
2. Authenticate the CLI using the owner's secure interactive login. Link only the verified disposable project reference:

   ```sh
   supabase login
   supabase link --project-ref <DISPOSABLE_TEST_PROJECT_REF>
   supabase migration list
   supabase db push --dry-run
   ```

   Confirm the CLI displays the expected test project and all 25 migrations in the intended order. Stop if remote migration history is unexpected, the project reference does not match the test dashboard, or the dry run reports an unknown/previously applied migration. `supabase db push --dry-run` previews only; do not use `--include-all` to bypass migration history.
3. Only after the project identity and dry-run output have been independently confirmed, apply to the disposable project:

   ```sh
   supabase db push
   supabase migration list
   ```

   Do not use a production reference, production password, or production token.
6. Inspect migration status and database objects: expected tables, functions, triggers, RLS enabled on protected tables, policies, private bucket and its policies.
7. In Supabase Auth, create/invite one test Admin and one test Viewer using synthetic email addresses controlled by the owner. The first migration's auth trigger creates a profile defaulting to Viewer. Promote only the test Admin's profile using the dashboard SQL editor while explicitly connected to the disposable project:

   ```sql
   update public.profiles
   set role = 'admin'
   where user_id = (
     select id from auth.users
     where email = 'OWNER_SUPPLIED_TEST_ADMIN_EMAIL'
   );
   ```

   Verify exactly one intended test profile changed. Do not create Editor users; the active model is Admin and User/Viewer.
8. Create synthetic clients and cases through the application UI. Use clearly synthetic identifiers such as `TEST-CLIENT-001` and `TEST-CASE-001`; do not import historical or office data.
9. Keep stage rates at zero or absent for UI navigation tests. Do not execute approval actions that could create financial entries. Do not create real receipts or process payments.
10. Configure a test-only Storage bucket and policies only through the checked-in migrations; verify `trademark-files` is private before uploading any disposable file. Never upload real client documents.
11. Record actual deployment, auth, RLS, storage, and browser results in the deployment status report.

The `OWNER_SUPPLIED_TEST_ADMIN_EMAIL` text is a placeholder for a test address, not a credential. Never commit an actual email or password into setup SQL.

## Seed-data readiness

No `seed.sql` or reusable test seed script is present. The PGlite test suite creates synthetic rows in its isolated in-memory database; those rows are not deployed seed data. For the first preview, create one synthetic client and one synthetic case via the UI after confirming the test environment. Do not import data, create charge/receipt entries, or use live office identifiers.

## Supabase Edge Functions

The repository includes Deno functions:

- `sync-google-sheet` — optional external spreadsheet synchronization.
- `ledger-payment-status` — optional integration with the separate payment-status endpoint.

No frontend call to these functions was found in `src/`. They are not Vercel functions. Do not deploy them as part of basic UI preview setup unless their specific external integrations are approved. If later required, deploy only to the disposable Supabase project and configure each function's secrets in Supabase's secure function settings. Never put service-role keys or integration secrets in Vercel `VITE_*` variables.

## Known limitations

- Migration tests emulate Supabase Auth and Storage and have not yet been run against a hosted disposable Supabase project.
- No local Supabase CLI config or seed script is checked in.
- Supabase auth invite, RLS role checks, Storage upload/download, and a complete browser journey remain to be verified on a real disposable project.
- Permanent deletion protection, stage-work/Ledger separation, role mapping, publication/Demand Note legal gates, and remaining deadline/evidence/service decisions remain owner-deferred known limitations.
