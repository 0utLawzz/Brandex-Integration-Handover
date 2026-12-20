import fs from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
const join = name=>stripTypeScriptTypes(fs.readFileSync(new URL(name,import.meta.url),'utf8'),{mode:'strip'}).replace(/^export /gm,'').replace(/^import .*$/gm,'');
const sources=[join('unifiedCase.ts'),join('fixtures.ts')].join('\n');
const html=`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Brandex | Unified Case Preview</title>
<style>
:root{font:16px system-ui;color:#221b18;background:#f6f0e7}body{max-width:1000px;margin:auto;padding:20px}header{border:2px solid #221b18;background:#fff9f0;padding:22px;box-shadow:5px 5px #221b18}h1{font-size:clamp(1.5rem,4vw,2.6rem);margin:6px 0}h2{margin:0 0 12px;font-size:1.1rem}header small{color:#7b2929;font-weight:750}nav{margin:22px 0;display:flex;gap:10px;flex-wrap:wrap}button{font:inherit;padding:8px 14px;border:1px solid #221b18;background:#fff;color:#221b18;cursor:pointer}button[aria-pressed=true]{background:#7b2929;color:white}.grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}section{background:white;padding:16px;border:1px solid #c5b9a8}.data{display:grid;gap:8px;margin:0}.data div{border-bottom:1px solid #ddd3c7;padding-bottom:7px}dt{font-size:.8rem;color:#635045}dd{margin:2px 0 0;font-weight:650}.tag{font-size:.85rem;color:#174c40}.warning{border-left:4px solid #7b2929;padding:8px;background:white}.foot{color:#604c40;margin-top:15px;font-size:.88rem}@media(max-width:720px){.grid{grid-template-columns:1fr}}
</style><header><small>BRANDEX • ISOLATED TEST DATA</small><h1>One case, three sources</h1><p>CMS owns case progress. Workflow owns document generation. Ledger owns payments.</p></header><nav id="cases" aria-label="Example cases"></nav><div id="summary" class="grid" aria-live="polite"></div><p id="warnings" class="warning" hidden></p><p class="foot">Synthetic staff-only scenario. No live credentials, data reads or writes, file uploads, fee payments or filing actions. Prepared documents are not filed.</p><script>
${sources}
const caseButtons=document.getElementById('cases');
const summary=document.getElementById('summary');
const warning=document.getElementById('warnings');
const el=(name,data,cls)=>{const n=document.createElement(name); if(data)n.textContent=data;if(cls)n.className=cls;return n};
const pkr=n=>new Intl.NumberFormat('en-PK',{style:'currency',currency:'PKR',maximumFractionDigits:2}).format(n/100);
function section(title,entries){const box=el('section');box.append(el('h2',title));const dl=el('dl',null,'data');for(const [k,v] of entries){const row=el('div');row.append(el('dt',k),el('dd',v));dl.append(row)}box.append(dl);return box;}
function select(index){
 const x=buildUnifiedCase(sources,demoCases[index]);
 [...caseButtons.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
 const ps=x.payments.flatMap(p=>[['Stage '+p.stage+' charged',pkr(p.charged)],['Received ('+p.receiptIds.length+' linked payments)',pkr(p.received)],['Balance',pkr(p.balance)]]);
 summary.replaceChildren(
 section('Case record · CMS',[['Case',x.ref],['Client',x.client],['Applicant',x.applicant],['Mark / class',x.mark+' / '+x.classNo],['IPO number',x.officialNumber||'Not allotted'],['Legal status','Stage '+x.stage+' · '+x.subStage]]),
 section('Documents · Workflow',x.nextDocument?[['Stage 1 packet','Already prepared · revision '+x.nextDocument.revision],['Next action','Open existing packet in source app'],['Filing status','Not filed']]:[['Stage 1 packet','Not yet recorded'],['Next action','Prepare in Doc Studio']]),
 section('Payments · Ledger',ps.length?ps:[['Linked charges','None in this case']]));
 warning.hidden=!x.issues.length; warning.textContent=x.issues.join(' · ');
}
demoCases.forEach((c,i)=>{const b=el('button',caseKey(c));b.type='button';b.onclick=()=>select(i);caseButtons.append(b)});select(0);
</script></html>`;
fs.writeFileSync(new URL('Brandex-Unified-Case-Preview.html',import.meta.url),html);
