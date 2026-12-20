const clone = value => JSON.parse(JSON.stringify(value));
export const lanes = {
  'Filing':['Examination','Acknowledgment'], 'Examination':['Acknowledgment'],
  'Acknowledgment':['Assigned'], 'Assigned':['Accepted','Hearing'],
  'Accepted':['Published'], 'Hearing':['Published'], 'Published':['D-Note Received'],
  'D-Note Received':['D-Note Submitted'], 'D-Note Submitted':['CER Acknowledge'],
  'CER Acknowledge':['CER Received'], 'CER Received':['CER Dispatch'], 'CER Dispatch':[], 'STOPPED':[],
};
const stages = ['Filing|Examination|Acknowledgment','Assigned|Accepted|Hearing','Published|D-Note Received|D-Note Submitted','CER Acknowledge|CER Received|CER Dispatch'].map(s=>s.split('|'));
export const stageOf = status => stages.findIndex(s=>s.includes(status))+1;
const date = value => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value||'')) throw Error('Choose a valid date.');
  const d=new Date(value+'T00:00:00Z');
  if (!Number.isFinite(+d)||d.toISOString().slice(0,10)!==value) throw Error('Choose a valid date.');
  return d;
};
const iso=d=>d.toISOString().slice(0,10);
export function addDays(value,n){ const d=date(value);d.setUTCDate(d.getUTCDate()+n);return iso(d); }
export function addMonths(value,n){const d=date(value),day=d.getUTCDate();d.setUTCDate(1);d.setUTCMonth(d.getUTCMonth()+n);const end=new Date(+d);end.setUTCMonth(end.getUTCMonth()+1,0);d.setUTCDate(Math.min(day,end.getUTCDate()));return iso(d);}
const days=(start,end)=>Math.round((date(end)-date(start))/86400000);
const required=(str,message)=>{const value=String(str??'').trim();if(!value||value.length>120)throw Error(message);return value;};
export function paisa(str){const value=String(str??'').trim();if(!/^\d{1,8}(\.\d{1,2})?$/.test(value))throw Error('Enter a PKR amount with up to two decimals.');const [whole,decimal='']=value.split('.');return Number(whole)*100+Number(decimal.padEnd(2,'0'));}
const positive=(v,msg)=>{if(!Number.isSafeInteger(v)||v<=0)throw Error(msg);return v;};
const sampleCase=(ref,mark,number,applicant)=>({ref,mark,number,applicant,client:'Sample Client',classNo:'30',status:'Filing',entered:'2026-12-01',fees:{1:1500000,2:600000,3:900000,4:0},charge:[],receipts:[],agent:null,payable:null,journal:null,oppositions:[],documents:[],history:[],dNoteSubmitted:null,delivery:null});
export const initial = () => ({version:1,cases:[sampleCase('X-042-001','DEMO MARK ALPHA','100041','Example A'),sampleCase('X-042-002','DEMO MARK BETA',null,'Example B')],agentDirectory:['Sample Agent · Karachi','Sample Agent · Lahore']});
export const journalRows=Object.freeze([
  Object.freeze({id:'sample-001',issue:'DEMO 12',date:'2026-12-31',page:12,number:'100041',classNo:'30'}),
  Object.freeze({id:'sample-002',issue:'DEMO 12',date:'2026-12-31',page:13,number:'100042',classNo:'30'}),
]);
export function balance(c,stage){const charged=c.charge.find(x=>x.stage===stage)?.amount??0;const received=c.receipts.filter(r=>r.stage===stage).reduce((total,r)=>total+r.amount,0);return {charged,received,due:charged-received};}
export function clocks(c,today){return {daysInStatus:days(c.entered,today),assignmentAge:c.agent?days(c.agent.date,today):null,publication:c.journal?addMonths(c.journal.date,2):null,certificate:c.dNoteSubmitted?addDays(c.dNoteSubmitted,25):null,oppositions:c.oppositions.map(o=>({...o,due:o.extended?addMonths(addMonths(o.received,1),1):addMonths(o.received,1)}))};}
export function apply(state,ref,action,input,today){
  date(today);const s=clone(state),c=s.cases.find(x=>x.ref===ref);
  if(!c)throw Error('Case not found.');
  const stage=stageOf(c.status); if(!stage)throw Error('Stopped cases are read-only.');
  const log=(event,detail)=>{ c.history.unshift({date:today,event,detail}); };
  switch(action){
    case 'charge': {
      if(!c.fees[stage])throw Error('No agreed fee for this stage.');
      if(c.charge.some(x=>x.stage===stage))throw Error('This stage charge is already recorded.');
      c.charge.push({stage,amount:c.fees[stage]});log('Charge made due','Stage '+stage);break;
    }
    case 'receipt': {
      const refId=required(input.reference,'Enter a payment reference.').toUpperCase(), amount=positive(paisa(input.amount),'Receipt must be positive.'), due=balance(c,stage).due;
      if(s.cases.some(x=>x.receipts.some(r=>r.reference===refId)))throw Error('Payment reference already recorded.');
      if(!due||amount>due)throw Error('Receipt exceeds the current outstanding balance or no charge is due.');
      c.receipts.push({stage,reference:refId,amount,date:today});log('Client receipt',refId);break;
    }
    case 'assign': {
      if(c.status!=='Assigned')throw Error('Agent is set while Stage 2 is Assigned.');
      if(!s.agentDirectory.includes(input.agent))throw Error('Select an agent.');
      c.agent={name:input.agent,rate:paisa(input.rate),date:today};log('Agent assigned',input.agent);break;
    }
    case 'agent-payment': {
      if(!c.payable)throw Error('No agent payable exists.');
      const amount=positive(paisa(input.amount),'Agent payment must be positive.'), paymentRef=required(input.reference,'Enter an agent payment reference.').toUpperCase();
      if(s.cases.some(x=>x.payable?.payments.some(p=>p.reference===paymentRef)))throw Error('Agent payment reference already recorded.');
      if(amount>c.payable.outstanding)throw Error('Agent payment exceeds outstanding.');
      c.payable.outstanding-=amount;c.payable.payments.push({amount,reference:paymentRef,date:today});log('Agent payment',paymentRef);break;
    }
    case 'journal': {
      if(!['Accepted','Hearing'].includes(c.status))throw Error('Confirm a Stage 2 outcome before linking publication.');
      const row=journalRows.find(x=>x.id===input.journal);
      if(!row||!c.number||row.number!==c.number||row.classNo!==c.classNo)throw Error('Journal entry does not match this case number and class.');
      if(row.date>today)throw Error('Publication date cannot be after the recorded date.');
      if(c.journal)throw Error('This case already has a publication match.');
      c.journal=clone(row);log('Journal matched',row.issue+' · page '+row.page);break;
    }
    case 'opposition': {
      if(stage!==3)throw Error('Opposition events belong to Stage 3.');
      const id=required(input.reference,'Enter an opposition reference.').toUpperCase();date(input.received);
      if(input.received>today||input.received<c.journal.date||c.oppositions.some(o=>o.id===id))throw Error('Invalid date or duplicate opposition.');
      c.oppositions.push({id,received:input.received,extended:false,responded:null});log('Opposition received',id);break;
    }
    case 'opposition-extend':
    case 'opposition-response': {
      if(stage!==3)throw Error('Opposition actions belong to Stage 3.');
      const o=c.oppositions.find(x=>x.id===input.reference);
      if(!o||o.responded)throw Error('No open opposition with that reference.');
      const due=o.extended?addMonths(addMonths(o.received,1),1):addMonths(o.received,1);
      if(action==='opposition-extend'){if(o.extended)throw Error('One extension already recorded.');o.extended=true;log('Opposition extension',o.id);}
      else {if(today<o.received||today>due)throw Error('Outside the CMS internal response window; review separately.');o.responded=today;log('TM-56 response recorded',o.id);}
      break;
    }
    case 'delivery': {
      if(c.status!=='CER Dispatch')throw Error('Record dispatch before delivery.');
      if(c.delivery)throw Error('Delivery already recorded.');
      c.delivery={date:today,reference:required(input.reference,'Record staff confirmation or a delivery reference.')};log('Delivery confirmed separately',c.delivery.reference);break;
    }
    case 'advance': {
      const next=input.status;
      if(!lanes[c.status].includes(next))throw Error('That workflow transition is not allowed.');
      if(today<c.entered)throw Error('An event cannot precede the current sub-stage.');
      const nextStage=stageOf(next);
      if(nextStage!==stage && c.fees[stage] && (!balance(c,stage).charged||balance(c,stage).due!==0))throw Error('The current stage charge must be recorded and settled under the existing CMS rule.');
      if(next==='Accepted'){
        if(!c.agent)throw Error('Set an agent and agreed rate before acceptance.');
        if(!c.payable)c.payable={agent:c.agent.name,amount:c.agent.rate,outstanding:c.agent.rate,payments:[]};
      }
      if(next==='Published'&&!c.journal)throw Error('Link a matching journal entry first.');
      if(next==='D-Note Submitted')c.dNoteSubmitted=today;
      log('Workflow update',c.status+' → '+next);c.status=next;c.entered=today;break;
    }
    case 'stop': {const reason=required(input.reason,'A stop reason is required.');c.status='STOPPED';c.entered=today;log('Stopped',reason);break;}
    case 'draft': {
      if(stage!==1)throw Error('Stage 1 packet drafts are prepared in Stage 1.');
      const snapshot={ref:c.ref,client:c.client,applicant:c.applicant,mark:c.mark,classNo:c.classNo,number:c.number,reviewNote:String(input.note??'').trim().slice(0,300)};
      const last=c.documents.at(-1);
      if(last&&JSON.stringify(last.snapshot)===JSON.stringify(snapshot))throw Error('This revision already exists. Open it in Documents.');
      const revision=c.documents.length+1;
      c.documents.push({revision,created:today,state:'Draft',snapshot,approved:null});log('Packet draft','Revision '+revision);break;
    }
    case 'approve': {
      const packet=c.documents.at(-1);
      if(!packet||packet.revision!==Number(input.revision)||packet.state!=='Draft')throw Error('Only the current draft revision can be approved.');
      packet.state='Approved';packet.approved={date:today,reviewer:required(input.reviewer,"Enter the reviewer's name.")};log('Packet approved','Revision '+packet.revision);break;
    }
    case 'finalize': {
      const packet=c.documents.at(-1);
      if(!packet||packet.revision!==Number(input.revision)||packet.state!=='Approved')throw Error('Approve the current revision before final generation.');
      packet.state='Final';packet.finalized=today;log('Sample packet generated','Revision '+packet.revision+' · not filed');break;
    }
    default: throw Error('Unknown action.');
  }
  return s;
}
const escaped=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
export function packetHtml(p,applicantOnly=false){
  if(!p)throw Error('Select a revision.');
  const x=p.snapshot;
  const details='<dl>'+Object.entries({'Case':x.ref,'Client':x.client,'Applicant':x.applicant,'Mark':x.mark,'Class':x.classNo,'IPO number':x.number??'Not allotted','Review note':x.reviewNote}).map(([k,v])=>'<dt>'+escaped(k)+'</dt><dd>'+escaped(v)+'</dd>').join('')+'</dl>';
  const page=(title,body)=>'<section><h1>'+title+'</h1><p>Sample only · revision '+Number(p.revision)+' · '+escaped(p.state)+' · not valid for filing</p>'+body+'</section>';
  return '<!doctype html><html lang="en"><meta charset="utf-8"><title>Sample case packet</title><style>@page{size:A4;margin:14mm}body{color:#161616;background:#fff;font:12pt/1.45 Georgia,serif;max-width:190mm;margin:auto;padding:12px}section+section{break-before:page}dt{font-weight:bold}dd{margin:0 0 10pt}</style>'+(!applicantOnly?page('Office cover',details):'')+page('TM-1 · Application details',details)+page('TM-48 · Agent authorization details',details)+'</html>';
}
