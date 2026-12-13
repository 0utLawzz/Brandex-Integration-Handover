begin;

alter table public.trademarks
  add column if not exists lifecycle_state text not null default 'ACTIVE'
    check (lifecycle_state in ('ACTIVE','CANCELLED','COMPLETED')),
  add column if not exists is_archived boolean not null default false;

alter table public.case_evidence drop constraint if exists case_evidence_evidence_kind_check;
alter table public.case_evidence add constraint case_evidence_evidence_kind_check
  check (evidence_kind in ('preliminary_image','preliminary_reference','official_copy','opposition_information','other'));

alter table public.opposition_matters
  add column if not exists source_evidence_id uuid unique references public.case_evidence(id) on delete restrict;

create table if not exists public.opposition_hold_events (
  id uuid primary key default gen_random_uuid(),
  hold_id uuid not null references public.opposition_workflow_holds(id) on delete restrict,
  event_type text not null check (event_type in ('Hold Active','Hold Released')),
  reason text not null check (length(trim(reason)) >= 3),
  actor_id uuid references auth.users(id),
  occurred_at timestamptz not null default now()
);

alter table public.opposition_hold_events enable row level security;
create policy opposition_hold_events_read on public.opposition_hold_events
  for select to authenticated using (true);

insert into public.opposition_hold_events(hold_id,event_type,reason,actor_id,occurred_at)
select h.id,'Hold Active',h.reason,h.held_by,h.held_at
from public.opposition_workflow_holds h
where not exists(select 1 from public.opposition_hold_events e where e.hold_id=h.id and e.event_type='Hold Active');

create or replace function public.record_reliable_opposition_hold(
  p_trademark_id text,
  p_evidence_id uuid,
  p_reason text
) returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare v_hold_id uuid; v_opposition_id uuid; v_evidence public.case_evidence%rowtype; v_latest_assessment text;
begin
  if public.current_brandex_role() <> 'admin' then raise exception 'Admin required'; end if;
  if p_reason is null or length(trim(p_reason)) < 3 then raise exception 'Opposition hold reason is required'; end if;
  select * into v_evidence from public.case_evidence where id=p_evidence_id for update;
  if not found or v_evidence.trademark_id <> p_trademark_id or v_evidence.evidence_kind <> 'opposition_information' then
    raise exception 'Opposition information evidence is required';
  end if;
  select assessment into v_latest_assessment from public.case_evidence_verification_events
   where evidence_id=p_evidence_id order by assessed_at desc,id desc limit 1;
  if v_latest_assessment is distinct from 'reliable_information'
     and v_latest_assessment is distinct from 'official_source_verified' then
    insert into public.case_evidence_verification_events(evidence_id,assessment,reason,assessed_by)
    values(p_evidence_id,'reliable_information',trim(p_reason),auth.uid());
  end if;
  select id into v_opposition_id from public.opposition_matters where source_evidence_id=p_evidence_id;
  if v_opposition_id is null then
    insert into public.opposition_matters(trademark_id,source_evidence_id,filing_source,operational_summary,next_action,created_by)
    values(p_trademark_id,p_evidence_id,v_evidence.source_reference,'Reliable opposition information recorded','Verify notice and legal service',auth.uid())
    returning id into v_opposition_id;
  end if;
  select id into v_hold_id from public.opposition_workflow_holds
   where evidence_id=p_evidence_id and released_at is null
   order by held_at desc limit 1;
  if v_hold_id is null then
    insert into public.opposition_workflow_holds(trademark_id,opposition_id,evidence_id,reason,held_by)
    values(p_trademark_id,v_opposition_id,p_evidence_id,trim(p_reason),auth.uid())
    returning id into v_hold_id;
    insert into public.opposition_hold_events(hold_id,event_type,reason,actor_id)
    values(v_hold_id,'Hold Active',trim(p_reason),auth.uid());
  end if;
  return v_hold_id;
end $$;

create or replace function public.record_case_evidence_assessment(
  p_evidence_id uuid,
  p_assessment text,
  p_reason text,
  p_supporting_reference text default null
) returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare v_evidence public.case_evidence%rowtype; v_event_id uuid;
begin
  if public.current_brandex_role()<>'admin' then raise exception 'Admin required'; end if;
  if p_assessment not in ('unverified','reliable_information','official_source_verified','rejected') then
    raise exception 'Invalid evidence assessment';
  end if;
  if p_reason is null or length(trim(p_reason))<3 then raise exception 'Assessment reason is required'; end if;
  select * into v_evidence from public.case_evidence where id=p_evidence_id for update;
  if not found then raise exception 'Evidence not found'; end if;
  insert into public.case_evidence_verification_events(evidence_id,assessment,reason,supporting_reference,assessed_by)
  values(p_evidence_id,p_assessment,trim(p_reason),p_supporting_reference,auth.uid())
  returning id into v_event_id;
  if v_evidence.evidence_kind='opposition_information' and p_assessment in ('reliable_information','official_source_verified') then
    perform public.record_reliable_opposition_hold(v_evidence.trademark_id,p_evidence_id,p_reason);
  end if;
  return v_event_id;
