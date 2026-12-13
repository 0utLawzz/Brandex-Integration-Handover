import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ExternalLink, FileOutput, RefreshCw } from "lucide-react";
import { getStaffRole, generateWorkflowDocuments, listWorkflowGeneratedDocuments } from "@/lib/api";
import type { TrademarkRecord } from "@/lib/api";
import { GENERATED_DOCUMENT_LABELS } from "@/lib/workflowDocuments";
import { useToast } from "@/hooks/use-toast";

export function WorkflowDocumentsPanel({ record }: { record: TrademarkRecord }) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const documentsQuery = useQuery({
    queryKey: ["workflow-generated-documents", record.id],
    queryFn: () => listWorkflowGeneratedDocuments(record.id),
  });
  const roleQuery = useQuery({ queryKey: ["staff-role"], queryFn: getStaffRole });
  const generation = useMutation({
    mutationFn: () => generateWorkflowDocuments(record.id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["workflow-generated-documents", record.id] });
      toast({ title: "Draft documents generated", description: "The external service confirmed both document links." });
    },
    onError: (error: Error) => toast({ title: "Document generation failed", description: error.message, variant: "destructive" }),
  });

  const missing = [
    ["Serial number", record.serialNo],
    ["Trademark number", record.tmCprNo],
    ["Class number", record.appClass],
    ["Class description", record.classDescription],
    ["Trademark category", record.trademarkCategory],
    ["Mark name", record.markName],
    ["Applicant name", record.applicantName],
  ].filter(([, value]) => !String(value ?? "").trim()).map(([label]) => label);
  const isAdmin = roleQuery.data === "admin";
  const isUnavailable = record.stage === "STOPPED" || record.lifecycleState !== "ACTIVE" || record.isArchived === true;
  const lifecycleLabel: Record<string, string> = {
    ACTIVE: "active",
    CANCELLED: "cancelled",
    COMPLETED: "completed",
  };
  const unavailableReason = record.isArchived
    ? "This case is archived."
    : record.lifecycleState && record.lifecycleState !== "ACTIVE"
      ? `This case is ${lifecycleLabel[record.lifecycleState] ?? "not active"}.`
      : record.stage === "STOPPED"
        ? "This case is stopped."
        : "";

  return (
    <section className="print:hidden border-2 border-[#0C0C0C] bg-white shadow-[3px_3px_0_#0C0C0C]">
      <header className="flex flex-col gap-2 border-b-2 border-[#0C0C0C] bg-[#E8DFC7] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="flex items-center gap-2 font-mono text-sm font-bold uppercase tracking-wider">
          <FileOutput className="h-4 w-4 text-[#6C1C1F]" /> Google Drive documents
        </h2>
        <button
          type="button"
          disabled={!isAdmin || isUnavailable || missing.length > 0 || generation.isPending}
          onClick={() => generation.mutate()}
          className="inline-flex items-center justify-center gap-2 border-2 border-[#0C0C0C] bg-[#E14E27] px-3 py-2 font-mono text-xs font-bold uppercase text-white shadow-[2px_2px_0_#0C0C0C] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${generation.isPending ? "animate-spin" : ""}`} />
          {generation.isPending ? "Generating…" : "Generate TM-1 and TM-48 drafts"}
        </button>
      </header>

      <div className="space-y-4 p-4">
        <p className="text-sm text-[#6d6658]">
          Draft templates use the saved case and client profile. Generation does not execute workflow work, post a Ledger charge, or establish legal eligibility. Final template/legal review remains pending.
        </p>
        <div className="border-l-4 border-[#B0740E] bg-[#FFF0D0] p-3 text-xs text-[#6C1C1F]">
          Drive integration is server-side and must be explicitly enabled in the Preview environment. A case folder ID takes precedence over the client folder; otherwise the configured service folder is used. Only administrators can generate drafts.
        </div>

        {record.driveFolderId && (
          <p className="break-all font-mono text-xs">Saved case folder identifier: {record.driveFolderId}</p>
        )}
        {missing.length > 0 && (
          <div className="border border-[#B0740E] bg-[#FFF0D0] p-3">
            <p className="font-mono text-xs font-bold uppercase">Complete these case details to enable generation:</p>
            <p className="mt-1 text-sm">{missing.join(", ")}</p>
          </div>
        )}
        {isUnavailable && <p className="text-sm font-bold text-[#9B2525]">Documents cannot be generated. {unavailableReason}</p>}
        {!isAdmin && <p className="text-sm text-[#6d6658]">Administrator access is required to generate documents.</p>}

        {documentsQuery.isLoading ? (
          <p className="text-sm text-[#6d6658]">Loading generated document history…</p>
        ) : documentsQuery.error ? (
          <p role="alert" className="text-sm text-[#9B2525]">
            Generated document history could not be loaded: {(documentsQuery.error as Error).message}
          </p>
        ) : documentsQuery.data?.length ? (
          <ul className="space-y-2">
            {documentsQuery.data.map((document) => (
              <li key={document.id} className="flex flex-col gap-2 border border-[#0C0C0C]/20 p-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-mono text-xs font-bold uppercase">
                    {GENERATED_DOCUMENT_LABELS[document.document_type]}
                  </p>
                  <p className="mt-1 break-all text-sm">{document.document_name}</p>
                  <p className="mt-1 text-xs text-[#6d6658]">Generated {new Date(document.created_at).toLocaleString()}</p>
                </div>
                <a
                  href={document.drive_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1 border border-[#0C0C0C] px-3 py-2 font-mono text-xs font-bold uppercase text-[#6C1C1F] hover:bg-[#F8F4EC]"
                >
                  Open in Drive <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </li>
            ))}
          </ul>
        ) : <p className="text-sm text-[#6d6658]">No generated documents are recorded for this case yet.</p>}
      </div>
    </section>
  );
}
