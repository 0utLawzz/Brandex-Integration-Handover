import fs from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
const join = name=>stripTypeScriptTypes(fs.readFileSync(new URL(name,import.meta.url),'utf8'),{mode:'strip'}).replace(/^export /gm,'').replace(/^import .*$/gm,'');
const sources=[join('unifiedCase.ts'),join('fixtures.ts')].join('\n');
const html=`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Unified Case Summary</title>
<style>
:root{font:16px/1.45 system-ui,sans-serif;color:#191919;background:#fff}body{max-width:780px;margin:auto;padding:24px}h1{font-size:clamp(1.5rem,5vw,2.25rem);margin:0}h2{font-size:1rem;margin:0 0 .55em}p{margin:.35em 0}header,section{margin-bottom:1.25rem}small,.foot,dt{color:#535353}nav{display:flex;flex-wrap:wrap;gap:.5rem 1rem;margin:1rem 0 1.25rem}button{font:inherit;color:inherit;background:none;border:0;padding:.3rem 0;cursor:pointer;text-decoration:underline;text-underline-offset:.2em}button[aria-pressed=true]{font-weight:750;text-decoration-thickness:2px}button:focus-visible{outline:2px solid;outline-offset:3px}dl{margin:0}dl div{display:grid;grid-template-columns:minmax(7rem,33%) 1fr;gap:1rem;padding:.25rem 0;border-bottom:1px solid #ddd}dt,dd{margin:0;overflow-wrap:anywhere}dd{font-weight:550}.warning{font-weight:700}.foot{font-size:.875rem}li+li{margin-top:.22em}ol{padding-left:1.4em;margin:.3em 0}li span{font-weight:650}
@page{size:A4;margin:13mm}
@media print{nav{display:none!important}:root,body{color:#000;background:#fff;font-size:10pt}body{max-width:none;margin:0;padding:0}h1{font-size:17pt}header,section{margin-bottom:8pt}h2{font-size:11pt;break-after:avoid}dl div,li{break-inside:avoid}small,.foot,dt{color:#333}}
</style><header><h1>Unified Case Summary</h1><small>Sample data only</small></header><nav id="cases" aria-label="Example cases"></nav><main id="summary" aria-live="polite"></main><p id="warnings" class="warning" hidden></p><p class="foot">Internal sample. Not proof of filing, payment, or delivery.</p><script>
${sources}
const caseButtons=document.getElementById('cases');
const summary=document.getElementById('summary');
const warning=document.getElementById('warnings');
const el=(name,data,cls)=>{const n=document.createElement(name); if(data)n.textContent=data;if(cls)n.className=cls;return n};
const pkr=n=>new Intl.NumberFormat('en-PK',{style:'currency',currency:'PKR',maximumFractionDigits:2}).format(n/100);
// An additional synthetic lifecycle example. Do not infer proof for its earlier stages.
sources.cms[2].legalStage=4;
sources.cms[2].subStage='Certificate received; dispatch not recorded';
sources.cms[2].trademarkNo='100042';
sources.workflow[2].trademarkNo='100042';
sources.ledgerCases[2].trademarkNo='100042';
const stages=['Application filing','Review and acceptance','Publication and demand note','Certificate and dispatch'];
function section(title,entries){const group=el('section');group.append(el('h2',title));const dl=el('dl');for(const [k,v] of entries){const row=el('div');row.append(el('dt',k),el('dd',v));dl.append(row)}group.append(dl);return group;}
function lifecycle(x){
 const group=el('section');group.append(el('h2','Case lifecycle'));const list=el('ol');
 stages.forEach((name,i)=>{const n=i+1;const item=el('li');item.append(el('span',name),el('span',n===x.stage?' · Current: '+x.subStage:n<x.stage?' · Earlier stage; proof not shown':' · Not reached'));list.append(item)});
 group.append(list);return group;
}
function select(index){
 const x=buildUnifiedCase(sources,demoCases[index]);
 [...caseButtons.children].slice(0,demoCases.length).forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
 const ps=x.payments.flatMap(p=>[['Stage '+p.stage+' charged',pkr(p.charged)],['Received ('+p.receiptIds.length+' linked payments)',pkr(p.received)],['Balance',pkr(p.balance)]]);
 summary.replaceChildren(
 section('Case details',[['Case reference',x.ref],['Client',x.client],['Applicant',x.applicant],['Mark',x.mark],['Class',x.classNo],['IPO number',x.officialNumber||'Not allotted'],['Current status','Stage '+x.stage+' · '+x.subStage]]),
 lifecycle(x),
 section('Document history',x.documents.length?x.documents.map(d=>[d.type==='STAGE1_PACKET'?'TM-1 / TM-48 packet':d.type,(d.state==='prepared'?'Already prepared':d.state)+' · revision '+d.revision+' · '+d.date+(d.state==='prepared'?' · Not filed':'')]):[['Linked documents','Not yet recorded']]),
 section('Payment summary',ps.length?ps:[['Linked charges','None in this case']]));
 warning.hidden=!x.issues.length; warning.textContent=x.issues.join(' · ');
}
demoCases.forEach((c,i)=>{const b=el('button',caseKey(c));b.type='button';b.onclick=()=>select(i);caseButtons.append(b)});
const print=el('button','Print summary');print.type='button';print.onclick=()=>window.print();caseButtons.append(print);select(0);
</script></html>`;
fs.writeFileSync(new URL('Brandex-Unified-Case-Preview.html',import.meta.url),html);
