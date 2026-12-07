import test from'node:test';import assert from'node:assert/strict';import{evaluateGate}from'./gate.mjs';import{requiredIds}from'./suites.mjs';
const sha='a'.repeat(40);function baseline(){return{report:{risk:'HIGH',source:{commit:sha,dirty:false},results:requiredIds.map(id=>({id,status:'PASS',exitCode:0,completed:true,positiveCount:1,stats:{tests:1,pass:1,assertionsPassed:1,fail:0,skipped:0,cancelled:0}})),findings:[]},verified:{expectedCommit:sha,sourceVerified:true,sourceUnchanged:true,evidenceVerified:true,negativeEvidence:true,securityEvidence:true,independentEvidence:true,ownerApproval:true}};}
function gate(change){const b=baseline();change?.(b);return evaluateGate(b.report,b.verified);}
test('control: complete independently verified facts and Owner approval pass',()=>assert.equal(gate().status,'PASS'));
const scenarios=[
 ['empty-browser-results',b=>b.report.results.find(r=>r.id==='runtime-contract').positiveCount=0,'REQUIRED_BROWSER_TESTS_PASS'],
 ['empty-node-results',b=>b.report.results.find(r=>r.id==='root-core').stats={tests:0,pass:0},'REQUIRED_TESTS_PASS'],
 ['empty-custom-results',b=>b.report.results.find(r=>r.id==='rules').stats.assertionsPassed=0,'REQUIRED_TESTS_PASS'],
 ['unknown-risk',b=>b.report.risk='UNKNOWN','INDEPENDENT_VALIDATION_PASS'],
 ['invalid-sha',b=>{b.report.source.commit='x';b.verified.expectedCommit='x';},'SOURCE_COMMIT_VERIFIED'],
 ['required-test-failure',b=>b.report.results[0].status='FAIL','REQUIRED_TESTS_PASS'],
 ['required-browser-not-run',b=>b.report.results.find(x=>x.id==='pages-smoke').status='NOT_RUN','REQUIRED_BROWSER_TESTS_PASS'],
 ['missing-evidence',b=>b.verified.evidenceVerified=false,'EVIDENCE_INTEGRITY_PASS'],
 ['commit-mismatch',b=>b.verified.expectedCommit='b'.repeat(40),'SOURCE_COMMIT_VERIFIED'],
 ['blocked-not-pass',b=>b.report.results[0].status='BLOCKED','REQUIRED_TESTS_PASS'],
 ['zero-exit-with-skipped-tests',b=>b.report.results[0].stats.skipped=1,'REQUIRED_TESTS_PASS'],
 ['missing-result',b=>b.report.results.pop(),'REQUIRED_TESTS_PASS'],
 ['duplicate-result',b=>b.report.results.push({...b.report.results[0]}),'REQUIRED_TESTS_PASS'],
 ['gemini-pass-cannot-override-fail',b=>{b.report.gemini={status:'PASS'};b.report.results[0].exitCode=1;},'REQUIRED_TESTS_PASS'],
 ['external-required-defect-survives-optional-provider',b=>b.report.findings.push({id:'external-001',required:true,resolved:false,provider:'Gemini'}),'REGRESSION_PASS'],
 ['dirty-source',b=>b.report.source.dirty=true,'SOURCE_COMMIT_VERIFIED'],
 ['no-owner-approval',b=>b.verified.ownerApproval=false,'OWNER_APPROVAL'],
 ['high-risk-missing-independent-evidence',b=>b.verified.independentEvidence=false,'INDEPENDENT_VALIDATION_PASS'],
 ['negative-control-evidence-missing',b=>b.verified.negativeEvidence=false,'REQUIRED_NEGATIVE_CONTROLS_PASS'],
 ['security-evidence-missing',b=>b.verified.securityEvidence=false,'SECURITY_GATE_PASS'],
];
for(const[name,change,condition]of scenarios)test(name,()=>{const r=gate(change);assert.equal(r.status,'HOLD');assert(r.failed.includes(condition));});
for(const provider of ['Gemini','ChatGPT','Codex'])test(provider+' report absent is not a required gate',()=>assert.equal(gate(b=>{b.report[provider]={available:false,status:'NOT_RUN'};}).status,'PASS'));

import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {spawnSync} from 'node:child_process';import {fileURLToPath} from 'node:url';import {sealEvidence,verifyEvidence} from './common.mjs';
test('real evidence: modified, missing and additional files invalidate hashes',()=>{const dir=fs.mkdtempSync(path.join(os.tmpdir(),'owner-qa-integrity-'));try{fs.writeFileSync(path.join(dir,'result.txt'),'expected');sealEvidence(dir);assert.equal(verifyEvidence(dir),true);fs.writeFileSync(path.join(dir,'result.txt'),'changed');assert.equal(verifyEvidence(dir),false);fs.writeFileSync(path.join(dir,'result.txt'),'expected');fs.writeFileSync(path.join(dir,'unexpected.txt'),'extra');assert.equal(verifyEvidence(dir),false);fs.unlinkSync(path.join(dir,'unexpected.txt'));fs.unlinkSync(path.join(dir,'result.txt'));assert.equal(verifyEvidence(dir),false);}finally{fs.rmSync(dir,{recursive:true});}});
test('actual child process failure cannot become PASS',()=>{const child=spawnSync(process.execPath,['-e','process.exit(9)']);assert.equal(child.status,9);const r=gate(b=>b.report.results[0].exitCode=child.status);assert.equal(r.status,'HOLD');});
test('AI-service TCP attempt is actively denied without credentials',()=>{const guard=new URL('./no-ai-network.mjs',import.meta.url).href;const code=`const net=require('node:net');try{net.connect({host:'generativelanguage.googleapis.com',port:443});process.exit(3);}catch(e){if(e.message!=='QA_EXTERNAL_NODE_NETWORK_DENIED')throw e;console.log(e.message);}`;const r=spawnSync(process.execPath,['--import',guard,'-e',code],{encoding:'utf8'});assert.equal(r.status,0,r.stderr);assert.match(r.stdout,/QA_EXTERNAL_NODE_NETWORK_DENIED/);});
test('guard permits real loopback server/client transport',async()=>{const net=await import('node:net'),server=net.createServer(s=>s.end('local'));await new Promise(r=>server.listen(0,'127.0.0.1',r));try{const result=await new Promise((resolve,reject)=>{let value='';const s=net.connect(server.address().port,'127.0.0.1');s.on('data',b=>value+=b);s.on('end',()=>resolve(value));s.on('error',reject);});assert.equal(result,'local');}finally{await new Promise(r=>server.close(r));}});
