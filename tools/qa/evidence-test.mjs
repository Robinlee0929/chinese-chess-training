import test from'node:test';import assert from'node:assert/strict';import fs from'node:fs';import path from'node:path';import{spawnSync}from'node:child_process';import{fixture,reseal,clean}from'./control-fixture.mjs';import{sealRunEvidence}from'./evidence.mjs';
// Child process invokes the same assessRelease used by gate-cli; supplied identities/Owner=true are isolated UNIT CONTROL facts, never a real approval.
function gate(f){const module=new URL('./evidence.mjs',import.meta.url).href;const code=`import{assessRelease}from ${JSON.stringify(module)};const r=assessRelease(${JSON.stringify(f.out)},${JSON.stringify({currentSource:f.source,expectedCommit:f.source.commit,expectedRunId:f.runId,ownerApproval:true})});console.log(JSON.stringify(r));process.exitCode=r.exitCode;`;const p=spawnSync(process.execPath,['--input-type=module','-e',code],{encoding:'utf8'});return{code:p.status,result:JSON.parse(p.stdout)};}
const cases=[
 ['E01 missing required evidence before seal',f=>fs.unlinkSync(path.join(f.out,'root-core.log'))],
 ['E02 empty required log',f=>fs.writeFileSync(path.join(f.out,'root-core.log'),'')],
 ['E03 malformed required JSON',f=>fs.writeFileSync(path.join(f.out,'root-core-run.json'),'{')],
 ['E04 commit mismatch',f=>{const r=JSON.parse(fs.readFileSync(path.join(f.out,'report.json')));r.source.commit='b'.repeat(40);fs.writeFileSync(path.join(f.out,'report.json'),JSON.stringify(r));}],
 ['E05 required suite not executed',f=>{const r=JSON.parse(fs.readFileSync(path.join(f.out,'report.json')));r.results.pop();fs.writeFileSync(path.join(f.out,'report.json'),JSON.stringify(r));}],
 ['E08 stale run ID',f=>{f.runId='00000000-0000-0000-0000-000000000000';}],
 ['E09 expired evidence',f=>{const r=JSON.parse(fs.readFileSync(path.join(f.out,'report.json')));r.finished=new Date(Date.now()-25*60*60*1000).toISOString();fs.writeFileSync(path.join(f.out,'report.json'),JSON.stringify(r));}],
 ['E10 raw browser evidence mismatch',f=>fs.writeFileSync(path.join(f.out,'runtime-contract/result.json'),'{}')],
 ['E11 source snapshot missing hidden file',f=>fs.unlinkSync(path.join(f.out,'site-source/.gitignore'))],
 ['E12 extra unrecorded evidence',f=>fs.writeFileSync(path.join(f.out,'unexpected.txt'),'unexpected')]
];
for(const[name,change]of cases)test(name,()=>{const f=fixture();try{change(f);reseal(f);const r=gate(f);assert.equal(r.code,1);assert.equal(r.result.status,'HOLD');assert.equal(r.result.evidence.valid,false);}finally{clean(f);}});
for(const name of ['E06 complete evidence normal control exits zero','E07 optional external AI reports absent exits zero'])test(name,()=>{const f=fixture();try{assert.equal(fs.existsSync(path.join(f.out,'gemini-report.json')),false);const r=gate(f);assert.equal(r.code,0);assert.equal(r.result.status,'PASS');assert.equal(r.result.evidence.valid,true);}finally{clean(f);}});
test('E13 required evidence checked before sealing, then manifest reverified',()=>{const f=fixture();try{fs.unlinkSync(path.join(f.out,'evidence-manifest.json'));sealRunEvidence(f.out,{expectedSource:f.source,expectedRunId:f.runId});fs.unlinkSync(path.join(f.out,'evidence-manifest.json'));fs.unlinkSync(path.join(f.out,'root-core.log'));assert.throws(()=>sealRunEvidence(f.out,{expectedSource:f.source,expectedRunId:f.runId}));assert.equal(fs.existsSync(path.join(f.out,'evidence-manifest.json')),false);}finally{clean(f);}});

test('E14 relocated evidence preserves executed command identity',()=>{const f=fixture(),moved={...f,out:f.out+'-relocated'};try{fs.cpSync(f.out,moved.out,{recursive:true});const r=gate(moved);assert.equal(r.code,0);assert.equal(r.result.evidence.valid,true);}finally{clean(f);clean(moved);}});
