import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AppShell } from "@/components/layout/AppShell";
import { supabase } from "@/lib/supabase";
import { getStaffRole } from "@/lib/api";
import { ShieldCheck, Check, X, Clock, AlertTriangle } from "lucide-react";

type ApprovalRequest = {
  id: string;
  original_instruction: string;
  requested_action: string;
  reason: string;
  origin: string;
  trademark_id: string | null;
  client_code_snapshot: string | null;
  trademark_number_snapshot: string | null;
  status: "Pending" | "Approved" | "Rejected" | "Executed" | "Execution Failed" | "Cancelled";
  requested_at: string;
  proposed_parameters: { stage?: string };
};

async function listApprovalRequests(): Promise<ApprovalRequest[]> {
  const { data, error } = await supabase
    .from("approval_requests")
    .select("id,original_instruction,requested_action,reason,origin,trademark_id,client_code_snapshot,trademark_number_snapshot,status,requested_at,proposed_parameters")
    .order("requested_at", { ascending: false })
    .limit(100);
  if (error) throw new Error(error.message);
  return (data ?? []) as ApprovalRequest[];
}

export function ApprovalPage() {
  const queryClient = useQueryClient();
  const [selected, setSelected] = useState<ApprovalRequest | null>(null);
  const [clientCode, setClientCode] = useState("");
  const [trademarkNumber, setTrademarkNumber] = useState("");
  const [decisionReason, setDecisionReason] = useState("");
  const [executionReason, setExecutionReason] = useState("");
  const [caseId, setCaseId] = useState("");
  const [requestClientCode, setRequestClientCode] = useState("");
  const [requestTrademarkNumber, setRequestTrademarkNumber] = useState("");
  const [originalInstruction, setOriginalInstruction] = useState("");
  const [requestReason, setRequestReason] = useState("");
  const [requestOrigin, setRequestOrigin] = useState("operator_request");
  const [requestedStage, setRequestedStage] = useState("Stage 1");
  const [sameUserExceptionReason, setSameUserExceptionReason] = useState("");
  const [workRequestId, setWorkRequestId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const { data: staffRole } = useQuery({
    queryKey: ["staff-role"],
    queryFn: getStaffRole,
  });
  const { data: requests = [], isLoading } = useQuery({
    queryKey: ["approval-requests"],
    queryFn: listApprovalRequests,
  });

  const decisionMutation = useMutation({
    mutationFn: async (decision: "Approved" | "Rejected") => {
      if (!selected) throw new Error("Select an approval request.");
      if (!decisionReason.trim()) throw new Error("A decision reason is required.");
      const { error: rpcError } = await supabase.rpc("decide_approval_request", {
        p_request_id: selected.id,
        p_decision: decision,
        p_reason: decisionReason.trim(),
        p_confirmed_client_code: clientCode.trim(),
        p_confirmed_trademark_number: trademarkNumber.trim(),
        p_step_up_evidence: null,
      });
      if (rpcError) throw new Error(rpcError.message);
    },
    onSuccess: () => {
      setSelected(null);
      setDecisionReason("");
      setClientCode("");
      setTrademarkNumber("");
      setError("");
      void queryClient.invalidateQueries({ queryKey: ["approval-requests"] });
    },
    onError: (mutationError) => setError(mutationError instanceof Error ? mutationError.message : "Approval decision failed."),
  });

  const createRequestMutation = useMutation({
    mutationFn: async () => {
      const { error: rpcError } = await supabase.rpc("create_approval_request", {
        p_original_instruction: originalInstruction.trim(),
        p_requested_action: "stage_work_completion",
        p_reason: requestReason.trim(),
        p_origin: requestOrigin,
        p_trademark_id: caseId.trim(),
        p_client_code_snapshot: requestClientCode.trim(),
        p_trademark_number_snapshot: requestTrademarkNumber.trim(),
        p_proposed_parameters: { stage: requestedStage },
        p_request_id: crypto.randomUUID(),
      });
      if (rpcError) throw new Error(rpcError.message);
    },
    onSuccess: () => {
      setCaseId("");
      setRequestClientCode("");
      setRequestTrademarkNumber("");
      setOriginalInstruction("");
      setRequestReason("");
      setError("");
      void queryClient.invalidateQueries({ queryKey: ["approval-requests"] });
    },
    onError: (mutationError) => setError(mutationError instanceof Error ? mutationError.message : "Request could not be created."),
  });

  const executeMutation = useMutation({
    mutationFn: async () => {
      if (!selected) throw new Error("Select an approved request.");
      const requestId = workRequestId ?? crypto.randomUUID();
      setWorkRequestId(requestId);
      const { error: rpcError } = await supabase.rpc("execute_approved_stage_work", {
        p_approval_request_id: selected.id,
        p_work_request_id: requestId,
        p_reason: executionReason.trim(),
        p_same_user_exception_reason: sameUserExceptionReason.trim() || null,
      });
      if (rpcError) throw new Error(rpcError.message);
    },
    onSuccess: () => {
      setSelected(null);
      setDecisionReason("");
      setExecutionReason("");
      setSameUserExceptionReason("");
      setWorkRequestId(null);
      setError("");
      void queryClient.invalidateQueries({ queryKey: ["approval-requests"] });
      void queryClient.invalidateQueries({ queryKey: ["case-legal-events"] });
    },
    onError: (mutationError) => setError(mutationError instanceof Error ? mutationError.message : "Approved work could not be executed."),
  });

  const openRequest = (request: ApprovalRequest) => {
    setSelected(request);
    setClientCode("");
    setTrademarkNumber("");
    setDecisionReason("");
    setExecutionReason("");
    setError("");
  };

  return (
    <AppShell>
      <div className="h-full overflow-auto bg-[#F5F7FA] p-4 sm:p-6">
        <div className="mb-5 flex items-center gap-3 border-b-2 border-[#293A50] pb-4">
          <ShieldCheck className="h-6 w-6 text-[#C63D33]" />
          <div>
            <h1 className="font-serif text-2xl uppercase tracking-wider text-[#293A50]">Boss Approval Panel</h1>
            <p className="font-mono text-xs text-[#293A50]/70">Review and decide requests; approval does not execute or edit a case.</p>
          </div>
        </div>

        {staffRole === "admin" && (
          <form className="mb-5 grid gap-3 border-2 border-[#293A50] bg-white p-4 md:grid-cols-2" onSubmit={(event) => { event.preventDefault(); createRequestMutation.mutate(); }}>
            <div className="md:col-span-2">
              <h2 className="font-mono text-sm font-bold uppercase">Request Stage Work Approval</h2>
              <p className="mt-1 text-xs text-[#293A50]/70">An approval only authorizes later execution; it does not mark work performed or create a charge.</p>
            </div>
            <input required value={caseId} onChange={(event) => setCaseId(event.target.value)} placeholder="Exact case identifier" className="border-2 border-[#293A50] px-3 py-2" />
            <input required value={requestClientCode} onChange={(event) => setRequestClientCode(event.target.value)} placeholder="Exact Client Code" className="border-2 border-[#293A50] px-3 py-2" />
            <input required value={requestTrademarkNumber} onChange={(event) => setRequestTrademarkNumber(event.target.value)} placeholder="Exact Trademark Number" className="border-2 border-[#293A50] px-3 py-2" />
            <select value={requestedStage} onChange={(event) => setRequestedStage(event.target.value)} className="border-2 border-[#293A50] bg-white px-3 py-2">
              <option>Stage 1</option><option>Stage 2</option><option>Stage 3</option><option>Stage 4</option>
            </select>
            <select value={requestOrigin} onChange={(event) => setRequestOrigin(event.target.value)} className="border-2 border-[#293A50] bg-white px-3 py-2">
              <option value="operator_request">Operator Request</option><option value="owner_instruction">Owner Instruction</option>
            </select>
            <input required value={originalInstruction} onChange={(event) => setOriginalInstruction(event.target.value)} placeholder="Original instruction" className="border-2 border-[#293A50] px-3 py-2" />
            <input required value={requestReason} onChange={(event) => setRequestReason(event.target.value)} placeholder="Request reason" className="border-2 border-[#293A50] px-3 py-2 md:col-span-2" />
            <button type="submit" disabled={createRequestMutation.isPending || !caseId || !requestClientCode || !requestTrademarkNumber || !originalInstruction.trim() || !requestReason.trim()} className="w-fit border-2 border-[#293A50] bg-[#293A50] px-4 py-2 font-mono text-xs font-bold text-white disabled:opacity-50">
              {createRequestMutation.isPending ? "Submitting…" : "Submit Approval Request"}
            </button>
          </form>
        )}

        {isLoading ? (
          <div className="border-2 border-[#293A50] bg-white p-6 font-mono text-sm">Loading approval requests…</div>
        ) : requests.length === 0 ? (
          <div className="border-2 border-[#293A50] bg-white p-8 text-center">
            <Clock className="mx-auto mb-3 h-8 w-8 text-[#0F766E]" />
            <div className="font-mono text-sm font-bold">NO APPROVAL REQUESTS</div>
          </div>
        ) : (
          <div className="grid gap-3 lg:grid-cols-2">
            {requests.map((request) => (
              <button
                type="button"
                key={request.id}
                onClick={() => openRequest(request)}
                className="text-left border-2 border-[#293A50] bg-white p-4 shadow-[3px_3px_0_#293A50] hover:-translate-x-0.5 hover:-translate-y-0.5"
              >
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className={`border px-2 py-1 font-mono text-xs font-bold ${request.status === "Pending" ? "border-[#805D33] bg-[#805D33]/10 text-[#805D33]" : "border-[#293A50]/30 text-[#293A50]"}`}>
                    {request.status}
                  </span>
                  <span className="font-mono text-[10px] text-[#293A50]/60">{new Date(request.requested_at).toLocaleString()}</span>
                </div>
                <div className="font-mono text-xs font-bold text-[#C63D33]">{request.requested_action === "stage_work_completion" ? "Stage Work Completion" : request.requested_action}</div>
                <div className="mt-2 text-sm text-[#293A50]">{request.reason}</div>
                <div className="mt-3 font-mono text-xs text-[#293A50]/70">
                  Client Code: {request.client_code_snapshot || "Not recorded"} · Trademark Number: {request.trademark_number_snapshot || "Not recorded"}
                </div>
              </button>
            ))}
          </div>
        )}

        {selected && (
          <div className="fixed inset-0 z-[60] grid place-items-center overflow-y-auto bg-black/50 p-2 sm:p-4" role="dialog" aria-modal="true">
            <div className="max-h-[calc(100vh-1rem)] w-full max-w-xl overflow-y-auto border-2 border-[#293A50] bg-[#F5F7FA] p-4 shadow-[8px_8px_0_#293A50] sm:max-h-[calc(100vh-2rem)] sm:p-5">
              <div className="mb-4 flex items-start justify-between border-b border-[#293A50]/30 pb-3">
                <div>
                  <div className="font-mono text-xs font-bold text-[#C63D33]">DECIDE APPROVAL REQUEST</div>
                  <h2 className="mt-1 font-serif text-xl uppercase">{selected.requested_action}</h2>
                </div>
                <button type="button" onClick={() => setSelected(null)} aria-label="Close" className="border border-[#293A50] p-1"><X className="h-4 w-4" /></button>
              </div>

              <div className="mb-4 space-y-2 text-sm text-[#293A50]">
                <p><strong>Original instruction:</strong> {selected.original_instruction}</p>
                <p><strong>Reason:</strong> {selected.reason}</p>
                <p className="font-mono text-xs">Expected Client Code: <strong>{selected.client_code_snapshot || "Not recorded"}</strong></p>
                <p className="font-mono text-xs">Expected Trademark Number: <strong>{selected.trademark_number_snapshot || "Not recorded"}</strong></p>
              </div>

              {staffRole !== "admin" ? (
                <div className="border-2 border-[#805D33] bg-[#805D33]/10 p-3 font-mono text-xs">
                  <AlertTriangle className="mr-2 inline h-4 w-4" />
                  Owner/Admin permission is required to decide this request.
                </div>
              ) : (
                <div className="space-y-3">
                    <div className="border border-[#293A50]/20 bg-white p-3 text-xs">
                      <strong>Work stage:</strong> {selected.proposed_parameters.stage || "Not recorded"} · <strong>Origin:</strong> {selected.origin.replaceAll("_", " ")}
                    </div>
                  <label className="block font-mono text-xs font-bold">CONFIRM CLIENT CODE
                    <input className="mt-1 w-full border-2 border-[#293A50] bg-white px-3 py-2" value={clientCode} onChange={(event) => setClientCode(event.target.value)} />
                  </label>
                  <label className="block font-mono text-xs font-bold">CONFIRM TRADEMARK NUMBER
                    <input className="mt-1 w-full border-2 border-[#293A50] bg-white px-3 py-2" value={trademarkNumber} onChange={(event) => setTrademarkNumber(event.target.value)} />
                  </label>
                  {selected.status === "Pending" && <label className="block font-mono text-xs font-bold">DECISION REASON
                    <textarea className="mt-1 w-full border-2 border-[#293A50] bg-white px-3 py-2" rows={3} value={decisionReason} onChange={(event) => setDecisionReason(event.target.value)} />
                  </label>}
                  {error && <div className="border border-[#C63D33] bg-[#C63D33]/10 p-2 text-sm text-[#C63D33]">{error}</div>}
                  <div className="flex gap-2">
                    {selected.status === "Pending" && <>
                      <button type="button" disabled={decisionMutation.isPending || !decisionReason.trim()} onClick={() => decisionMutation.mutate("Approved")} className="inline-flex items-center gap-2 border-2 border-[#0F766E] bg-[#0F766E] px-4 py-2 font-mono text-xs font-bold text-white">
                        <Check className="h-4 w-4" /> APPROVE
                      </button>
                      <button type="button" disabled={decisionMutation.isPending || !decisionReason.trim()} onClick={() => decisionMutation.mutate("Rejected")} className="inline-flex items-center gap-2 border-2 border-[#C63D33] bg-white px-4 py-2 font-mono text-xs font-bold text-[#C63D33]">
                        <X className="h-4 w-4" /> REJECT
                      </button>
                    </>}
                  </div>
                  {selected.status === "Approved" && selected.requested_action === "stage_work_completion" && <>
                    <label className="block font-mono text-xs font-bold">EXECUTION REASON
                      <textarea className="mt-1 w-full border-2 border-[#293A50] bg-white px-3 py-2" rows={2} value={executionReason} onChange={(event) => setExecutionReason(event.target.value)} />
                    </label>
                    <label className="block font-mono text-xs font-bold">SAME-PERSON APPROVAL/EXECUTION EXCEPTION (IF APPLICABLE)
                      <textarea className="mt-1 w-full border-2 border-[#293A50] bg-white px-3 py-2" rows={2} value={sameUserExceptionReason} onChange={(event) => setSameUserExceptionReason(event.target.value)} />
                    </label>
                    <button type="button" disabled={executeMutation.isPending || !executionReason.trim()} onClick={() => executeMutation.mutate()} className="border-2 border-[#0F766E] bg-[#0F766E] px-4 py-2 font-mono text-xs font-bold text-white">
                      {executeMutation.isPending ? "Executing…" : "Execute Approved Stage Work"}
                    </button>
                  </>}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
