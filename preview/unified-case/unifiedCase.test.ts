import test from 'node:test';
import assert from 'node:assert/strict';
import {buildUnifiedCase,caseKey} from './unifiedCase.ts';
import {sources,demoCases} from './fixtures.ts';
test('separate series and case IDs; preserve zeroes and permit case 1000',()=>{
  assert.equal(caseKey({...demoCases[0],code:'42',caseNo:'1000'}),'X-042-1000');
  assert.notEqual(caseKey(demoCases[0]),caseKey(demoCases[2]));
  assert.equal(buildUnifiedCase(sources,demoCases[1]).applicant,'Example B');
});
test('uses internal mapping before TM number; two partial payments and void excluded',()=>{
  const x=buildUnifiedCase(sources,demoCases[0]);
  assert.equal(x.officialNumber,null);
  assert.equal(x.payments[0].received,700000);
  assert.equal(x.payments[0].balance,800000);
  assert.equal(x.payments[0].receiptIds.length,2);
});
test('missing, duplicate or cross-case mappings fail closed',()=>{
  assert.throws(()=>buildUnifiedCase({...sources,links:[]},demoCases[0]),/mapping/);
  assert.throws(()=>buildUnifiedCase({...sources,links:[...sources.links,sources.links[0]]},demoCases[0]),/ambiguous/);
  const broken=structuredClone(sources);
  broken.links[0].ledgerCaseId=broken.links[1].ledgerCaseId;
  assert.throws(()=>buildUnifiedCase(broken,demoCases[0]),/identity/);
});
test('cross-case or repeated receipts do not become attributed payments',()=>{
  const bad=structuredClone(sources);
  bad.receipts[0].caseId='ledger-case-demo-1';
  bad.receipts.push({...bad.receipts[1]});
  const x=buildUnifiedCase(bad,demoCases[0]);
  assert.equal(x.payments[0].received,0);
  assert.match(x.issues.join(' '),/allocations/);
});
test('receipt, draft artifact and regeneration lookup do not advance legal stage',()=>{
  const x=buildUnifiedCase(sources,demoCases[0]);
  assert.equal(x.stage,1);
  assert.equal(x.nextDocument?.state,'prepared');
  assert.deepEqual(buildUnifiedCase(sources,demoCases[0]),x);
});
test('conflicting TM or class must not join silently',()=>{
  const bad=structuredClone(sources);
  bad.cms[0].trademarkNo='123456';
  bad.workflow[0].trademarkNo='123457';
  assert.throws(()=>buildUnifiedCase(bad,demoCases[0]),/Official number/);
  bad.workflow[0].trademarkNo='123456';bad.workflow[0].classNo='42';
  assert.throws(()=>buildUnifiedCase(bad,demoCases[0]),/Class mismatch/);
});