end $$;

create or replace function public.release_opposition_hold(p_hold_id uuid,p_reason text)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if public.current_brandex_role() <> 'admin' then raise exception 'Admin required'; end if;
  if p_reason is null or length(trim(p_reason)) < 3 then raise exception 'A hold release reason is required'; end if;
  update public.opposition_workflow_holds
     set released_at=now(),released_reason=trim(p_reason),released_by=auth.uid()
   where id=p_hold_id and released_at is null;
  if not found then raise exception 'Active opposition hold not found'; end if;
  insert into public.opposition_hold_events(hold_id,event_type,reason,actor_id)
  values(p_hold_id,'Hold Released',trim(p_reason),auth.uid());
end $$;

create or replace function public.validate_case_document_event()
returns trigger language plpgsql set search_path = public as $$
declare evidence_case text; latest_assessment text;
begin
  if new.evidence_id is not null then
    select trademark_id into evidence_case from public.case_evidence where id=new.evidence_id;
    if evidence_case is distinct from new.trademark_id then raise exception 'Evidence belongs to a different case'; end if;
  end if;
  if new.event_type='legally_served' then
    if new.evidence_id is null or nullif(trim(new.recipient_party),'') is null
       or nullif(trim(new.delivery_method),'') is null or nullif(trim(new.verifier),'') is null then
      raise exception 'Verified legal service requires evidence, recipient, delivery method, and verifier';
    end if;
    select assessment into latest_assessment from public.case_evidence_verification_events
     where evidence_id=new.evidence_id order by assessed_at desc,id desc limit 1;
    if latest_assessment is distinct from 'official_source_verified' then
      raise exception 'Legal service evidence must be verified from an official source';
    end if;
  end if;
  return new;
end $$;
create trigger validate_case_document_event
before insert on public.case_document_events
for each row execute function public.validate_case_document_event();

create or replace function public.validate_opposition_deadline_assessment()
returns trigger language plpgsql set search_path = public as $$
declare service public.case_document_events%rowtype;
begin
  select * into service from public.case_document_events where id=new.service_event_id;
  if not found or service.event_type<>'legally_served' then raise exception 'Deadline assessments require a verified legal-service event'; end if;
  if new.assessment_state='verified' and (new.due_date is null or nullif(trim(new.legal_basis_source),'') is null) then
    raise exception 'Verified deadlines require a due date and legal source';
  end if;
  if new.assessment_state='unresolved' and new.due_date is not null then
    raise exception 'Unresolved legal deadlines cannot have a due date';
  end if;
  return new;
end $$;
create trigger validate_opposition_deadline_assessment
before insert on public.opposition_deadline_assessments
for each row execute function public.validate_opposition_deadline_assessment();

create or replace function public.validate_publication_assessment()
returns trigger language plpgsql set search_path = public as $$
begin
  if new.assessment_state='verified' and (
    new.publication_date is null or new.assessed_end_date is null
    or nullif(trim(new.rule_source_reference),'') is null
    or new.assessed_by is null
  ) then raise exception 'Verified publication assessments require dates, source, and reviewer'; end if;
  if new.assessment_state='unresolved' and new.assessed_end_date is not null then
    raise exception 'Unresolved publication assessments cannot have an end date';
  end if;
  return new;
end $$;
create trigger validate_publication_assessment
before insert on public.publication_period_assessments
for each row execute function public.validate_publication_assessment();

-- Existing CMS reminder columns are retained for compatibility but are no
-- longer calculated from unverified, fixed calendar periods.
create or replace function public.clear_unverified_legacy_deadlines()
returns trigger language plpgsql set search_path = public as $$
begin
  new.opposition_deadline := null;
  new.certificate_due_date := null;
  return new;
end $$;
create trigger zzz_clear_unverified_legacy_deadlines
before insert or update on public.trademarks
for each row execute function public.clear_unverified_legacy_deadlines();

