import {test} from 'node:test';
import assert from 'node:assert/strict';
class El {
 constructor(tag){this.tag=tag;this.children=[];this.textContent='';this.attrs={};}
 append(...nodes){this.children.push(...nodes);}
 replaceChildren(...nodes){this.children=nodes;}
 setAttribute(k,v){this.attrs[k]=v;}
 getAttribute(k){return k==='href'?this.href:this.attrs[k];}
 removeAttribute(k){delete this.attrs[k];}
}
const walk=n=>[n,...n.children.flatMap(walk)];
test('browser-facing forms wire workflow, ledger and view selection with browser-local persistence',async()=>{
 const ids=Object.fromEntries(['nav','date','case','view','notice','reset'].map(x=>[x,new El(x)]));
 ids.date.value='2027-01-06';ids.case.value='X-042-001';
 const handlers={},stored=new Map();
 globalThis.document={createElement:t=>new El(t),getElementById:k=>ids[k]};
 globalThis.window={addEventListener:(k,v)=>{handlers[k]=v;},confirm:()=>true};
 globalThis.location={hash:'#overview'};globalThis.localStorage={getItem:k=>stored.get(k),setItem:(k,v)=>stored.set(k,v),removeItem:k=>stored.delete(k)};
 globalThis.FormData=class{constructor(form){this.fields=walk(form).filter(x=>x.name).map(f=>[f.name,f.value]);}[Symbol.iterator](){return this.fields[Symbol.iterator]();}};
 const find=t=>walk(ids.view).find(e=>e.textContent===t);
 const navigate=hash=>{location.hash='#'+hash;handlers.hashchange();};
 const submit=(title,fields)=>{
  const form=walk(ids.view).find(n=>n.onsubmit&&walk(n).some(c=>c.textContent===title));assert.ok(form,title);
  Object.entries(fields).forEach(([k,v])=>{walk(form).find(e=>e.name===k).value=v;});form.onsubmit({preventDefault(){}});
 };
 await import('../../public/unified-cms/workspace.mjs');
 assert.ok(find('Trademark case report'));assert.equal(ids.nav.children.length,6);
 navigate('ledger');submit('Make agreed fee due ('+new Intl.NumberFormat('en-PK',{style:'currency',currency:'PKR'}).format(15000)+')',{});
 submit('Record sample client receipt',{amount:'4000',reference:'TEST-1'});
 assert.ok(find('Saved to sample workspace.')||ids.notice.textContent.includes('Saved'));
 const read=()=>JSON.parse([...stored.values()][0]);
 assert.equal(read().cases[0].receipts[0].amount,400000);
 submit('Record sample client receipt',{amount:'4000',reference:'TEST-1'});
 assert.match(ids.notice.textContent,/already recorded/);
 assert.equal(read().cases[0].receipts.length,1);
 navigate('workflow');submit('Update sub-stage',{status:'Acknowledgment'});
 assert.equal(read().cases[0].status,'Acknowledgment');
 submit('Update sub-stage',{status:'Assigned'});assert.match(ids.notice.textContent,/settled/);
 navigate('documents');submit('Save a draft revision',{note:'Test only'});
 assert.ok(find('Revision 1 · Draft'));
 submit('Approve this revision',{reviewer:'Fixture'});submit('Generate final sample',{});
 assert.ok(find('Download final packet (HTML, printable)'));
 assert.equal(read().cases[0].status,'Acknowledgment');
 ids.case.value='X-042-002';ids.case.onchange();
 assert.ok(find('No packet has been prepared.'));
 ids.reset.onclick();assert.equal(stored.size,0);
});