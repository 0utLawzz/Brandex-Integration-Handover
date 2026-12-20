import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import test from 'node:test';
class Element{
 constructor(){this.children=[];this.textContent='';this.attrs={};}
 append(...child){this.children.push(...child);}
 replaceChildren(...child){this.children=child;}
 setAttribute(k,v){this.attrs[k]=v;}
}
const html=fs.readFileSync(new URL('Brandex-Unified-Case-Preview.html',import.meta.url),'utf8');
const ids=new Map(['cases','summary','warnings'].map(k=>[k,new Element()]));
const document={getElementById:k=>ids.get(k),createElement:()=>new Element()};
const flatten=n=>[n.textContent,...n.children.map(flatten)].join(' ');
test('rendered DOM wiring, case selection and file-open state',()=>{
 const js=html.match(/<script>\s*([\s\S]*?)<\/script>/)?.[1];
 assert.ok(js);
 let printed=false;
 vm.runInNewContext(js,{document,Intl,window:{print:()=>{printed=true}}});
 const tabs=ids.get('cases');const summary=ids.get('summary');
 assert.equal(tabs.children.length,4);
 assert.match(flatten(summary),/Example A.*Already prepared.*2 linked payments.*8,000/s);
 tabs.children[1].onclick();
 assert.match(flatten(summary),/Example B.*Not yet recorded.*None in this case/s);
 assert.equal(tabs.children[1].attrs['aria-pressed'],'true');
 tabs.children[2].onclick();
 assert.match(flatten(summary),/A-042-001.*Demo Consultant.*Example C/s);
 assert.doesNotMatch(flatten(summary),/Example A|8,000/);
 assert.match(flatten(summary),/100042.*Stage 4.*Certificate received/s);
 assert.match(flatten(summary),/Application filing.*Review and acceptance.*Publication and demand note.*Certificate and dispatch/s);
 tabs.children[3].onclick();
 assert.equal(printed,true);
 assert.match(html,/@media print\{nav\{display:none!important\}/);
});