create or replace function public.block_case_progression_during_opposition_hold()
returns trigger language plpgsql set search_path = public as $$
begin
  if (new.status is distinct from old.status or new.sub_status is distinct from old.sub_status)
     and exists (
       select 1 from public.opposition_workflow_holds h
       where h.trademark_id=new.id and h.released_at is null
     ) then
    raise exception 'Normal case progression is blocked by an active opposition hold';
  end if;
  return new;
end $$;
create trigger zzz_block_case_progression_during_opposition_hold
before update on public.trademarks
for each row execute function public.block_case_progression_during_opposition_hold();

create unique index if not exists stage_work_one_completion_per_case_stage
  on public.stage_work_completions(trademark_id,stage);
create unique index if not exists approval_one_successful_execution
  on public.approval_execution_events(request_id) where result='Executed';

create or replace function public.complete_stage_work(
  p_trademark_id text,
  p_stage text,
  p_request_id uuid,
  p_reason text,
  p_notes text default null
) returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_case public.trademarks%rowtype;
  v_link public.ledger_cases%rowtype;
  v_link_id uuid;
  v_link_count integer;
  v_rate public.ledger_client_stage_rates%rowtype;
  v_amount numeric(14,2);
  v_stage_code text;
  v_completion public.stage_work_completions%rowtype;
  v_entry_id uuid;
  v_completion_id uuid;
begin
  if public.current_brandex_role() <> 'admin' then raise exception 'Admin required'; end if;
  if p_stage not in ('Stage 1','Stage 2','Stage 3','Stage 4') then raise exception 'Invalid legal stage'; end if;
  if p_request_id is null or p_reason is null or length(trim(p_reason))<3 then
    raise exception 'A unique request identifier and work-completion reason are required';
  end if;

  select * into v_completion from public.stage_work_completions where request_id=p_request_id;
  if found then
    if v_completion.trademark_id<>p_trademark_id or v_completion.stage<>p_stage then
      raise exception 'Work-completion request identifier was reused for different work';
    end if;
    return jsonb_build_object('completion_id',v_completion.id,'ledger_entry_id',v_completion.ledger_entry_id,'amount',v_completion.charge_amount_snapshot);
  end if;

  select * into v_case from public.trademarks where id=p_trademark_id for update;
  if not found then raise exception 'Case not found'; end if;
  if v_case.status='STOPPED' or v_case.lifecycle_state<>'ACTIVE' or v_case.is_archived then
    raise exception 'Stage work charges are blocked for stopped, inactive, or archived cases';
  end if;

  select count(*), (array_agg(c.id))[1] into v_link_count,v_link_id
    from public.ledger_cases c
   where c.cms_trademark_id=p_trademark_id and c.reconciliation_status='approved_link';
  if v_link_count<>1 then raise exception 'Exactly one approved Ledger case link is required'; end if;
  select * into v_link from public.ledger_cases where id=v_link_id for update;
  v_stage_code := case p_stage when 'Stage 1' then 'S1' when 'Stage 2' then 'S2' when 'Stage 3' then 'S3' else 'S4' end;
  select * into v_rate from public.ledger_client_stage_rates where client_id=v_link.client_id and stage=v_stage_code;
  v_amount := coalesce(v_rate.amount,0);

  if v_amount>0 then
    insert into public.ledger_entries(client_id,case_id,entry_date,entry_type,stage,details,amount_due,amount_received,request_id,created_by)
    values(v_link.client_id,v_link.id,current_date,'charge',v_stage_code,p_stage || ' work completed',v_amount,0,p_request_id,auth.uid())
    returning id into v_entry_id;
  end if;
  insert into public.stage_work_completions(
    trademark_id,stage,request_id,performed_by,reason,notes,ledger_entry_id,
    fee_schedule_version_id,charge_amount_snapshot
  ) values (
    p_trademark_id,p_stage,p_request_id,auth.uid(),trim(p_reason),p_notes,v_entry_id,
    v_rate.id,v_amount
  ) returning id into v_completion_id;
  return jsonb_build_object('completion_id',v_completion_id,'ledger_entry_id',v_entry_id,'amount',v_amount);
end $$;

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
  if public.current_brandex_role()<>'admin' then raise exception 'Admin required'; end if;
  if p_requested_action<>'stage_work_completion' then raise exception 'Unsupported requested action'; end if;
  if p_origin not in ('operator_request','owner_instruction') then raise exception 'Invalid approval request origin'; end if;
  insert into public.approval_requests(
    original_instruction,requested_action,reason,origin,trademark_id,
    client_code_snapshot,trademark_number_snapshot,case_version,
    proposed_parameters,requested_by,request_id
  )
  select trim(p_original_instruction),p_requested_action,trim(p_reason),p_origin,
         t.id,t.client_code,t.tm_cpr_number,t.version,p_proposed_parameters,auth.uid(),p_request_id
    from public.trademarks t
   where t.id=p_trademark_id
     and t.client_code is not distinct from p_client_code_snapshot
     and t.tm_cpr_number is not distinct from p_trademark_number_snapshot
  returning id into v_request_id;
  if v_request_id is null then raise exception 'Case not found or identity confirmation does not match'; end if;
  return v_request_id;
