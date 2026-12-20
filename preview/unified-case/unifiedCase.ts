export interface ClientIdentity { series: string; code: string; name: string }
export interface CaseIdentity { series: string; code: string; caseNo: string }
export interface CmsCase extends CaseIdentity {
  id: string; client: ClientIdentity; applicant: string; mark: string; classNo: string;
  trademarkNo: string | null; legalStage: 1|2|3|4; subStage: string;
}
export interface WorkflowCase extends CaseIdentity { id: number; applicant: string; trademarkNo: string|null; classNo:string }
export interface LedgerCase extends CaseIdentity { id: string; clientId:string; trademarkNo:string|null }
export interface LedgerCharge { id:string; caseId:string; stage:number; amountPaisa:number; voided?:boolean }
export interface LedgerReceipt { id:string; caseId:string|null; chargeId:string|null; amountPaisa:number; voided?:boolean }
export interface CaseLink { identity:CaseIdentity; cmsId:string; workflowId:number; ledgerCaseId:string; ledgerClientId:string }
export interface WorkflowDocument { id:string; workflowCaseId:number; type:string; revision:number; state:'prepared'|'final'|'filed'; date:string }
export interface SourceData {
  cms: CmsCase[]; workflow: WorkflowCase[]; ledgerCases:LedgerCase[]; charges:LedgerCharge[];
  receipts: LedgerReceipt[]; documents:WorkflowDocument[]; links:CaseLink[];
}
function numericPart(v:string,part:string) {
  if (!/^\d+$/.test(v)) throw new Error('Invalid '+part);
  const normalized = v.replace(/^0+(?=\d)/, '');
  return normalized.padStart(3,'0');
}
export function caseKey(x:CaseIdentity) {
  const series=x.series.trim().toUpperCase();
  if (!/^[A-Z][A-Z0-9]{0,7}$/.test(series)) throw new Error('Invalid series');
  return [series,numericPart(x.code,'client code'),numericPart(x.caseNo,'case number')].join('-');
}
function exact<T>(items:T[], matches:(r:T)=>boolean, error:string):T {
  const hits=items.filter(matches);
  if(hits.length!==1) throw new Error(error);
  return hits[0];
}
function normalizedTm(s:string|null) {
  return s?.replace(/\D/g,'')||null;
}
function money(n:number) {
  if (!Number.isSafeInteger(n)||n<0) throw new Error('Invalid money in source projection');
  return n;
}
export function buildUnifiedCase(input:SourceData, identity:CaseIdentity) {
  const ref=caseKey(identity);
  const link=exact(input.links,x=>caseKey(x.identity)===ref,'Case mapping missing or ambiguous');
  const cms=exact(input.cms,x=>x.id===link.cmsId,'CMS mapping unresolved');
  const workflow=exact(input.workflow,x=>x.id===link.workflowId,'Workflow mapping unresolved');
  const ledger=exact(input.ledgerCases,x=>x.id===link.ledgerCaseId,'Ledger mapping unresolved');
  if (new Set([caseKey(cms),caseKey(workflow),caseKey(ledger),ref]).size!==1 || ledger.clientId!==link.ledgerClientId ||
      cms.client.series.trim().toUpperCase()!==cms.series.trim().toUpperCase() || numericPart(cms.client.code,'client code')!==numericPart(cms.code,'client code')) {
    throw new Error('Source identity mismatch; review required');
  }
  if(new Set([cms.trademarkNo,workflow.trademarkNo,ledger.trademarkNo].map(normalizedTm).filter(Boolean)).size>1) {
    throw new Error('Official number mismatch; review required');
  }
  if(Number(cms.classNo)!==Number(workflow.classNo)) throw new Error('Class mismatch; review required');
  const charges=input.charges.filter(x=>x.caseId===ledger.id&&!x.voided);
  const allocated=new Set<string>(); const unresolved=new Set<string>();
  const payments=charges.map(charge=>{
    const seen=new Set<string>();
    const receipts=input.receipts.filter(r=>{
      if(r.voided||r.chargeId!==charge.id) return false;
      if(r.caseId!==null&&r.caseId!==ledger.id){unresolved.add(r.id);return false;}
      if(seen.has(r.id)){unresolved.add(r.id);return false;}
      seen.add(r.id); return true;
    });
    // A repeated receipt ID is ambiguous; exclude that ID rather than silently double-counting it.
    const unique=receipts.filter(r=>!unresolved.has(r.id));
    unique.forEach(r=>allocated.add(r.id));
    const received=unique.reduce((sum,r)=>money(sum+money(r.amountPaisa)),0);
    return {chargeId:charge.id,stage:charge.stage,charged:money(charge.amountPaisa),received,balance:charge.amountPaisa-received,receiptIds:unique.map(r=>r.id)};
  });
  for(const r of input.receipts) if(!r.voided&&r.caseId===ledger.id&&!allocated.has(r.id)) unresolved.add(r.id);
  const docs=input.documents.filter(d=>d.workflowCaseId===workflow.id);
  const officialNumber=normalizedTm(cms.trademarkNo);
  const issues:string[]=[];
  if(cms.applicant.trim().toUpperCase()!==workflow.applicant.trim().toUpperCase()) issues.push('Applicant mismatch; compare saved sources');
  if(cms.trademarkNo===null && [workflow.trademarkNo,ledger.trademarkNo].some(Boolean)) issues.push('Official number exists outside CMS; verify before applying');
  if(unresolved.size) issues.push('One or more payment allocations need review');
  return {ref,client:cms.client.name,applicant:cms.applicant,mark:cms.mark,classNo:cms.classNo,officialNumber,
    stage:cms.legalStage,subStage:cms.subStage,payments,documents:docs,issues,
    nextDocument:docs.find(d=>d.type==='STAGE1_PACKET'&&d.revision===1)||null};
}
