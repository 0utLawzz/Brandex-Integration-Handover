import { useQuery } from "@tanstack/react-query";
import { listFeesForTrademark, type TrademarkRecord } from "@/lib/api";

export function CaseEventsSection({ record }: { record: TrademarkRecord; canEdit: boolean }) {
  const { data: fees = [], error } = useQuery({
    queryKey: ["case-fees", record.id],
    queryFn: () => listFeesForTrademark(record.id),
  });

  return (
    <section className="space-y-3 rounded-lg border border-stone-300 bg-white p-4 print:break-inside-avoid">
      <div className="border-b border-stone-300 pb-2">
        <h2 className="text-lg font-semibold text-[#6C1C1F]">Agent Payables</h2>
        <p className="mt-1 text-sm text-stone-600">Agent fees and payments are separate from client charges and receipts.</p>
      </div>
      {error && <p role="alert" className="text-red-700">{error.message}</p>}
      <p className="font-mono text-sm">
        Agreed case rate: {record.agentRate == null ? "Not set" : `Rs. ${Number(record.agentRate).toLocaleString()}`}
      </p>
      {fees.length === 0 && <p className="text-sm italic text-stone-600">No agent payable recorded.</p>}
      {fees.map((fee) => (
        <article key={fee.id} className="border border-stone-200 bg-[#F8F6F1] p-3">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
            <div>
              <strong>{fee.description}</strong>
              <div className="font-mono text-xs text-[#6d6658]">
                Billed Rs. {fee.amountBilled} · Paid Rs. {fee.amountPaid} · Outstanding Rs. {fee.balanceDue}
              </div>
            </div>
            {fee.balanceDue > 0 && (
              <span className="border border-[#B0740E] bg-[#FFF0D0] px-2 py-1 font-mono text-[10px] font-bold uppercase text-[#B0740E]">
                Due
              </span>
            )}
          </div>
        </article>
      ))}
    </section>
  );
}
