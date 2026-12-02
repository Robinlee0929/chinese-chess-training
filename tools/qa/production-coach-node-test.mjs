// Retain all original PR #31 contracts and execute its actual behavioral mutations.
import '../../staging/production-ai-coach/coach-test.mjs';
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';
import {runProcess} from './process-runner.mjs';import {root,hash} from './common.mjs';
test('PR31 all thirteen original coach mutations execute and detect behavioral failures',async()=>{
 const parent=fs.mkdtempSync(path.join(os.tmpdir(),'qa-pr31-node-')),out=path.join(parent,'mutants');let raw='';
 try{const run=await runProcess(process.execPath,['staging/production-ai-coach/negative-test.mjs',out],{cwd:root,timeoutMs:120000,onData:b=>{raw+=b;}});console.log(raw);assert.equal(run.exitCode,0);assert(run.completed);const report=JSON.parse(fs.readFileSync(path.join(out,'results.json')));assert.equal(report.status,'PASS');assert.equal(report.negative.length,13);assert(report.negative.every(x=>x.detected&&x.importSucceeded&&x.initializationSucceeded));for(const[n,h]of Object.entries(report.sourceHashes))assert.equal(hash(fs.readFileSync(path.join(root,n))),h);console.log('PR31_NODE_MUTATION_EVIDENCE '+JSON.stringify(report));
 }finally{assert.equal(path.dirname(path.resolve(parent)),path.resolve(os.tmpdir()));assert(path.basename(parent).startsWith('qa-pr31-node-'));fs.rmSync(parent,{recursive:true});}
});
