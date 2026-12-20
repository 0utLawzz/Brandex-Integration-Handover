import { useState } from "react";
import { buildUnifiedCase, caseKey } from "../../preview/unified-case/unifiedCase";
import { demoCases, sources } from "../../preview/unified-case/fixtures";

const pkr = (value: number) => new Intl.NumberFormat("en-PK", { style: "currency", currency: "PKR" }).format(value / 100);

function Group({ title, items }: { title:string; items:[string,string][] }) {
  return <section className="border-2 border-black bg-white p-4">
    <h2 className="mb-3 text-lg font-bold">{title}</h2>
    <dl className="grid gap-2">{items.map(([label,value]) =>
      <div className="border-b border-stone-200 pb-2" key={label}><dt className="text-xs uppercase text-stone-600">{label}</dt><dd className="font-semibold">{value}</dd></div>
    )}</dl>
  </section>;
}

export function UnifiedCasePreview() {
  const [index, select] = useState(0);
  const current = buildUnifiedCase(sources, demoCases[index]);
  const payments: [string,string][] = current.payments.flatMap((p):[string,string][] => [
    ["Charged (Stage "+p.stage+")",pkr(p.charged)],["Received",pkr(p.received)+" ("+p.receiptIds.length+" linked payments)"],["Balance",pkr(p.balance)],
  ]);
  return <main className="mx-auto max-w-5xl space-y-5 p-4 sm:p-8">
    <header className="border-2 border-black bg-[#FFF9F0] p-5">
      <p className="font-mono text-xs font-semibold uppercase text-[#7b2929]">Brandex · Isolated preview</p>
      <h1 className="mt-2 text-3xl font-bold">Unified case</h1>
      <p className="mt-2 text-sm">Synthetic records only. No live queries, writes, filings, or payments.</p>
      <a className="mt-2 inline-block underline" href={import.meta.env.BASE_URL + "unified-cms/index.html"}>Open the working CMS test workspace</a>
    </header>
    <nav className="flex flex-wrap gap-2" aria-label="Example cases">
      {demoCases.map((c,i)=><button key={caseKey(c)} aria-pressed={index===i} className={index===i?"border-2 border-black bg-[#7b2929] p-2 text-white":"border-2 border-black bg-white p-2"} type="button" onClick={()=>select(i)}>{caseKey(c)}</button>)}
    </nav>
    <div className="grid gap-3 md:grid-cols-3" aria-live="polite">
      <Group title="Case record · CMS" items={[["Case",current.ref],["Client",current.client],["Applicant",current.applicant],["Mark",current.mark],["Class",current.classNo],["IPO number",current.officialNumber||"Not allotted"],["Legal status","Stage "+current.stage+" · "+current.subStage]]}/>
      <Group title="Documents · Workflow" items={current.nextDocument?[["Stage 1 packet","Revision "+current.nextDocument.revision+" · "+current.nextDocument.state],["Next action","Open the existing record in the source app"]]:[["Stage 1 packet","Not yet recorded"],["Next action","Prepare in Doc Studio"]]}/>
      <Group title="Payments · Ledger" items={payments.length?payments:[["Linked charges","None in this case"]]}/>
    </div>
    {current.issues.length>0&&<p role="status" className="border-l-4 border-[#7b2929] bg-white px-3 py-2">{current.issues.join(" · ")}</p>}
  </main>;
}
