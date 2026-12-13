# Supabase Project Setup and Migration Readiness

## Decision

**Supabase is required by the current application.** The browser application uses PostgreSQL-backed Supabase tables and RPCs, Supabase Auth, Supabase Storage, and Row-Level Security (RLS). Vercel only hosts the static frontend; it does not replace the database or authentication service.

The owner supplied the initial Brandex Supabase project: `https://wkbyogrbplmdtbaklzmv.supabase.co` (project reference `wkbyogrbplmdtbaklzmv`). The owner may retain it if practical testing succeeds. Treat it as non-production, but not disposable: preserve existing project data and never drop, recreate, or overwrite objects. The URL is public configuration, not a credential.

The current checkout has no `supabase/config.toml`, no seed SQL file, and no project linkage. No Supabase CLI or credentials are available in this environment, so remote migration history, existing tables, Auth configuration, RLS state, Storage, and PostgreSQL connectivity have **not** been inspected. No project was linked or modified by this task.

## Protect and verify the supplied project

1. Sign in to Supabase using the owner's account and open the exact supplied URL. Independently confirm the project reference is `wkbyogrbplmdtbaklzmv` and the project is the owner's intended initial Brandex database, not an original repository's production project.
2. Confirm whether the project is empty or already has tables/data. If there are existing objects or migration-history entries, preserve them and reconcile the repository migrations with the existing schema before applying anything.
3. If tables already exist but their migration history is empty or incomplete, **stop**. Do not run `supabase db push`, insert migration history manually, or drop/recreate tables. Inspect the existing schema and determine a reviewed baseline/adoption plan first.
4. Protect current project data before schema changes. The project is not disposable and may be retained. Do not assume it can be reset or deleted later.
5. Disable public sign-up; invite only owner-controlled test staff. Configure the Auth Site URL and exact redirect URLs only after the Vercel Preview URL is known.
6. Use only synthetic people, case identifiers, documents, and financial data during testing. Keep any future production credentials separate and unset in Preview.

## Migration readiness and sequence

There are 26 checked-in SQL migrations under `supabase/migrations/`. They must be applied in ascending filename order only if remote migration history confirms none have already been applied and the project schema is compatible. The PGlite test reads all `.sql` files, sorts filenames, and applies them in that order. The migration suite includes isolated synthetic tests, but it emulates `auth` and `storage`; it is not a substitute for verification against this hosted project.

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
26. `202612130001_workflow_clients_and_documents.sql`

The earliest migration creates the `pgcrypto` extension if needed. Other migrations depend on Supabase-managed `auth.users`, `auth.uid()`, `storage.buckets`, and `storage.objects`; they create project roles, policies, triggers, RPCs, and configure the private `trademark-files` bucket. Several early migrations use non-idempotent `CREATE TABLE`/`CREATE TYPE`, so do not apply them blindly over existing schema. Do not manually create a partial schema or apply only the two latest migrations to a fresh project.

There are no down migrations. The integration migrations are forward-only, and the first integration migration temporarily defines an approval-request function that the second replaces with stricter role checks. Apply and validate the full sequence as a unit only after the target project and migration baseline are verified. If a failure occurs, stop and inspect the failed migration and remote migration history; do not rerun blindly, reset the project, or modify any production database.

The latest migration adds Workflow client-profile fields to the existing CMS `clients` table, document-generation fields to existing CMS cases, an explicit reasoned CMS-client-to-Ledger-account link with append-only link history, and append-only Google Drive document events and generated-document references. Identity links are never inferred from matching names or codes. The document endpoint needs no service-role key and remains disabled until its Preview-only integration variables are deliberately configured.

**Data-changing migration warning:** `20261003121144_unique_tm_number.sql` conditionally deletes one trademark row and related pending spreadsheet outbox rows if an exact duplicate `TM 121212` / `X` / client `100` / case `2` / application `ZAHRA` state exists. This migration is part of the 25-file chain and is not safe to apply blindly to a project with existing data. The owner-supplied project has not been inspected. Do not apply migrations until this exact condition and the project's migration history/schema have been reviewed; if the cleanup could match valuable data, stop and obtain owner approval for a non-destructive migration strategy.

## Safe setup procedure

1. Install the Supabase CLI in an owner-controlled development environment and run `supabase init` if local CLI configuration is needed. The current checkout does not include `supabase/config.toml`; avoid overwriting the existing `supabase/migrations/` folder. Do not commit access tokens or passwords.
2. Authenticate interactively with the owner's Supabase account. The CLI needs an authorized Supabase access token for account operations and may prompt for the project's database password for database operations. Enter credentials only in the CLI's secure prompt; do not store them in this repository, Vercel build variables, shell history, or documentation. Link only the exact owner-supplied project reference:

   ```sh
   supabase login
   supabase link --project-ref wkbyogrbplmdtbaklzmv
   supabase migration list
   ```

   Compare the linked reference with the Supabase dashboard. Inspect the migration history and current schema. A link command is not proof of database access or project contents.
