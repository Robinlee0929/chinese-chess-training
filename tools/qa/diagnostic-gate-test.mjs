import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import{spawnSync}from'node:child_process';import{fixture,reseal,clean}from'./control-fixture.mjs';
const gate=f=>{const code=`import{assessRelease}from ${JSON.stringify(new URL('./evidence.mjs',import.meta.url).href)};const r=assessRelease(${JSON.stringify(f.out)},${JSON.stringify({currentSource:f.source,expectedCommit:f.source.commit,expectedRunId:f.runId,ownerApproval:true})});console.log(JSON.stringify(r));process.exitCode=r.exitCode;`;const p=spawnSync(process.execPath,['--input-type=module','-e',code],{encoding:'utf8'});return{exit:p.status,...JSON.parse(p.stdout)};};
const edits=[
 ['D01 diagnostic PASS report rejected',f=>{f.report.evidenceClass='GRAPHICS_DIAGNOSTIC';f.report.status='PASS';}],
 ['D02 override PASS report rejected',f=>{f.report.graphicsBlocklistOverride='APPLIED_DIAGNOSTIC_ONLY';f.report.status='PASS';}],
 ['D03 renamed diagnostic still rejected by runtime preferences',f=>fs.appendFileSync(path.join(f.out,'browser-network.jsonl'),JSON.stringify({type:'launch',engine:'firefox',policy:{preferences:{'webgl.force-enabled':true}}})+'\n')],
 ['D04 diagnostic runtime marker rejected',f=>fs.appendFileSync(path.join(f.out,'browser-network.jsonl'),JSON.stringify({type:'launch',evidenceClass:'GRAPHICS_DIAGNOSTIC'})+'\n')]
];
for(const[name,edit]of edits)test(name,()=>{const f=fixture();try{edit(f);fs.writeFileSync(path.join(f.out,'report.json'),JSON.stringify(f.report));reseal(f);const r=gate(f);assert.equal(r.exit,1);assert.equal(r.status,'HOLD');assert.equal(r.evidence.valid,false);assert.match(r.evidence.errors.join(';'),/Diagnostic|Graphics blocklist override/);}finally{clean(f);}});
test('D05 unchanged complete formal fixture still passes with synthetic Owner approval',()=>{const f=fixture();try{const r=gate(f);assert.equal(r.exit,0);assert.equal(r.evidence.valid,true);}finally{clean(f);}});
