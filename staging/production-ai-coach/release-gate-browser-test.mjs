// Run only against isolated loopback OFF/ON artifact servers. No production requests.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { initialBoard, hashBoard } from '../../game.js';
import { makeRequest } from '../../ai-coach-contract.js';
const { chromium } = await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE || 'C:/Dev/marimba-practice-journal/node_modules/playwright/index.mjs'));
const [off,on,out] = process.argv.slice(2);
for (const url of [off,on]) assert.equal(new URL(url).hostname,'127.0.0.1');
fs.mkdirSync(out,{recursive:false});
const browser=await chromium.launch({channel:'chrome',headless:true}),positive=[],negative=[];
const version=fs.readFileSync('index.html','utf8').match(/main\.js\?v=([a-f0-9]+)/)[1];
const idle=p=>p.waitForFunction(()=>window.__chess&&!__chess.busy&&!__chess.aiThinking&&__chess.pieces.every(m=>Math.abs(m.position.y-.18)<.001));
const state=p=>p.evaluate(()=>JSON.stringify({board:__chess.board,history:__chess.history,turn:__chess.turn,session:__chess.normalGameRecordSession}));
async function setup(url=off,prepare){const c=await browser.newContext({viewport:{width:1440,height:800}});if(prepare)await prepare(c);const p=await c.newPage(),requests=[],workers=[],errors=[];p.on('request',r=>requests.push(r.url()));p.on('worker',w=>workers.push(w.url()));p.on('pageerror',e=>errors.push(e.message));await p.goto(url);await idle(p);return{c,p,requests,workers,errors};}
async function play(p){for(const [r,c,y] of [[3,0,.36],[4,0,0]]){const q=await p.evaluate(({r,c,y})=>{const x=__chess,b=x.renderer.domElement.getBoundingClientRect(),v=x.camera.position.clone().set(c-4,y,4.5-r).project(x.camera);return{x:b.x+(v.x+1)*b.width/2,y:b.y+(1-v.y)*b.height/2};},{r,c,y});await p.mouse.click(q.x,q.y);}await idle(p);assert.equal(await p.evaluate(()=>__chess.history.length),2,'NORMAL_PLAYER_AND_OPPONENT_MOVE');}
function noCoach(s){assert.equal(s.workers.filter(u=>u.includes('ai-coach-worker')).length,0,'OFF_WORKER_COUNT');assert(!s.requests.some(u=>/ai-coach-(ui|controller|contract|framing|worker)\.js/.test(u)),'OFF_OPTIONAL_MODULE_REQUEST');}
async function offCheck(s){await s.p.waitForTimeout(300);assert.equal(await s.p.locator('#aiCoachPanel').count(),0,'OFF_NO_COACH_UI');assert.equal(await s.p.evaluate(()=>__chess.history.length),0,'OFF_NO_AUTO_MOVE');noCoach(s);await play(s.p);noCoach(s);}
async function delayedFailure(mutate=false){
 let release;
 const held=new Promise(r=>release=r);
 const s=await setup(off,async c=>{
  await c.route('**/ai-coach-config.js?*',async r=>{await held;await r.fulfill({status:404,body:'missing'});});
  if(mutate)await c.route('**/main.js?*',async r=>{
   const x=await r.fetch(),body=await x.text(),target="}).catch(() => toast('AI 參考走法無法載入；原本對弈仍可使用。'));";
   assert(body.includes(target));
   await r.fulfill({response:x,body:body.replace(target,"}).catch(() => { window.__chess.newGame(); toast('故障注入'); });")});
  });
 });
 try{await play(s.p);const before=await state(s.p);release();await s.p.waitForTimeout(600);assert.equal(await state(s.p),before,'CONFIG_FAILURE_MUST_PRESERVE_PLAYED_SESSION');return{initialized:true,errors:s.errors};}
 finally{release();await s.c.close();}
}
const board=initialBoard(),source={available:true,blocked:false,busy:false,aiThinking:false,over:false,recordError:null,mode:'medium',humanSide:'red',turn:'red',revision:1,modeRevision:1,session:{id:'release-gate',createdAt:'2026-12-02T00:00:00.000Z',mode:'medium',humanSide:'red',modeRevision:1,initialPosition:{board:structuredClone(board),sideToMove:'red'}},board,history:[],positionHashes:[hashBoard(board)],repetitionHistory:[{key:hashBoard(board)+'|red',mover:null,check:false}]};
const wire=makeRequest(source,'release-gate:1');
async function directWorker(s){return s.p.evaluate(({version,wire})=>new Promise((yes,no)=>{const w=new Worker('./ai-coach-worker.js?v='+version,{type:'module'}),timer=setTimeout(()=>{w.terminate();no(Error('WORKER_RESPONSE_TIMEOUT'));},8000);w.onmessage=e=>{clearTimeout(timer);w.terminate();yes(e.data);};w.onerror=e=>{clearTimeout(timer);w.terminate();no(Error(e.message));};w.postMessage(wire);}),{version,wire});}
try{
 for(const suffix of ['', '?aiCoach=preview','?aiCoach=on&enabled=true']){const s=await setup(off+suffix);try{await offCheck(s);assert.equal(s.errors.length,0);positive.push({name:'OFF normal moves and no activation '+suffix});}finally{await s.c.close();}}
 {const s=await setup(off,async c=>c.addInitScript(()=>{localStorage.setItem('aiCoach','true');sessionStorage.setItem('aiCoach','preview');window.AI_COACH_ENABLED=true;}));try{await offCheck(s);positive.push({name:'storage and window globals cannot enable OFF'});}finally{await s.c.close();}}
 for(const fault of ['404','malformed','missing-export','string-true']){const s=await setup(off,async c=>c.route('**/ai-coach-config.js?*',r=>r.fulfill({status:fault==='404'?404:200,contentType:'text/javascript',body:({'404':'missing',malformed:'export const =', 'missing-export':'export const OTHER=true;', 'string-true':"export const AI_COACH_ENABLED='true';"})[fault]})));try{await offCheck(s);positive.push({name:'fail-closed config '+fault,errors:s.errors});await s.p.screenshot({path:out+'/config-'+fault+'.png'});}finally{await s.c.close();}}
 positive.push({name:'late config failure preserves already played Session',...await delayedFailure()});
 {const s=await setup();try{assert.equal(await directWorker(s),'AI_COACH_DISABLED','DIRECT_WORKER_DISABLED');positive.push({name:'OFF Worker rejects even valid synthetic request'});}finally{await s.c.close();}}
 {const s=await setup(on);try{await s.p.waitForFunction(()=>__chess.aiCoach?.status==='idle');const before=await state(s.p);assert.equal(s.workers.filter(u=>u.includes('ai-coach-worker')).length,0);await s.p.locator('#btnCoach').click();await s.p.waitForFunction(()=>__chess.aiCoach.status==='ready');assert.equal(await state(s.p),before);assert.equal(s.workers.filter(u=>u.includes('ai-coach-worker')).length,1);assert.equal(await s.p.evaluate(()=>__chess.aiCoach.candidate.evidence.bestProven),false);await s.p.keyboard.press('Escape');assert.equal(await s.p.evaluate(()=>__chess.aiCoach.candidate),null);positive.push({name:'ON explicit request real Worker no autoplay cancel'});}finally{await s.c.close();}}
 // All behavioral mutants first load the main board, then violate an actual contract.
 const mutations=[
  {name:'accidental-default-on',file:'ai-coach-config.js',edit:s=>s.replace('AI_COACH_ENABLED = false','AI_COACH_ENABLED = true'),probe:offCheck},
  {name:'public-query-bypass',file:'ai-coach-config.js',edit:s=>s.replace('AI_COACH_ENABLED = false',"AI_COACH_ENABLED = new URL(location.href).searchParams.has('aiCoach')"),probe:offCheck,url:off+'?aiCoach=preview'},
  {name:'eager-coach-worker-off',file:'main.js',edit:s=>s.replace('void loadGameImportUI();',"void loadGameImportUI();new Worker('./ai-coach-worker.js?v="+version+"',{type:'module'});"),probe:offCheck},
  {name:'worker-ignores-off',file:'ai-coach-worker.js',edit:s=>s.replace("if (AI_COACH_ENABLED !== true) { self.postMessage('AI_COACH_DISABLED'); return; }",''),probe:async s=>assert.equal(await directWorker(s),'AI_COACH_DISABLED','DIRECT_WORKER_DISABLED')},
 ];
 for(const m of mutations){let applied=false;const s=await setup(m.url||off,async c=>c.route('**/'+m.file+'?*',async r=>{const x=await r.fetch(),body=await x.text(),changed=m.edit(body);assert.notEqual(changed,body);applied=true;await r.fulfill({response:x,body:changed});}));let detected=false,reason;try{await m.probe(s);}catch(e){if(e.code!=='ERR_ASSERTION')throw e;detected=true;reason=e.message;}finally{await s.c.close();}assert(applied);assert(detected,m.name+' SURVIVED');negative.push({name:m.name,importSucceeded:true,initializationSucceeded:true,detected,reason});}
 {let detected=false,reason;try{await delayedFailure(true);}catch(e){if(e.code!=='ERR_ASSERTION')throw e;detected=true;reason=e.message;}assert(detected);negative.push({name:'config-failure-resets-played-session',importSucceeded:true,initializationSucceeded:true,detected,reason});}
 fs.writeFileSync(out+'/results.json',JSON.stringify({status:'PASS',browser:browser.version(),positive,negative,cache:version,sourceHashes:Object.fromEntries(['main.js','ai-coach-config.js','ai-coach-ui.js','ai-coach-controller.js','ai-coach-worker.js'].map(n=>[n,createHash('sha256').update(fs.readFileSync(n)).digest('hex')]))},null,2));console.log(JSON.stringify({positive:positive.length,negative:negative.length}));
}catch(e){fs.writeFileSync(out+'/failure.json',JSON.stringify({error:e.stack,positive,negative},null,2));throw e;}finally{await browser.close();}