3. Run a read-only dry run:

   ```sh
   supabase db push --dry-run
   ```

   Confirm it proposes exactly the migrations expected from the existing remote migration history. A dry run may not surface data-dependent effects inside migration functions/blocks; manually inspect each pending migration, especially the hardcoded conditional deletion above. Stop if remote history is unexpected, tables exist without corresponding migration entries, any migration would conflict with existing objects/data, or the target project is not confirmed. Do not use `--include-all`, `--linked`, `db reset`, or destructive SQL to force migration progress.
4. Only after the owner has reviewed the project baseline and dry-run output, apply the missing migrations:

   ```sh
   supabase db push
   supabase migration list
   ```

   Verify each migration is recorded once. Do not use any production reference or credentials.
5. Inspect migration status and database objects: expected tables, functions, triggers, RLS enabled on protected tables, policies, private bucket and its policies.
6. In Supabase Auth, create/invite one test Admin and one test Viewer using synthetic email addresses controlled by the owner. The first migration's auth trigger creates a profile defaulting to Viewer. Promote only the test Admin's profile using the dashboard SQL editor while explicitly connected to the supplied Brandex project:

   ```sql
   update public.profiles
   set role = 'admin'
   where user_id = (
     select id from auth.users
     where email = 'OWNER_SUPPLIED_TEST_ADMIN_EMAIL'
   );
   ```

   Verify exactly one intended test profile changed. Do not create Editor users; the active model is Admin and User/Viewer.
7. Create synthetic clients and cases through the application UI. Use clearly synthetic identifiers such as `TEST-CLIENT-001` and `TEST-CASE-001`; do not import historical or office data.
8. Keep stage rates at zero or absent for UI navigation tests. Do not execute approval actions that could create financial entries. Do not create real receipts or process payments.
9. Verify that `trademark-files` is private and its policies match the intended test roles before uploading any synthetic file. Never upload real client documents.
10. Record actual deployment, auth, RLS, storage, migration, and browser results in the deployment status report.

The `OWNER_SUPPLIED_TEST_ADMIN_EMAIL` text is a placeholder for a test address, not a credential. Never commit an actual email or password into setup SQL.

## Schema and dependency summary

- **Database:** PostgreSQL (Supabase-managed).
- **Extensions:** the first migration enables `pgcrypto` if not already present.
- **Auth:** migrations reference Supabase-managed `auth.users`, `auth.uid()`, JWT role helpers, and create `public.profiles`. New profiles default to Viewer; current active roles are Admin and User/Viewer.
- **RLS:** protected public tables and Storage objects use PostgreSQL RLS. Admin/Viewer role resolution and policy hardening are established by later migrations; actual hosted policies are not yet inspected.
- **Functions and triggers:** workflow transitions, ledger/payment synchronization and guards, role helpers, audit records, approval operations, evidence/service validation, and opposition holds are implemented as PostgreSQL functions and triggers. Some security-definer functions require explicit grants in the migrations.
- **Storage:** the private `trademark-files` bucket is created/configured in the ordered migration chain with role-aware policies and MIME/size constraints. Verify the resulting hosted bucket and policies before uploads.
- **Existing objects:** initial migrations use non-idempotent creates; use remote migration history as authority. Never manually mark them applied or recreate tables to force adoption.

## Seed-data readiness

No `seed.sql` or reusable test seed script is present. The PGlite test suite creates synthetic rows in its isolated in-memory database; those rows are not deployed seed data. Once the supplied project's baseline is verified and migrations are reviewed/applied, create one clearly synthetic client and case through the UI. Do not import data, create charge/receipt entries, or use real office identifiers.

## Supabase Edge Functions

The repository includes Deno functions:

- `sync-google-sheet` — optional external spreadsheet synchronization.
- `ledger-payment-status` — optional integration with the separate payment-status endpoint.

No frontend call to these functions was found in `src/`. They are not Vercel functions. Do not deploy them as part of basic UI preview setup unless their specific external integrations are approved. If later required, deploy only to the owner-supplied non-production project after owner approval and configure function secrets in Supabase's secure function settings. Never put service-role keys or integration secrets in Vercel `VITE_*` variables.

## Known limitations

- Migration tests emulate Supabase Auth and Storage and have not been run against the owner-supplied hosted project.
- No local Supabase CLI config or seed script is checked in.
- No Supabase CLI, project access token, database password, or linked project authorization was available in the execution environment; actual project state and connectivity remain unverified.
- Supabase auth invite, RLS role checks, Storage upload/download, and a complete browser journey remain to be verified on the supplied hosted project.
- Permanent deletion protection, stage-work/Ledger separation, role mapping, publication/Demand Note legal gates, and remaining deadline/evidence/service decisions remain owner-deferred known limitations.
