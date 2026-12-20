import {initial,apply,stageOf,lanes,journalRows,balance,clocks,packetHtml} from './engine.mjs';
const key='brandex-unified-cms-samples-v1';
let state=initial();
try{const cached=JSON.parse(localStorage.getItem(key));if(cached?.version===1&&Array.isArray(cached.cases)&&cached.cases.length)state=cached;}catch{}
let picked=state.cases[0].ref, openRevision=null, previewRevision=null;
const by=id=>document.getElementById(id);
const money=n=>new Intl.NumberFormat('en-PK',{style:'currency',currency:'PKR'}).format(n/100);
const pageNames={overview:'Case overview',workflow:'Workflow',agents:'Agents',ledger:'Payments',documents:'Documents',journal:'Journal'};
const names=['Filing & acknowledgment','Assignment & outcome','Publication & demand note','Certificate processing'];
const make=(tag,text)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;return n;};
const group=(title,...children)=>{const section=make('section');section.append(make('h3',title),...children);return section;};
const paragraph=text=>make('p',text);
function grid(values){const d=make('dl');for(const [k,v] of values){const r=make('div');r.append(make('dt',k),make('dd',v));d.append(r);}return d;}
function list(values,empty){const ul=make('ul');if(!values.length)return paragraph(empty);values.forEach(v=>ul.append(make('li',v)));return ul;}
function message(text,error=false){by('notice').textContent=text;by('notice').className=error?'error':'';}
function mutate(action,values={}){
 try{const next=apply(state,picked,action,values,by('date').value);let stored=true;
 try{localStorage.setItem(key,JSON.stringify(next));}catch{stored=false;}state=next;
 message(stored?'Saved to sample workspace.':'Saved for this tab only. Browser storage is unavailable.');render();
 }catch(e){message(e.message,true);}
}
function button(text,onclick){const b=make('button',text);b.type='button';b.onclick=onclick;return b;}
function action(title,verb,fields=[],fixed={}){
 const f=make('form');
 if(fields.length){const area=make('div');area.className='fields';f.append(area);
 for(const {name,label,options,type,required=true} of fields){
 const field=make('label',label), input=make(options?'select':'input');
 input.name=name;input.required=required;
 if(options){for(const v of options){const opt=make('option',Array.isArray(v)?v[1]:v);opt.value=Array.isArray(v)?v[0]:v;input.append(opt);}}
 else {input.type=type??'text';input.maxLength=300;if(name==='amount'||name==='rate'){input.inputMode='decimal';input.placeholder='0.00';}}
 field.append(input);area.append(field);
 }}
 const submit=make('button',title);submit.type='submit';f.append(submit);
 f.onsubmit=e=>{e.preventDefault();mutate(verb,{...fixed,...Object.fromEntries(new FormData(f))});};
 return f;
}
function report(c,withPrint=true){
 const today=by('date').value,stage=stageOf(c.status),clock=clocks(c,today), report=make('article');
 report.className='case-report';
 const title=make('div');title.className='report-title';const logo=make('img');logo.src='../branding/brandex-logo-14.png';logo.alt='Brandex Law Associates';title.append(logo,make('h2','Trademark case report'),paragraph('Internal sample · '+today));
 report.append(title,group('Case particulars',grid([['Case reference',c.ref],['Client',c.client],['Applicant',c.applicant],['Mark',c.mark],['Class',c.classNo],['TM number',c.number??'Not allotted'],['Status',stage?'Stage '+stage+' · '+c.status:c.status],['Status since',c.entered]])));
 report.append(group('Stage record',list(names.map((name,i)=>'Stage '+(i+1)+' · '+name+(stage===i+1?' · '+c.status:stage>i+1?' · Earlier stage':'') ),'')));
 report.append(group('Assignment, publication and deadlines',grid([['Agent',c.agent?c.agent.name+' · '+c.agent.date:'Not assigned'],['Journal',c.journal?c.journal.issue+' · page '+c.journal.page+' · '+c.journal.date:'Not linked'],['Publication follow-up',clock.publication??'—'],['Demand note submitted',c.dNoteSubmitted??'—'],['Certificate follow-up',clock.certificate??'—'],['Oppositions',String(c.oppositions.length)],['Delivery',c.delivery?c.delivery.date+' · '+c.delivery.reference:'Not confirmed']])));
 const totals=c.charge.map(x=>{const b=balance(c,x.stage);return 'Stage '+x.stage+' · charged '+money(b.charged)+' · received '+money(b.received)+' · due '+money(b.due);});
 report.append(group('Ledger and documents',list([...totals,...c.documents.map(p=>'Packet revision '+p.revision+' · '+p.state+' · '+p.created)],'No linked transactions or documents.')));
 if(c.history.length)report.append(group('Recent history',list(c.history.slice(0,6).map(h=>h.date+' · '+h.event+' · '+h.detail),'')));
 if(withPrint){const print=button('Print A4 report',()=>window.print());print.className='no-print';report.append(print);}
 return report;
}
function render(){
 const path=location.hash.slice(1), view=Object.hasOwn(pageNames,path)?path:'overview', c=state.cases.find(x=>x.ref===picked), stage=stageOf(c.status), main=by('view');
 for(const a of by('nav').children){if(a.getAttribute('href')==='#'+view)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');}
 main.replaceChildren();
 if(!c)return;
 let clock;
 try{clock=clocks(c,by('date').value);}catch(e){message(e.message,true);return;}
 if(view==='overview'){main.append(report(c));return;}
 main.append(make('h2',pageNames[view]),paragraph(c.ref+' · '+c.mark+' · '+(stage?'Stage '+stage+' / ':'')+c.status));
 if(view==='workflow'){
   main.append(group('Processing time',grid([['Sub-stage entered',c.entered],['Days since entry',clock.daysInStatus>=0?String(clock.daysInStatus):'Recorded date is earlier than entry'],['Assigned on',c.agent?.date??'No recorded assignment'],['Publication follow-up',clock.publication??'Not started'],['Certificate follow-up',clock.certificate??'Not started']]),paragraph('Internal counters, not statutory deadlines or service estimates.')));
   if(lanes[c.status].length)main.append(action('Update sub-stage','advance',[{name:'status',label:'Next workflow step',options:lanes[c.status]}]));
   if(c.status==='CER Dispatch'&&!c.delivery)main.append(action('Confirm delivery','delivery',[{name:'reference',label:'Staff confirmation or tracking reference'}]));
   if(stage)main.append(action('Stop case','stop',[{name:'reason',label:'Stop reason'}]));
   main.append(group('Audit trail',list(c.history.map(h=>h.date+' · '+h.event+' · '+h.detail),'No events recorded.')));
 }
 if(view==='agents'){
   main.append(group('Agent assignment',grid([['Assigned agent',c.agent?.name??'None'],['Assigned date',c.agent?.date??'—'],['Agreed rate',c.agent?money(c.agent.rate):'—'],['Payable at acceptance',c.payable?money(c.payable.amount):'None'],['Agent balance',c.payable?money(c.payable.outstanding):'—']]),paragraph('Agent payables and payments are separate from client receipts.')));
   if(c.status==='Assigned')main.append(action('Save assignment','assign',[{name:'agent',label:'Agent',options:state.agentDirectory},{name:'rate',label:'Agreed rate (PKR)'}]));
   if(stage&&c.payable?.outstanding>0)main.append(action('Record sample agent payment','agent-payment',[{name:'amount',label:'Amount (PKR)'},{name:'reference',label:'Agent payment reference'}]));
   if(c.payable)main.append(list(c.payable.payments.map(x=>x.date+' · '+x.reference+' · '+money(x.amount)),'No agent payments recorded.'));
 }
 if(view==='ledger'){
   main.append(group('Case ledger',grid(names.map((label,i)=>{const b=balance(c,i+1);return ['Stage '+(i+1),b.charged?money(b.charged)+' charged · '+money(b.received)+' received · '+money(b.due)+' due':'No charge recorded'];})),paragraph('Only the current stage fee can be made due. Posting a receipt does not move the case.')));
   if(stage&&c.fees[stage]&&!c.charge.some(x=>x.stage===stage))main.append(action('Make agreed fee due ('+money(c.fees[stage])+')','charge'));
   if(stage&&balance(c,stage).due>0)main.append(action('Record sample client receipt','receipt',[{name:'amount',label:'Amount (PKR)'},{name:'reference',label:'Payment reference'}]));
   main.append(group('Client receipts',list(c.receipts.map(x=>x.date+' · Stage '+x.stage+' · '+x.reference+' · '+money(x.amount)),'No receipts recorded.')));
 }
 if(view==='documents'){
   main.append(paragraph('This is a sample packet renderer. It does not submit anything or use production Doc Studio. Final output is tied to the approved revision.'));
   if(stage===1)main.append(action('Save a draft revision','draft',[{name:'note',label:'Review note (optional)',required:false}]));
   const latest=c.documents.at(-1);
   for(const p of c.documents.slice().reverse()){
     const area=group('Revision '+p.revision+' · '+p.state,paragraph('Prepared '+p.created+(p.approved?' · Approved '+p.approved.date+' by '+p.approved.reviewer:'')));
     const open=button(openRevision===p.revision?'Close preview':'Open office preview',()=>{openRevision=openRevision===p.revision?null:p.revision;previewRevision=null;render();});area.append(open);
     area.append(button('Open applicant preview',()=>{previewRevision=previewRevision===p.revision?null:p.revision;openRevision=null;render();}));
     if(openRevision===p.revision||previewRevision===p.revision){const frame=make('iframe');frame.title='Sample document preview';frame.setAttribute('sandbox','');frame.srcdoc=packetHtml(p,previewRevision===p.revision);area.append(frame);}
     if(stage&&p===latest&&p.state==='Draft')area.append(action('Approve this revision','approve',[{name:'reviewer',label:'Reviewer'}],{revision:p.revision}));
     if(stage&&p===latest&&p.state==='Approved')area.append(action('Generate final sample','finalize',[],{revision:p.revision}));
     if(p.state==='Final'){const download=make('a','Download final packet (HTML, printable)');const blob=new Blob([packetHtml(p)],{type:'text/html'});const url=URL.createObjectURL(blob);download.href=url;download.download=c.ref+'-sample-r'+p.revision+'.html';documentUrls.push(url);area.append(paragraph('Final sample only. Not filed.'),download);}
     main.append(area);
   }
   if(!latest)main.append(paragraph('No packet has been prepared.'));
 }
 if(view==='journal'){
   main.append(group('Publication match',grid([['Case TM number',c.number??'Not allotted'],['Class',c.classNo],['Matched journal',c.journal?c.journal.issue+' · page '+c.journal.page+' · '+c.journal.date:'Not linked'],['Publication follow-up',clock.publication??'Not started']]),paragraph('Uses the test journal row only. A match is not official publication proof by itself.')));
   if(['Accepted','Hearing'].includes(c.status)&&!c.journal)main.append(action('Link sample journal entry','journal',[{name:'journal',label:'Journal entry',options:journalRows.map(x=>[x.id,x.issue+' / TM '+x.number+' / class '+x.classNo])}]));
   if(stage===3)main.append(action('Record opposition','opposition',[{name:'reference',label:'Opposition reference'},{name:'received',label:'Received date',type:'date'}]));
   for(const o of clock.oppositions){const row=group(o.id,paragraph('Received '+o.received+' · internal response date '+o.due+(o.responded?' · response recorded '+o.responded:'')));
   if(stage===3&&!o.responded){if(!o.extended)row.append(action('Record single extension','opposition-extend',[],{reference:o.id}));row.append(action('Record TM-56 response','opposition-response',[],{reference:o.id}));}main.append(row);}
 }
}
const documentUrls=[];
function refresh(){for(const url of documentUrls)URL.revokeObjectURL(url);documentUrls.length=0;render();}
Object.entries(pageNames).forEach(([key,title])=>{const a=make('a',title);a.href='#'+key;by('nav').append(a);});
state.cases.forEach(c=>{const opt=make('option',c.ref+' · '+c.mark);opt.value=c.ref;by('case').append(opt);});
by('case').onchange=()=>{picked=by('case').value;openRevision=null;previewRevision=null;message('');refresh();};
by('date').onchange=()=>{message('');refresh();};
by('reset').onclick=()=>{if(!window.confirm('Reset all sample changes in this browser?'))return;state=initial();try{localStorage.removeItem(key);}catch{}openRevision=null;previewRevision=null;message('Sample data reset.');refresh();};
window.addEventListener('hashchange',()=>{message('');refresh();});
refresh();
