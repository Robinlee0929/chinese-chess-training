import test from'node:test';import assert from'node:assert/strict';import fs from'node:fs';import path from'node:path';import{fixture,clean,reseal}from'./control-fixture.mjs';import{prepareArtifact,scanArtifactFile}from'./artifact.mjs';
const artifact=f=>prepareArtifact(f.out,f.out+'-artifact',{expectedSource:f.source,expectedRunId:f.runId});
test('A01 required hidden evidence survives archive round trip',()=>{const f=fixture();try{const r=artifact(f);assert.equal(r.localRoundTrip,'PASS');assert.deepEqual(r.hiddenIncluded,['site-source/.github/workflows/qa-validation.yml','site-source/.gitignore','site-source/coach-api/.dev.vars.example']);assert.equal(r.hostedUploadDownload,'NOT_RUN');}finally{clean(f);}});
for(const[name,change]of[
 ['A02 missing required hidden evidence rejected',f=>fs.unlinkSync(path.join(f.out,'site-source/.gitignore'))],
 ['A03 sensitive hidden file injection rejected',f=>fs.writeFileSync(path.join(f.out,'site-source/.env'),'SYNTHETIC_SECRET=not-a-real-secret')],
 ['A04 manifest differs from actual content rejected',f=>fs.writeFileSync(path.join(f.out,'root-core.log'),'tampered')]
])test(name,()=>{const f=fixture();try{change(f);assert.throws(()=>artifact(f));assert.equal(fs.existsSync(f.out+'-artifact'),false);}finally{clean(f);}});
test('A05 content scan rejects token in approved hidden path',()=>{assert.throws(()=>scanArtifactFile('site-source/coach-api/.dev.vars.example',Buffer.from('sk-'+'A'.repeat(40))));assert.throws(()=>scanArtifactFile('site-source/coach-api/.dev.vars.example',Buffer.from('AIza'+'A'.repeat(35))));assert.throws(()=>scanArtifactFile('site-source/.env',Buffer.from('synthetic')));});
