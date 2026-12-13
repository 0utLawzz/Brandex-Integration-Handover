import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, FileCheck2, Plus, ShieldAlert } from "lucide-react";
import { supabase } from "@/lib/supabase";
import type { TrademarkRecord } from "@/lib/api";

type Evidence = {
  id: string;
  evidence_kind: string;
  source: string | null;
  source_reference: string | null;
  office_received_at: string;
  claimed_event_at: string | null;
};
type OppositionMatter = { id: string; operational_summary: string | null; next_action: string | null };
type Hold = { id: string; reason: string; held_at: string; released_at: string | null };
type DocumentEvent = {
  id: string;
  evidence_id: string | null;
  opposition_id: string | null;
  document_type: string;
  event_type: string;
  event_at: string;
  recipient_party: string | null;
};
type DeadlineAssessment = {
  id: string;
  opposition_id: string;
  due_date: string | null;
  assessment_state: string;
  legal_basis_source: string | null;
};
type EvidenceVerification = {
  id: string;
  evidence_id: string;
  assessment: string;
  reason: string;
  assessed_at: string;
};
type PublicationAssessment = {
  id: string;
  publication_date: string | null;
  assessed_end_date: string | null;
  assessment_state: string;
  rule_source_reference: string | null;
  assessed_at: string;
};
type ReadinessEvent = {
  id: string;
  decision: "Ready" | "Not Ready" | "Needs Review";
  reason: string;
  decided_at: string;
};
type HoldEvent = {
  id: string;
  hold_id: string;
  event_type: "Hold Active" | "Hold Released";
  reason: string;
  occurred_at: string;
};

async function loadLegalFacts(trademarkId: string) {
  const [evidence, oppositions, holds, documentEvents, deadlines, publicationAssessments, readinessEvents] = await Promise.all([
    supabase.from("case_evidence").select("id,evidence_kind,source,source_reference,office_received_at,claimed_event_at").eq("trademark_id", trademarkId).order("office_received_at", { ascending: false }),
    supabase.from("opposition_matters").select("id,operational_summary,next_action").eq("trademark_id", trademarkId).order("created_at", { ascending: false }),
    supabase.from("opposition_workflow_holds").select("id,reason,held_at,released_at").eq("trademark_id", trademarkId).order("held_at", { ascending: false }),
    supabase.from("case_document_events").select("id,evidence_id,opposition_id,document_type,event_type,event_at,recipient_party").eq("trademark_id", trademarkId).order("event_at", { ascending: false }),
    supabase.from("opposition_deadline_assessments").select("id,opposition_id,due_date,assessment_state,legal_basis_source").order("assessed_at", { ascending: false }),
    supabase.from("publication_period_assessments").select("id,publication_date,assessed_end_date,assessment_state,rule_source_reference").eq("trademark_id", trademarkId).order("assessed_at", { ascending: false }),
    supabase.from("case_payment_readiness_events").select("id,decision,reason,decided_at").eq("trademark_id", trademarkId).order("decided_at", { ascending: false }),
  ]);
  for (const result of [evidence, oppositions, holds, documentEvents, deadlines, publicationAssessments, readinessEvents]) {
    if (result.error) throw new Error(result.error.message);
  }
  const oppositionIds = ((oppositions.data ?? []) as OppositionMatter[]).map((row) => row.id);
  const caseDeadlines = ((deadlines.data ?? []) as DeadlineAssessment[]).filter((row) => oppositionIds.includes(row.opposition_id));
  const holdIds = ((holds.data ?? []) as Hold[]).map((row) => row.id);
  const evidenceIds = ((evidence.data ?? []) as Evidence[]).map((row) => row.id);
  const [holdEvents, evidenceVerification] = await Promise.all([
    holdIds.length
      ? supabase.from("opposition_hold_events").select("id,hold_id,event_type,reason,occurred_at").in("hold_id", holdIds).order("occurred_at", { ascending: false })
      : Promise.resolve({ data: [], error: null }),
    evidenceIds.length
      ? supabase.from("case_evidence_verification_events").select("id,evidence_id,assessment,reason,assessed_at").in("evidence_id", evidenceIds).order("assessed_at", { ascending: false })
      : Promise.resolve({ data: [], error: null }),
  ]);
  if (holdEvents.error) throw new Error(holdEvents.error.message);
  if (evidenceVerification.error) throw new Error(evidenceVerification.error.message);
  return {
    evidence: (evidence.data ?? []) as Evidence[],
    oppositions: (oppositions.data ?? []) as OppositionMatter[],
    holds: (holds.data ?? []) as Hold[],
    documentEvents: (documentEvents.data ?? []) as DocumentEvent[],
    deadlines: caseDeadlines,
    publicationAssessments: (publicationAssessments.data ?? []) as PublicationAssessment[],
    readinessEvents: (readinessEvents.data ?? []) as ReadinessEvent[],
    holdEvents: (holdEvents.data ?? []) as HoldEvent[],
    evidenceVerification: (evidenceVerification.data ?? []) as EvidenceVerification[],
  };
}

