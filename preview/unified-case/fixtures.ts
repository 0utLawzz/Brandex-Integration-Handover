import type {SourceData} from './unifiedCase.ts';
export const demoCases = [
  {series:'X',code:'042',caseNo:'001'},
  {series:'X',code:'042',caseNo:'002'},
  {series:'A',code:'042',caseNo:'001'},
] as const;
export const sources: SourceData = {
  cms: demoCases.map((k,i)=>({...k,id:'cms-demo-'+i,client:{series:k.series,code:k.code,name:k.series==='X'?'Demo Direct Client':'Demo Consultant'},
    applicant:['Example A','Example B','Example C'][i],mark:['DEMO MARK ALPHA','DEMO MARK BETA','DEMO MARK GAMMA'][i],classNo:'30',
    trademarkNo:null,legalStage:1,subStage:i===1?'Examination received':'Forms in preparation'})),
  workflow: demoCases.map((k,i)=>({...k,id:7000+i,applicant:['Example A','Example B','Example C'][i],trademarkNo:null,classNo:'30'})),
  ledgerCases: demoCases.map((k,i)=>({...k,id:'ledger-case-demo-'+i,clientId:'ledger-client-demo-'+k.series,trademarkNo:null})),
  charges: [{id:'charge-demo-1',caseId:'ledger-case-demo-0',stage:1,amountPaisa:1500000}],
  receipts: [
    {id:'receipt-demo-1',caseId:null,chargeId:'charge-demo-1',amountPaisa:500000},
    {id:'receipt-demo-2',caseId:'ledger-case-demo-0',chargeId:'charge-demo-1',amountPaisa:200000},
    {id:'receipt-void-demo',caseId:'ledger-case-demo-0',chargeId:'charge-demo-1',amountPaisa:100000,voided:true}
  ],
  documents:[{id:'document-demo-cover',workflowCaseId:7000,type:'STAGE1_PACKET',revision:1,state:'prepared',date:'2026-12-21'}],
  links:demoCases.map((identity,i)=>({identity,cmsId:'cms-demo-'+i,workflowId:7000+i,ledgerCaseId:'ledger-case-demo-'+i,ledgerClientId:'ledger-client-demo-'+identity.series}))
};