end $$;

create or replace function public.execute_approved_stage_work(
  p_approval_request_id uuid,
  p_work_request_id uuid,
  p_reason text,
  p_same_user_exception_reason text default null
) returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_request public.approval_requests%rowtype;
  v_decision public.approval_decisions%rowtype;
  v_case public.trademarks%rowtype;
  v_execution public.approval_execution_events%rowtype;
  v_completion public.stage_work_completions%rowtype;
  v_stage text;
  v_result jsonb;
  v_business_event_id uuid;
begin
  if public.current_brandex_role()<>'admin' then raise exception 'Admin required'; end if;
  select * into v_execution from public.approval_execution_events
   where request_id=p_approval_request_id and result='Executed';
  if found then
    select * into v_completion from public.stage_work_completions where id=v_execution.business_event_id;
    return jsonb_build_object('completion_id',v_completion.id,'ledger_entry_id',v_completion.ledger_entry_id,'amount',v_completion.charge_amount_snapshot);
  end if;
  select * into v_request from public.approval_requests where id=p_approval_request_id for update;
  if not found or v_request.requested_action<>'stage_work_completion' then raise exception 'Approved stage-work request not found'; end if;
  select * into v_decision from public.approval_decisions where request_id=p_approval_request_id and decision='Approved';
  if not found then raise exception 'Request has not been approved'; end if;
  if v_decision.approver_id=auth.uid() and nullif(trim(p_same_user_exception_reason),'') is null then
    raise exception 'Same-person approval and execution requires an exception reason';
  end if;
  select * into v_case from public.trademarks where id=v_request.trademark_id for update;
  if not found or v_case.version<>v_request.case_version
     or v_case.client_code is distinct from v_request.client_code_snapshot
     or v_case.tm_cpr_number is distinct from v_request.trademark_number_snapshot then
    raise exception 'Case changed after approval; submit a new request';
  end if;
  v_stage := v_request.proposed_parameters->>'stage';
  if v_stage not in ('Stage 1','Stage 2','Stage 3','Stage 4') then raise exception 'Approved request has no valid stage'; end if;
  v_result := public.complete_stage_work(v_case.id,v_stage,p_work_request_id,p_reason,null);
  v_business_event_id := (v_result->>'completion_id')::uuid;
  insert into public.approval_execution_events(request_id,executor_id,result,result_summary,business_event_id)
  values(p_approval_request_id,auth.uid(),'Executed',
    case when v_decision.approver_id=auth.uid() then 'Same-person exception: '||trim(p_same_user_exception_reason) else trim(p_reason) end,
    v_business_event_id);
  update public.approval_requests set status='Executed' where id=p_approval_request_id;
  return v_result;
end $$;

revoke all on function public.record_reliable_opposition_hold(text,uuid,text) from public;
grant execute on function public.record_reliable_opposition_hold(text,uuid,text) to authenticated;
revoke all on function public.record_case_evidence_assessment(uuid,text,text,text) from public;
grant execute on function public.record_case_evidence_assessment(uuid,text,text,text) to authenticated;
revoke all on function public.release_opposition_hold(uuid,text) from public;
grant execute on function public.release_opposition_hold(uuid,text) to authenticated;
revoke all on function public.complete_stage_work(text,text,uuid,text,text) from public;
grant execute on function public.complete_stage_work(text,text,uuid,text,text) to authenticated;
revoke all on function public.create_approval_request(text,text,text,text,text,text,text,jsonb,uuid) from public;
grant execute on function public.create_approval_request(text,text,text,text,text,text,text,jsonb,uuid) to authenticated;
revoke all on function public.execute_approved_stage_work(uuid,uuid,text,text) from public;
grant execute on function public.execute_approved_stage_work(uuid,uuid,text,text) to authenticated;

revoke insert,update,delete on public.stage_work_completions, public.approval_requests,
  public.approval_decisions, public.approval_execution_events from authenticated;
revoke insert,update,delete on public.case_evidence_verification_events from authenticated;
drop policy if exists case_evidence_verification_events_admin_insert on public.case_evidence_verification_events;
grant select on public.stage_work_completions, public.approval_requests,
  public.approval_decisions, public.approval_execution_events to authenticated;

commit;
