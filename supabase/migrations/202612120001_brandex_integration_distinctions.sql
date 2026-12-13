begin;

-- Disposable/forward integration migration for the Brandex shared database.
-- This migration is not applied by this branch. Existing production systems are unchanged.

create table if not exists public.case_evidence (
  id uuid primary key default gen_random_uuid(),
  trademark_id text not null references public.trademarks(id) on delete restrict,
  opposition_id uuid,
  evidence_kind text not null check (evidence_kind in ('preliminary_image','preliminary_reference','official_copy','other')),
  source text,
  source_reference text,
  office_received_at timestamptz not null,
  claimed_event_at timestamptz,
  private_file_path text,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

create table if not exists public.case_evidence_verification_events (
  id uuid primary key default gen_random_uuid(),
  evidence_id uuid not null references public.case_evidence(id) on delete restrict,
  assessment text not null check (assessment in ('unverified','reliable_information','official_source_verified','rejected')),
  reason text not null check (length(trim(reason)) >= 3),
  supporting_reference text,
  assessed_by uuid references auth.users(id),
  assessed_at timestamptz not null default now()
);

create table if not exists public.case_document_events (
  id uuid primary key default gen_random_uuid(),
  trademark_id text not null references public.trademarks(id) on delete restrict,
  evidence_id uuid references public.case_evidence(id) on delete restrict,
  opposition_id uuid,
  document_type text not null,
  event_type text not null check (event_type in (
    'document_prepared',
    'officially_dispatched',
    'physically_received_by_office',
    'physically_received_by_applicant',
    'legally_served'
  )),
  event_at timestamptz not null,
  recipient_party text,
  delivery_method text,
  tracking_or_reference text,
  verifier text,
  recorded_by uuid references auth.users(id),
  recorded_at timestamptz not null default now()
);

create table if not exists public.publication_period_assessments (
  id uuid primary key default gen_random_uuid(),
  trademark_id text not null references public.trademarks(id) on delete restrict,
  publication_date date,
  rule_source_reference text,
  assessed_end_date date,
  assessment_state text not null check (assessment_state in ('unresolved','verified','superseded')),
  outcome text,
  supporting_evidence_id uuid references public.case_evidence(id) on delete restrict,
  assessed_by uuid references auth.users(id),
  assessed_at timestamptz not null default now()
);

create table if not exists public.opposition_matters (
  id uuid primary key default gen_random_uuid(),
  trademark_id text not null references public.trademarks(id) on delete restrict,
  reported_filing_date date,
  filing_source text,
  operational_summary text,
  next_action text,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.case_evidence
  add constraint case_evidence_opposition_fk
  foreign key (opposition_id) references public.opposition_matters(id) on delete restrict
  not valid;

alter table public.case_document_events
  add constraint case_document_events_opposition_fk
  foreign key (opposition_id) references public.opposition_matters(id) on delete restrict
  not valid;

create table if not exists public.opposition_workflow_holds (
  id uuid primary key default gen_random_uuid(),
  trademark_id text not null references public.trademarks(id) on delete restrict,
  opposition_id uuid references public.opposition_matters(id) on delete restrict,
  evidence_id uuid references public.case_evidence(id) on delete restrict,
  hold_scope text not null default 'normal_progress_and_demand_note',
  reason text not null check (length(trim(reason)) >= 3),
  held_at timestamptz not null default now(),
  released_at timestamptz,
  released_reason text,
  held_by uuid references auth.users(id),
  released_by uuid references auth.users(id),
  check (released_at is null or released_reason is not null)
);

create table if not exists public.opposition_deadline_assessments (
  id uuid primary key default gen_random_uuid(),
  opposition_id uuid not null references public.opposition_matters(id) on delete restrict,
  service_event_id uuid not null references public.case_document_events(id) on delete restrict,
  deadline_type text not null,
  due_date date,
  assessment_state text not null check (assessment_state in ('unresolved','verified','superseded')),
  legal_basis_source text,
  calculation_notes text,
  assessed_by uuid references auth.users(id),
  assessed_at timestamptz not null default now()
);

create table if not exists public.opposition_extension_events (
  id uuid primary key default gen_random_uuid(),
  opposition_id uuid not null references public.opposition_matters(id) on delete restrict,
  request_date date not null,
  form_identifier text,
  decision text check (decision in ('approved','rejected','pending')),
  decision_date date,
  decision_source text,
  revised_deadline_assessment_id uuid references public.opposition_deadline_assessments(id) on delete restrict,
  evidence_id uuid references public.case_evidence(id) on delete restrict,
  actor_id uuid references auth.users(id),
  created_at timestamptz not null default now()
);

create table if not exists public.case_payment_readiness_events (
  id uuid primary key default gen_random_uuid(),
  trademark_id text not null references public.trademarks(id) on delete restrict,
  stage text not null check (stage in ('Stage 1','Stage 2','Stage 3','Stage 4')),
  decision text not null check (decision in ('Ready','Not Ready','Needs Review')),
  evidence_id uuid references public.case_evidence(id) on delete restrict,
  reason text not null check (length(trim(reason)) >= 3),
  decided_by uuid references auth.users(id),
  decided_at timestamptz not null default now()
);

create index if not exists case_evidence_trademark_idx on public.case_evidence(trademark_id, office_received_at desc);
create index if not exists case_document_events_trademark_idx on public.case_document_events(trademark_id, event_at desc);
create index if not exists opposition_workflow_holds_active_idx
  on public.opposition_workflow_holds(trademark_id, held_at desc)
  where released_at is null;
create index if not exists opposition_deadline_assessments_opposition_idx
  on public.opposition_deadline_assessments(opposition_id, assessed_at desc);
create index if not exists publication_assessments_trademark_idx
  on public.publication_period_assessments(trademark_id, assessed_at desc);
create index if not exists payment_readiness_trademark_idx
  on public.case_payment_readiness_events(trademark_id, decided_at desc);

-- A compatible opposition-event row may no longer invent a legal deadline.
-- The existing 1-month/extension logic is operational history only and must not
-- create or imply a statutory deadline in the shared database.
alter table public.opposition_events alter column response_due_date drop not null;

drop trigger if exists enforce_opposition_event on public.opposition_events;
create or replace function public.enforce_opposition_event()
returns trigger language plpgsql set search_path = public as $$
begin
  if tg_op = 'UPDATE' then
    if new.trademark_id <> old.trademark_id or new.received_date <> old.received_date then
      raise exception 'Opposition case and report date cannot be rewritten';
    end if;
  end if;
  -- These fields are not statutory conclusions; preserve old values but do not
  -- calculate a legal response deadline from a report or filing date.
  new.response_due_date := null;
  new.updated_at := now();
  return new;
end $$;
create trigger enforce_opposition_event
before insert or update on public.opposition_events
for each row execute function public.enforce_opposition_event();

alter table public.case_evidence enable row level security;
alter table public.case_evidence_verification_events enable row level security;
alter table public.case_document_events enable row level security;
alter table public.publication_period_assessments enable row level security;
alter table public.opposition_matters enable row level security;
alter table public.opposition_workflow_holds enable row level security;
alter table public.opposition_deadline_assessments enable row level security;
alter table public.opposition_extension_events enable row level security;
alter table public.case_payment_readiness_events enable row level security;

-- Authenticated staff may read the private facts. Existing Admin role is the
-- only implemented elevated role; Owner/Operator mapping remains owner review.
do $$
declare table_name text;
begin
  foreach table_name in array array[
    'case_evidence','case_evidence_verification_events','case_document_events',
    'publication_period_assessments','opposition_matters','opposition_workflow_holds',
    'opposition_deadline_assessments','opposition_extension_events','case_payment_readiness_events'
  ] loop
    execute format('create policy %I_read on public.%I for select to authenticated using (true)', table_name || '_read', table_name);
    execute format('create policy %I_write on public.%I for insert to authenticated with check (public.current_brandex_role() = ''admin'')', table_name || '_admin_insert', table_name);
  end loop;
end $$;

create or replace function public.record_reliable_opposition_hold(
  p_trademark_id text,
  p_evidence_id uuid,
  p_reason text
) returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare hold_id uuid;
begin
  if public.current_brandex_role() <> 'admin' then
    raise exception 'Admin required';
  end if;
  if p_reason is null or length(trim(p_reason)) < 3 then
    raise exception 'Opposition hold reason is required';
  end if;
  insert into public.opposition_workflow_holds(
    trademark_id, evidence_id, reason, held_by
  ) values (
    p_trademark_id, p_evidence_id, trim(p_reason), auth.uid()
  ) returning id into hold_id;
  return hold_id;
end $$;

revoke all on function public.record_reliable_opposition_hold(text,uuid,text) from public;
grant execute on function public.record_reliable_opposition_hold(text,uuid,text) to authenticated;

create table if not exists public.operational_deadline_rules (
  id uuid primary key default gen_random_uuid(),
  purpose text not null check (purpose in ('publication_period','opposition_response','extension','certificate_processing','other')),
  rule_name text not null,
  legal_or_operational text not null check (legal_or_operational in ('verified_legal_rule','owner_approved_operational_reminder')),
  legal_source_reference text,
  start_offset text,
  duration text,
  is_active boolean not null default true,
  owner_approved_by uuid references auth.users(id),
  owner_approved_at timestamptz,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  unique (purpose, rule_name)
);

create table if not exists public.approval_requests (
  id uuid primary key default gen_random_uuid(),
  original_instruction text not null check (length(trim(original_instruction)) >= 3),
  requested_action text not null,
  reason text not null check (length(trim(reason)) >= 3),
  origin text not null check (origin in ('operator_request','owner_instruction')),
  trademark_id text references public.trademarks(id) on delete restrict,
  client_code_snapshot text,
  trademark_number_snapshot text,
  case_version integer,
  proposed_parameters jsonb not null default '{}'::jsonb,
  status text not null default 'Pending' check (status in ('Pending','Approved','Rejected','Executed','Execution Failed','Cancelled')),
  requested_by uuid references auth.users(id),
  requested_at timestamptz not null default now(),
  request_id uuid not null unique
);

create table if not exists public.approval_decisions (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null unique references public.approval_requests(id) on delete restrict,
  decision text not null check (decision in ('Approved','Rejected')),
  reason text not null check (length(trim(reason)) >= 3),
  approver_id uuid references auth.users(id),
  approved_at timestamptz not null default now(),
  confirmed_client_code text,
  confirmed_trademark_number text,
  step_up_evidence text
);

create table if not exists public.approval_execution_events (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.approval_requests(id) on delete restrict,
  executor_id uuid references auth.users(id),
  started_at timestamptz not null default now(),
  result text not null check (result in ('Executed','Execution Failed')),
  result_summary text,
  business_event_id uuid
);

create table if not exists public.stage_work_completions (
  id uuid primary key default gen_random_uuid(),
  trademark_id text not null references public.trademarks(id) on delete restrict,
  stage text not null check (stage in ('Stage 1','Stage 2','Stage 3','Stage 4')),
  request_id uuid not null unique,
  performed_by uuid references auth.users(id),
  performed_at timestamptz not null default now(),
  reason text not null check (length(trim(reason)) >= 3),
  notes text,
  ledger_entry_id uuid,
  fee_schedule_version_id uuid,
  charge_amount_snapshot numeric(14,2) check (charge_amount_snapshot is null or charge_amount_snapshot >= 0)
);

create index if not exists approval_requests_pending_idx
  on public.approval_requests(status, requested_at desc);
create index if not exists approval_execution_request_idx
  on public.approval_execution_events(request_id, started_at desc);
create index if not exists stage_work_completion_case_idx
  on public.stage_work_completions(trademark_id, stage, performed_at desc);

alter table public.operational_deadline_rules enable row level security;
alter table public.approval_requests enable row level security;
alter table public.approval_decisions enable row level security;
alter table public.approval_execution_events enable row level security;
alter table public.stage_work_completions enable row level security;

create policy operational_deadline_rules_read on public.operational_deadline_rules
  for select to authenticated using (true);
create policy operational_deadline_rules_admin_write on public.operational_deadline_rules
  for all to authenticated
  using (public.current_brandex_role() = 'admin')
  with check (public.current_brandex_role() = 'admin');

create policy approval_requests_read on public.approval_requests
  for select to authenticated using (true);
create policy approval_requests_create on public.approval_requests
  for insert to authenticated
  with check (public.current_brandex_role() in ('admin','viewer'));

create policy approval_decisions_read on public.approval_decisions
  for select to authenticated using (true);
create policy approval_decisions_admin on public.approval_decisions
  for insert to authenticated
  with check (public.current_brandex_role() = 'admin');

create policy approval_execution_read on public.approval_execution_events
  for select to authenticated using (true);
create policy approval_execution_admin on public.approval_execution_events
  for insert to authenticated
  with check (public.current_brandex_role() = 'admin');

create policy stage_work_read on public.stage_work_completions
  for select to authenticated using (true);
create policy stage_work_admin_insert on public.stage_work_completions
  for insert to authenticated
  with check (public.current_brandex_role() = 'admin');

create or replace function public.create_approval_request(
  p_original_instruction text,
  p_requested_action text,
  p_reason text,
  p_origin text,
  p_trademark_id text,
  p_client_code_snapshot text,
  p_trademark_number_snapshot text,
  p_proposed_parameters jsonb default '{}'::jsonb,
  p_request_id uuid default gen_random_uuid()
) returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare v_request_id uuid;
begin
  if p_origin not in ('operator_request','owner_instruction') then
    raise exception 'Invalid approval request origin';
  end if;
  if p_requested_action is null or length(trim(p_requested_action)) < 3 then
    raise exception 'Requested action is required';
  end if;
  insert into public.approval_requests(
    original_instruction, requested_action, reason, origin, trademark_id,
    client_code_snapshot, trademark_number_snapshot, case_version,
    proposed_parameters, requested_by, request_id
  )
  select trim(p_original_instruction), trim(p_requested_action), trim(p_reason), p_origin,
         p_trademark_id, p_client_code_snapshot, p_trademark_number_snapshot, version,
         p_proposed_parameters, auth.uid(), p_request_id
  from public.trademarks where id = p_trademark_id
  returning id into v_request_id;
  if v_request_id is null then raise exception 'Case not found'; end if;
  return v_request_id;
end $$;

create or replace function public.decide_approval_request(
  p_request_id uuid,
  p_decision text,
  p_reason text,
  p_confirmed_client_code text,
  p_confirmed_trademark_number text,
  p_step_up_evidence text default null
) returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare v_request public.approval_requests%rowtype;
begin
  if public.current_brandex_role() <> 'admin' then
    raise exception 'Only the Owner/Owner-and-Operator role may decide approvals';
  end if;
  if p_decision not in ('Approved','Rejected') then
    raise exception 'Invalid approval decision';
  end if;
  select * into v_request from public.approval_requests where id=p_request_id for update;
  if not found then raise exception 'Approval request not found'; end if;
  if v_request.status <> 'Pending' then raise exception 'Approval request is not pending'; end if;
  if p_confirmed_client_code is distinct from v_request.client_code_snapshot
     or p_confirmed_trademark_number is distinct from v_request.trademark_number_snapshot then
    raise exception 'Client Code and Trademark Number confirmation does not match';
  end if;
  insert into public.approval_decisions(
    request_id, decision, reason, approver_id,
    confirmed_client_code, confirmed_trademark_number, step_up_evidence
  ) values (
    p_request_id, p_decision, trim(p_reason), auth.uid(),
    p_confirmed_client_code, p_confirmed_trademark_number, p_step_up_evidence
  );
  update public.approval_requests
     set status=p_decision
   where id=p_request_id;
end $$;

revoke all on function public.create_approval_request(text,text,text,text,text,text,text,jsonb,uuid) from public;
grant execute on function public.create_approval_request(text,text,text,text,text,text,text,jsonb,uuid) to authenticated;
revoke all on function public.decide_approval_request(uuid,text,text,text,text,text) from public;
grant execute on function public.decide_approval_request(uuid,text,text,text,text,text) to authenticated;

commit;