export function CaseLegalEventsSection({ record, canEdit }: { record: TrademarkRecord; canEdit: boolean }) {
  const queryClient = useQueryClient();
  const [evidenceKind, setEvidenceKind] = useState("opposition_information");
  const [evidenceSource, setEvidenceSource] = useState("");
  const [evidenceReference, setEvidenceReference] = useState("");
  const [evidenceDate, setEvidenceDate] = useState("");
  const [holdReason, setHoldReason] = useState("");
  const [releaseReasons, setReleaseReasons] = useState<Record<string, string>>({});
  const [serviceEvidenceId, setServiceEvidenceId] = useState("");
  const [serviceOppositionId, setServiceOppositionId] = useState("");
  const [serviceType, setServiceType] = useState("Opposition notice");
  const [serviceRecipient, setServiceRecipient] = useState("");
  const [serviceMethod, setServiceMethod] = useState("");
  const [serviceReference, setServiceReference] = useState("");
  const [serviceDate, setServiceDate] = useState("");
  const [documentEventType, setDocumentEventType] = useState("officially_dispatched");
  const [documentEventOppositionId, setDocumentEventOppositionId] = useState("");
  const [documentEventEvidenceId, setDocumentEventEvidenceId] = useState("");
  const [documentType, setDocumentType] = useState("");
  const [documentEventDate, setDocumentEventDate] = useState("");
  const [documentRecipient, setDocumentRecipient] = useState("");
  const [documentReference, setDocumentReference] = useState("");
  const [deadlineOppositionId, setDeadlineOppositionId] = useState("");
  const [deadlineServiceId, setDeadlineServiceId] = useState("");
  const [deadlineAssessmentState, setDeadlineAssessmentState] = useState("unresolved");
  const [deadlineDate, setDeadlineDate] = useState("");
  const [deadlineSource, setDeadlineSource] = useState("");
  const [publicationDate, setPublicationDate] = useState("");
  const [publicationEndDate, setPublicationEndDate] = useState("");
  const [publicationSource, setPublicationSource] = useState("");
  const [publicationState, setPublicationState] = useState("unresolved");
  const [ruleName, setRuleName] = useState("");
  const [rulePurpose, setRulePurpose] = useState("opposition_response");
  const [ruleKind, setRuleKind] = useState("owner_approved_operational_reminder");
  const [ruleSource, setRuleSource] = useState("");
  const [ruleDuration, setRuleDuration] = useState("");
  const [readiness, setReadiness] = useState("Needs Review");
  const [readinessReason, setReadinessReason] = useState("");
  const [message, setMessage] = useState("");
  const [errorText, setErrorText] = useState("");

  const { data, isLoading, error } = useQuery({
    queryKey: ["case-legal-events", record.id],
    queryFn: () => loadLegalFacts(record.id),
  });
  const evidence = data?.evidence ?? [];
  const oppositions = data?.oppositions ?? [];
  const holds = data?.holds ?? [];
  const documentEvents = data?.documentEvents ?? [];
  const publicationAssessments = data?.publicationAssessments ?? [];
  const readinessEvents = data?.readinessEvents ?? [];
  const holdEvents = data?.holdEvents ?? [];
  const evidenceVerification = data?.evidenceVerification ?? [];

  const perform = useMutation({
    mutationFn: async (operation: () => PromiseLike<{ error: { message: string } | null }>) => {
      const { error: operationError } = await operation();
      if (operationError) throw new Error(operationError.message);
    },
    onSuccess: () => {
      setErrorText("");
      setMessage("The recorded event was saved.");
      void queryClient.invalidateQueries({ queryKey: ["case-legal-events", record.id] });
    },
    onError: (operationError) => {
      setMessage("");
      setErrorText(operationError instanceof Error ? operationError.message : "The event could not be saved.");
    },
  });

  const addEvidence = useMutation({
    mutationFn: async () => {
      const { data: sessionData, error: sessionError } = await supabase.auth.getUser();
      if (sessionError) throw new Error(sessionError.message);
      if (!sessionData.user) throw new Error("Sign in is required.");
      const { error: insertError } = await supabase.from("case_evidence").insert({
        trademark_id: record.id,
        evidence_kind: evidenceKind,
        source: evidenceSource.trim() || null,
        source_reference: evidenceReference.trim() || null,
        office_received_at: new Date().toISOString(),
        claimed_event_at: evidenceDate || null,
        created_by: sessionData.user.id,
      });
      if (insertError) throw new Error(insertError.message);
    },
    onSuccess: () => {
      setEvidenceSource("");
      setEvidenceReference("");
      setEvidenceDate("");
      setErrorText("");
      setMessage("Evidence was recorded. It does not by itself establish physical receipt or legal service.");
      void queryClient.invalidateQueries({ queryKey: ["case-legal-events", record.id] });
    },
    onError: (operationError) => {
      setMessage("");
      setErrorText(operationError instanceof Error ? operationError.message : "Evidence could not be recorded.");
    },
  });

  const addServiceEvent = async (event: React.FormEvent) => {
    event.preventDefault();
    const { data: sessionData, error: sessionError } = await supabase.auth.getUser();
    if (sessionError) throw new Error(sessionError.message);
    if (!sessionData.user) throw new Error("Sign in is required.");
    perform.mutate(() => supabase.from("case_document_events").insert({
      trademark_id: record.id,
      evidence_id: serviceEvidenceId,
      opposition_id: serviceOppositionId || null,
      document_type: serviceType.trim(),
      event_type: "legally_served",
      event_at: new Date(`${serviceDate}T12:00:00`).toISOString(),
      recipient_party: serviceRecipient.trim(),
      delivery_method: serviceMethod.trim(),
      tracking_or_reference: serviceReference.trim() || null,
      verifier: sessionData.user.id,
      recorded_by: sessionData.user.id,
    }));
  };

  const addDocumentEventHandler = async (event: React.FormEvent) => {
    event.preventDefault();
    const { data: sessionData, error: sessionError } = await supabase.auth.getUser();
    if (sessionError) throw new Error(sessionError.message);
    if (!sessionData.user) throw new Error("Sign in is required.");
    perform.mutate(() => supabase.from("case_document_events").insert({
      trademark_id: record.id,
      evidence_id: documentEventEvidenceId || null,
      opposition_id: documentEventOppositionId || null,
      document_type: documentType.trim(),
      event_type: documentEventType,
      event_at: new Date(`${documentEventDate}T12:00:00`).toISOString(),
      recipient_party: documentRecipient.trim() || null,
      tracking_or_reference: documentReference.trim() || null,
      verifier: documentEventType === "physically_received_by_office" ? sessionData.user.id : null,
      recorded_by: sessionData.user.id,
    }));
  };

  const addDeadlineAssessment = async (event: React.FormEvent) => {
    event.preventDefault();
    const { data: sessionData, error: sessionError } = await supabase.auth.getUser();
    if (sessionError) throw new Error(sessionError.message);
    if (!sessionData.user) throw new Error("Sign in is required.");
    perform.mutate(() => supabase.from("opposition_deadline_assessments").insert({
      opposition_id: deadlineOppositionId,
      service_event_id: deadlineServiceId,
      deadline_type: "Opposition response",
      due_date: deadlineAssessmentState === "verified" ? deadlineDate || null : null,
      assessment_state: deadlineAssessmentState,
      legal_basis_source: deadlineAssessmentState === "verified" ? deadlineSource.trim() : null,
      assessed_by: sessionData.user.id,
    }));
  };

  const addPublicationAssessment = async (event: React.FormEvent) => {
    event.preventDefault();
    const { data: sessionData, error: sessionError } = await supabase.auth.getUser();
    if (sessionError) throw new Error(sessionError.message);
    if (!sessionData.user) throw new Error("Sign in is required.");
    perform.mutate(() => supabase.from("publication_period_assessments").insert({
      trademark_id: record.id,
      publication_date: publicationDate || null,
      rule_source_reference: publicationSource.trim() || null,
      assessed_end_date: publicationState === "verified" ? publicationEndDate || null : null,
      assessment_state: publicationState,
      assessed_by: sessionData.user.id,
    }));
  };

  const addDeadlineRule = async (event: React.FormEvent) => {
    event.preventDefault();
    const { data: sessionData, error: sessionError } = await supabase.auth.getUser();
    if (sessionError) throw new Error(sessionError.message);
    if (!sessionData.user) throw new Error("Sign in is required.");
    const approvedOperational = ruleKind === "owner_approved_operational_reminder";
    perform.mutate(() => supabase.from("operational_deadline_rules").insert({
      purpose: rulePurpose,
      rule_name: ruleName.trim(),
      legal_or_operational: ruleKind,
      legal_source_reference: ruleSource.trim() || null,
      duration: ruleDuration.trim() || null,
      owner_approved_by: approvedOperational ? sessionData.user.id : null,
      owner_approved_at: approvedOperational ? new Date().toISOString() : null,
      created_by: sessionData.user.id,
    }));
  };

  const addReadiness = async (event: React.FormEvent) => {
    event.preventDefault();
    const { data: sessionData, error: sessionError } = await supabase.auth.getUser();
    if (sessionError) throw new Error(sessionError.message);
    if (!sessionData.user) throw new Error("Sign in is required.");
    perform.mutate(() => supabase.from("case_payment_readiness_events").insert({
      trademark_id: record.id,
      stage: "Stage 3",
      decision: readiness,
      evidence_id: serviceEvidenceId || null,
      reason: readinessReason.trim(),
      decided_by: sessionData.user.id,
    }));
  };

  const activeHolds = holds.filter((hold) => !hold.released_at);
  const latestEvidenceAssessment = (evidenceId: string) => evidenceVerification
    .filter((item) => item.evidence_id === evidenceId)
    .sort((a, b) => b.assessed_at.localeCompare(a.assessed_at))[0];
  const verifiedEvidence = evidence.filter((item) => latestEvidenceAssessment(item.id)?.assessment === "official_source_verified");

  return (
    <section className="space-y-4 rounded-lg border-2 border-[#293A50] bg-white p-4 print:break-inside-avoid">
      <header className="flex items-center gap-2 border-b border-[#293A50]/20 pb-2">
        <FileCheck2 className="h-5 w-5 text-[#0F766E]" />
        <div>
          <h2 className="font-serif text-lg font-bold uppercase text-[#293A50]">Evidence, Receipt, Legal Service and Deadlines</h2>
          <p className="text-xs text-[#293A50]/70">Evidence, physical receipt, legal service and verified deadlines are separate facts.</p>
        </div>
      </header>

      {(error || errorText) && <p role="alert" className="border border-red-700 bg-red-50 p-2 text-sm text-red-700">{errorText || error?.message}</p>}
      {message && <p role="status" className="border border-[#0F766E] bg-emerald-50 p-2 text-sm text-[#0F766E]">{message}</p>}
      {isLoading && <p className="font-mono text-xs">Loading case legal events…</p>}

      {activeHolds.length > 0 && (
        <div className="border-2 border-[#805D33] bg-amber-50 p-3">
          <div className="mb-2 flex items-center gap-2 font-mono text-sm font-bold text-[#805D33]"><ShieldAlert className="h-4 w-4" /> Active Opposition Workflow Hold</div>
          {activeHolds.map((hold) => (
            <div key={hold.id} className="mb-2 border-t border-[#805D33]/30 pt-2 text-sm">
              <p>{hold.reason}</p>
              {canEdit && (
                <div className="mt-2 flex flex-wrap gap-2">
                  <input aria-label="Hold release reason" className="min-w-48 flex-1 border border-[#293A50] bg-white px-2 py-1" value={releaseReasons[hold.id] ?? ""} onChange={(event) => setReleaseReasons({ ...releaseReasons, [hold.id]: event.target.value })} placeholder="Reason to release hold" />
                  <button type="button" disabled={perform.isPending || (releaseReasons[hold.id] ?? "").trim().length < 3} className="border border-[#293A50] px-3 py-1 font-mono text-xs" onClick={() => perform.mutate(() => supabase.rpc("release_opposition_hold", { p_hold_id: hold.id, p_reason: releaseReasons[hold.id].trim() }))}>Release hold</button>
                </div>
              )}
            </div>
          ))}
          <p className="mt-2 flex items-start gap-2 text-xs"><AlertTriangle className="h-4 w-4 shrink-0" /> Normal legal progression and Demand Note issuance are blocked while this hold is active.</p>
        </div>
      )}

      <div className="grid gap-3 lg:grid-cols-2">
        <form className="space-y-2 border border-[#293A50]/30 bg-[#F5F7FA] p-3" onSubmit={(event) => { event.preventDefault(); addEvidence.mutate(); }}>
          <h3 className="font-mono text-xs font-bold uppercase">Record Early Evidence or Document Reference</h3>
          <select aria-label="Evidence type" value={evidenceKind} onChange={(event) => setEvidenceKind(event.target.value)} className="w-full border border-[#293A50] bg-white px-2 py-2">
            <option value="opposition_information">Opposition Information</option>
            <option value="preliminary_image">Preliminary Image</option>
            <option value="preliminary_reference">Preliminary Reference</option>
            <option value="official_copy">Official Copy</option>
            <option value="other">Other Evidence</option>
          </select>
          <input value={evidenceSource} onChange={(event) => setEvidenceSource(event.target.value)} placeholder="Evidence source" className="w-full border border-[#293A50] bg-white px-2 py-2" />
          <input value={evidenceReference} onChange={(event) => setEvidenceReference(event.target.value)} placeholder="Source reference or tracking number" className="w-full border border-[#293A50] bg-white px-2 py-2" />
          <label className="block text-xs">Claimed event date (optional)<input type="date" value={evidenceDate} onChange={(event) => setEvidenceDate(event.target.value)} className="mt-1 w-full border border-[#293A50] bg-white px-2 py-2" /></label>
          {canEdit && <button type="submit" disabled={addEvidence.isPending} className="inline-flex items-center gap-1 border-2 border-[#293A50] bg-white px-3 py-2 font-mono text-xs font-bold"><Plus className="h-3 w-3" /> Record Evidence</button>}
        </form>

        <div className="space-y-2 border border-[#293A50]/30 p-3">
          <h3 className="font-mono text-xs font-bold uppercase">Evidence Register</h3>
          {evidence.length === 0 && <p className="text-sm italic text-[#293A50]/60">No evidence recorded.</p>}
          {evidence.map((item) => (
            <article key={item.id} className="border-b border-[#293A50]/15 pb-2 text-sm">
              <div className="font-semibold">{item.evidence_kind.replaceAll("_", " ")}</div>
              <div className="text-xs text-[#293A50]/70">{item.source || "Source not recorded"} · {item.source_reference || "No reference"} · Received {new Date(item.office_received_at).toLocaleDateString()}</div>
              {latestEvidenceAssessment(item.id) && (
                <div className="mt-1 font-mono text-[10px] text-[#293A50]/80">
                  Latest assessment: {latestEvidenceAssessment(item.id)?.assessment.replaceAll("_", " ")} · {latestEvidenceAssessment(item.id)?.reason}
                </div>
              )}
              {canEdit && item.evidence_kind === "opposition_information" && (
                <button type="button" disabled={perform.isPending} className="mt-1 border border-[#805D33] px-2 py-1 font-mono text-[10px] font-bold text-[#805D33]" onClick={() => perform.mutate(() => supabase.rpc("record_case_evidence_assessment", { p_evidence_id: item.id, p_assessment: "reliable_information", p_reason: "Evidence reviewed as reliable opposition information", p_supporting_reference: item.source_reference }))}>Verify reliable information and place hold</button>
              )}
              {canEdit && item.evidence_kind !== "opposition_information" && (
                <button type="button" disabled={perform.isPending} className="mt-1 border border-[#0F766E] px-2 py-1 font-mono text-[10px] font-bold text-[#0F766E]" onClick={() => perform.mutate(() => supabase.rpc("record_case_evidence_assessment", { p_evidence_id: item.id, p_assessment: "official_source_verified", p_reason: "Official source reviewed", p_supporting_reference: item.source_reference }))}>Verify official source</button>
              )}
            </article>
          ))}
        </div>
      </div>

      {canEdit && (
        <div className="grid gap-3 lg:grid-cols-2">
          <form className="space-y-2 border border-[#293A50]/30 bg-[#F5F7FA] p-3" onSubmit={addDocumentEventHandler}>
            <h3 className="font-mono text-xs font-bold uppercase">Record Document Dispatch or Physical Receipt</h3>
            <p className="text-xs text-[#293A50]/70">This records document movement. It does not create a verified legal-service deadline.</p>
            <select value={documentEventType} onChange={(event) => setDocumentEventType(event.target.value)} className="w-full border border-[#293A50] bg-white px-2 py-2">
              <option value="document_prepared">Document Prepared</option>
              <option value="officially_dispatched">Officially Dispatched</option>
              <option value="physically_received_by_office">Physically Received by Office</option>
              <option value="physically_received_by_applicant">Physically Received by Applicant</option>
            </select>
            <select aria-label="Document opposition matter" value={documentEventOppositionId} onChange={(event) => setDocumentEventOppositionId(event.target.value)} className="w-full border border-[#293A50] bg-white px-2 py-2">
              <option value="">Not linked to an opposition</option>
              {oppositions.map((opposition) => <option key={opposition.id} value={opposition.id}>{opposition.operational_summary || `Opposition ${opposition.id.slice(0, 8)}`}</option>)}
            </select>
            <select aria-label="Linked evidence" value={documentEventEvidenceId} onChange={(event) => setDocumentEventEvidenceId(event.target.value)} className="w-full border border-[#293A50] bg-white px-2 py-2">
              <option value="">No evidence linked</option>
              {evidence.map((item) => <option key={item.id} value={item.id}>{item.evidence_kind.replaceAll("_", " ")} · {item.source_reference || item.id.slice(0, 8)}</option>)}
            </select>
            <input required value={documentType} onChange={(event) => setDocumentType(event.target.value)} placeholder="Document type" className="w-full border border-[#293A50] bg-white px-2 py-2" />
            <input value={documentRecipient} onChange={(event) => setDocumentRecipient(event.target.value)} placeholder="Recipient or receiving party" className="w-full border border-[#293A50] bg-white px-2 py-2" />
            <input value={documentReference} onChange={(event) => setDocumentReference(event.target.value)} placeholder="Tracking or document reference" className="w-full border border-[#293A50] bg-white px-2 py-2" />
            <label className="block text-xs">Event date<input required type="date" value={documentEventDate} onChange={(event) => setDocumentEventDate(event.target.value)} className="mt-1 w-full border border-[#293A50] bg-white px-2 py-2" /></label>
            <button type="submit" disabled={perform.isPending} className="border-2 border-[#293A50] bg-white px-3 py-2 font-mono text-xs font-bold">Record Document Event</button>
          </form>

          <form className="space-y-2 border border-[#293A50]/30 bg-[#F5F7FA] p-3" onSubmit={addServiceEvent}>
            <h3 className="font-mono text-xs font-bold uppercase">Record Verified Legal Service</h3>
            <p className="text-xs text-[#293A50]/70">Requires official-source-verified evidence. Physical receipt alone is not legal service.</p>
            <select required aria-label="Official service evidence" value={serviceEvidenceId} onChange={(event) => setServiceEvidenceId(event.target.value)} className="w-full border border-[#293A50] bg-white px-2 py-2">
              <option value="">Select verified evidence</option>
              {verifiedEvidence.map((item) => <option key={item.id} value={item.id}>{item.evidence_kind.replaceAll("_", " ")} · {item.source_reference || item.id.slice(0, 8)}</option>)}
            </select>
            <select aria-label="Related opposition" value={serviceOppositionId} onChange={(event) => setServiceOppositionId(event.target.value)} className="w-full border border-[#293A50] bg-white px-2 py-2">
              <option value="">Not linked to an opposition</option>
              {oppositions.map((opposition) => <option key={opposition.id} value={opposition.id}>{opposition.operational_summary || `Opposition ${opposition.id.slice(0, 8)}`}</option>)}
            </select>
            <input required value={serviceType} onChange={(event) => setServiceType(event.target.value)} aria-label="Document type" className="w-full border border-[#293A50] bg-white px-2 py-2" />
            <input required value={serviceRecipient} onChange={(event) => setServiceRecipient(event.target.value)} placeholder="Recipient or party served" className="w-full border border-[#293A50] bg-white px-2 py-2" />
            <input required value={serviceMethod} onChange={(event) => setServiceMethod(event.target.value)} placeholder="Delivery method" className="w-full border border-[#293A50] bg-white px-2 py-2" />
            <input value={serviceReference} onChange={(event) => setServiceReference(event.target.value)} placeholder="Tracking or delivery reference" className="w-full border border-[#293A50] bg-white px-2 py-2" />
            <label className="block text-xs">Verified service date<input required type="date" value={serviceDate} onChange={(event) => setServiceDate(event.target.value)} className="mt-1 w-full border border-[#293A50] bg-white px-2 py-2" /></label>
            <button type="submit" disabled={perform.isPending || !serviceEvidenceId} className="border-2 border-[#293A50] bg-white px-3 py-2 font-mono text-xs font-bold">Record Legal Service</button>
          </form>

          <form className="space-y-2 border border-[#293A50]/30 bg-[#F5F7FA] p-3" onSubmit={addDeadlineAssessment}>
            <h3 className="font-mono text-xs font-bold uppercase">Assess Opposition Response Deadline</h3>
            <p className="text-xs text-[#293A50]/70">Enter only a deadline supported by verified service and a documented legal source; no duration is prefilled.</p>
            <select value={deadlineAssessmentState} onChange={(event) => setDeadlineAssessmentState(event.target.value)} className="w-full border border-[#293A50] bg-white px-2 py-2">
              <option value="unresolved">Unresolved - no due date</option>
              <option value="verified">Verified from legal source</option>
            </select>
            <select required value={deadlineOppositionId} onChange={(event) => setDeadlineOppositionId(event.target.value)} className="w-full border border-[#293A50] bg-white px-2 py-2">
              <option value="">Select opposition matter</option>
              {oppositions.map((opposition) => <option key={opposition.id} value={opposition.id}>{opposition.operational_summary || opposition.id}</option>)}
            </select>
            <select required value={deadlineServiceId} onChange={(event) => setDeadlineServiceId(event.target.value)} className="w-full border border-[#293A50] bg-white px-2 py-2">
              <option value="">Select verified legal-service event</option>
              {documentEvents.filter((item) => item.event_type === "legally_served" && (!deadlineOppositionId || !item.opposition_id || item.opposition_id === deadlineOppositionId)).map((item) => <option key={item.id} value={item.id}>{item.document_type} · {new Date(item.event_at).toLocaleDateString()}</option>)}
            </select>
            {deadlineAssessmentState === "verified" && <input required type="date" aria-label="Verified legal due date" value={deadlineDate} onChange={(event) => setDeadlineDate(event.target.value)} className="w-full border border-[#293A50] bg-white px-2 py-2" />}
            <input required={deadlineAssessmentState === "verified"} value={deadlineSource} onChange={(event) => setDeadlineSource(event.target.value)} placeholder="Verified legal rule/source" className="w-full border border-[#293A50] bg-white px-2 py-2" />
            <button type="submit" disabled={perform.isPending || !deadlineOppositionId || !deadlineServiceId} className="border-2 border-[#293A50] bg-white px-3 py-2 font-mono text-xs font-bold">Save Verified Assessment</button>
          </form>

          <form className="space-y-2 border border-[#293A50]/30 bg-[#F5F7FA] p-3" onSubmit={addPublicationAssessment}>
            <h3 className="font-mono text-xs font-bold uppercase">Publication Period Assessment</h3>
            <select value={publicationState} onChange={(event) => setPublicationState(event.target.value)} className="w-full border border-[#293A50] bg-white px-2 py-2">
              <option value="unresolved">Unresolved - no due date</option>
              <option value="verified">Verified from legal source</option>
            </select>
            <input type="date" aria-label="Publication date" value={publicationDate} onChange={(event) => setPublicationDate(event.target.value)} className="w-full border border-[#293A50] bg-white px-2 py-2" />
            {publicationState === "verified" && <input required type="date" aria-label="Verified publication period end date" value={publicationEndDate} onChange={(event) => setPublicationEndDate(event.target.value)} className="w-full border border-[#293A50] bg-white px-2 py-2" />}
            <input required={publicationState === "verified"} value={publicationSource} onChange={(event) => setPublicationSource(event.target.value)} placeholder="Applicable rule or legal source" className="w-full border border-[#293A50] bg-white px-2 py-2" />
            <button type="submit" disabled={perform.isPending} className="border-2 border-[#293A50] bg-white px-3 py-2 font-mono text-xs font-bold">Save Publication Assessment</button>
          </form>

          <form className="space-y-2 border border-[#293A50]/30 bg-[#F5F7FA] p-3" onSubmit={addDeadlineRule}>
            <h3 className="font-mono text-xs font-bold uppercase">Configure Deadline Rule or Reminder</h3>
            <input required value={ruleName} onChange={(event) => setRuleName(event.target.value)} placeholder="Plain-language rule name" className="w-full border border-[#293A50] bg-white px-2 py-2" />
            <select value={rulePurpose} onChange={(event) => setRulePurpose(event.target.value)} className="w-full border border-[#293A50] bg-white px-2 py-2">
              <option value="publication_period">Publication period</option><option value="opposition_response">Opposition response</option><option value="extension">Extension</option><option value="certificate_processing">Certificate processing</option><option value="other">Other</option>
            </select>
            <select value={ruleKind} onChange={(event) => setRuleKind(event.target.value)} className="w-full border border-[#293A50] bg-white px-2 py-2">
              <option value="owner_approved_operational_reminder">Owner-approved operational reminder</option>
              <option value="verified_legal_rule">Verified legal rule</option>
            </select>
            <input required={ruleKind === "verified_legal_rule"} value={ruleSource} onChange={(event) => setRuleSource(event.target.value)} placeholder="Legal source or owner approval reference" className="w-full border border-[#293A50] bg-white px-2 py-2" />
            <input value={ruleDuration} onChange={(event) => setRuleDuration(event.target.value)} placeholder="Duration (optional; never assumed)" className="w-full border border-[#293A50] bg-white px-2 py-2" />
            <button type="submit" disabled={perform.isPending} className="border-2 border-[#293A50] bg-white px-3 py-2 font-mono text-xs font-bold">Save Configurable Rule</button>
          </form>

          <form className="space-y-2 border border-[#293A50]/30 bg-[#F5F7FA] p-3" onSubmit={addReadiness}>
            <h3 className="font-mono text-xs font-bold uppercase">Payment Process Readiness</h3>
            <select value={readiness} onChange={(event) => setReadiness(event.target.value)} className="w-full border border-[#293A50] bg-white px-2 py-2">
              <option>Needs Review</option><option>Ready</option><option>Not Ready</option>
            </select>
            <select aria-label="Readiness evidence" value={serviceEvidenceId} onChange={(event) => setServiceEvidenceId(event.target.value)} className="w-full border border-[#293A50] bg-white px-2 py-2">
              <option value="">No evidence linked</option>
              {evidence.map((item) => <option key={item.id} value={item.id}>{item.evidence_kind.replaceAll("_", " ")} · {item.source_reference || item.id.slice(0, 8)}</option>)}
            </select>
            <input required value={readinessReason} onChange={(event) => setReadinessReason(event.target.value)} placeholder="Reason and exact payment-process step" className="w-full border border-[#293A50] bg-white px-2 py-2" />
            <button type="submit" disabled={perform.isPending} className="border-2 border-[#293A50] bg-white px-3 py-2 font-mono text-xs font-bold">Record Readiness Decision</button>
          </form>
        </div>
      )}

      <div className="grid gap-3 lg:grid-cols-2">
        <div className="border border-[#293A50]/30 p-3">
          <h3 className="mb-2 font-mono text-xs font-bold uppercase">Document and Legal Events</h3>
          {documentEvents.length === 0 && <p className="text-sm italic text-[#293A50]/60">No document events recorded.</p>}
          {documentEvents.map((item) => <div key={item.id} className="border-b border-[#293A50]/10 py-2 text-sm">
            <strong>{item.document_type}</strong> · {item.event_type.replaceAll("_", " ")} · {new Date(item.event_at).toLocaleString()}
            {item.recipient_party && <div className="text-xs">Recipient: {item.recipient_party}</div>}
          </div>)}
        </div>
        <div className="border border-[#293A50]/30 p-3">
          <h3 className="mb-2 font-mono text-xs font-bold uppercase">Opposition and Verified Deadline Assessments</h3>
          {oppositions.length === 0 && <p className="text-sm italic text-[#293A50]/60">No reliable opposition information recorded.</p>}
          {oppositions.map((item) => (
            <article key={item.id} className="mb-2 border-b border-[#293A50]/10 pb-2">
              <div className="font-semibold">{item.operational_summary}</div>
              <div className="text-xs">Next action: {item.next_action || "Needs review"}</div>
              {data?.deadlines.filter((deadline) => deadline.opposition_id === item.id).map((deadline) => (
                <div key={deadline.id} className="mt-1 font-mono text-xs">
                  {deadline.assessment_state === "verified" ? `Verified due ${deadline.due_date}` : "Response deadline unresolved"} · {deadline.legal_basis_source || "No legal source recorded"}
                </div>
              ))}
            </article>
          ))}
        </div>
      </div>

      <div className="grid gap-3 lg:grid-cols-3">
        <div className="border border-[#293A50]/30 p-3">
          <h3 className="mb-2 font-mono text-xs font-bold uppercase">Publication Assessments</h3>
          {publicationAssessments.length === 0 && <p className="text-sm italic text-[#293A50]/60">No publication assessment recorded.</p>}
          {publicationAssessments.map((item) => (
            <div key={item.id} className="border-b border-[#293A50]/10 py-2 text-sm">
              <strong>{item.assessment_state === "verified" ? "Verified" : item.assessment_state}</strong>
              {item.publication_date && <div className="text-xs">Publication date: {item.publication_date}</div>}
              {item.assessed_end_date && <div className="text-xs">Assessed end date: {item.assessed_end_date}</div>}
              <div className="text-xs text-[#293A50]/70">{item.rule_source_reference || "No rule source recorded"} · {new Date(item.assessed_at).toLocaleString()}</div>
            </div>
          ))}
        </div>
        <div className="border border-[#293A50]/30 p-3">
          <h3 className="mb-2 font-mono text-xs font-bold uppercase">Payment Process Readiness History</h3>
          {readinessEvents.length === 0 && <p className="text-sm italic text-[#293A50]/60">No readiness decision recorded.</p>}
          {readinessEvents.map((item) => (
            <div key={item.id} className="border-b border-[#293A50]/10 py-2 text-sm">
              <strong>{item.decision}</strong>
              <div className="text-xs">{item.reason}</div>
              <div className="text-xs text-[#293A50]/70">{new Date(item.decided_at).toLocaleString()}</div>
            </div>
          ))}
        </div>
        <div className="border border-[#293A50]/30 p-3">
          <h3 className="mb-2 font-mono text-xs font-bold uppercase">Opposition Hold Audit History</h3>
          {holdEvents.length === 0 && <p className="text-sm italic text-[#293A50]/60">No hold event recorded.</p>}
          {holdEvents.map((item) => (
            <div key={item.id} className="border-b border-[#293A50]/10 py-2 text-sm">
              <strong>{item.event_type}</strong>
              <div className="text-xs">{item.reason}</div>
              <div className="text-xs text-[#293A50]/70">{new Date(item.occurred_at).toLocaleString()}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
