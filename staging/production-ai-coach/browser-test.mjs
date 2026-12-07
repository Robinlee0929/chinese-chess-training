// Full Chrome + original Three.js. External loopback allowlist server required.
// node staging/original-3d-coach/browser-test.mjs URL OUTPUT_DIRECTORY
import assert from 'node:assert/strict';import fs from 'node:fs';import {pathToFileURL}from'node:url';import {createHash}from'node:crypto';
import {positions}from'./test-positions.mjs';
const {chromium}=await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE||'C:/Dev/marimba-practice-journal/node_modules/playwright/index.mjs'));
const url=process.argv[2],out=process.argv[3];fs.mkdirSync(out,{recursive:false});const browser=await chromium.launch({channel:'chrome',headless:true});const results=[],negative=[],errors=[];
const record=(name,evidence={})=>results.push({name,pass:true,...evidence});
const idle=async p=>{await p.waitForFunction(()=>window.__chess&&!__chess.busy&&!__chess.aiThinking&&__chess.pieces.every(x=>Math.abs(x.position.y-.18)<.001));await p.waitForTimeout(80);};
const state=p=>p.evaluate(()=>JSON.stringify({board:__chess.board,history:__chess.history,turn:__chess.turn,session:__chess.normalGameRecordSession}));
const point=(p,q,y=.36)=>p.evaluate(({q,y})=>{const x=__chess,r=x.renderer.domElement.getBoundingClientRect(),v=x.camera.position.clone().set(q.c-4,y,4.5-q.r).project(x.camera);return{x:r.x+(v.x+1)*r.width/2,y:r.y+(1-v.y)*r.height/2};},{q,y});
const move=async(p,m,touch)=>{for(const [q,y]of[[m.from,.36],[m.to,0]]){const v=await point(p,q,y);await (touch?p.touchscreen.tap(v.x,v.y):p.mouse.click(v.x,v.y));}await idle(p);};
async function page(viewport={width:1440,height:1000},mutate=null){const ctx=await browser.newContext({viewport,hasTouch:true});if(mutate)await mutate(ctx);const p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));await p.goto(url);await p.waitForFunction(()=>window.__chess?.aiCoach);await idle(p);return{ctx,p};}
const captureBoard=()=>{const b=Array.from({length:10},()=>Array(9).fill(null));for(const[r,c,type,side]of[[0,4,'K','red'],[9,4,'K','black'],[4,4,'P','red'],[3,0,'R','red'],[3,2,'R','black']])b[r][c]={type,side};return b;};
async function visibleTarget(p){
 await p.waitForTimeout(300);
 const before=await p.screenshot();
 await p.evaluate(()=>{__chess.scene.getObjectByName('coach-reference-only').children.find(x=>x.userData.coachMarker.kind==='to').visible=false;__chess.renderer.render(__chess.scene,__chess.camera);});
 const after=await p.screenshot();
 await p.evaluate(()=>{__chess.scene.getObjectByName('coach-reference-only').children.find(x=>x.userData.coachMarker.kind==='to').visible=true;});
 const changed=await p.evaluate(async images=>{const buffers=[];for(const text of images){const bytes=Uint8Array.from(atob(text),x=>x.charCodeAt(0));const image=await createImageBitmap(new Blob([bytes],{type:'image/png'}));const canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height;const c=canvas.getContext('2d');c.drawImage(image,0,0);buffers.push(c.getImageData(0,0,canvas.width,canvas.height).data);image.close();}let count=0;for(let i=0;i<buffers[0].length;i+=4)if(Math.max(...[0,1,2].map(n=>Math.abs(buffers[0][i+n]-buffers[1][i+n])))>30)count++;return count;},[before.toString('base64'),after.toString('base64')]);
 assert(changed>8,'CAPTURE_TARGET_VISIBLE_PIXELS '+changed);return changed;
}
async function ask(p){await p.locator('#btnCoach').click();await p.waitForFunction(()=>__chess.aiCoach.status==='ready');return p.evaluate(()=>__chess.aiCoach);}
// A completed, validated candidate can synchronously clear ready when the mutant calls doMove.
// Wait for execution evidence, not elapsed time or the transient coach status. Preconditions
// run outside the mutation-detection catch: failure/timeout/missing execution must fail the suite.
async function prepareAutomaticMoveProbe(p){
 const before=await state(p);
 await p.evaluate(()=>{const w=window.__automaticMoveWitness={entered:0,completed:0};document.querySelector('#btnCoach').addEventListener('click',()=>{w.requestMs=performance.now();},{capture:true,once:true});});
 await p.locator('#btnCoach').click();
 await p.waitForFunction(()=>window.__automaticMoveWitness?.completed||__chess.aiCoach.status==='error',null,{timeout:10000});
 const execution=await p.evaluate(()=>window.__automaticMoveWitness);
 if(execution.entered!==1||execution.completed!==1||execution.candidate?.facts?.legal!==true||execution.candidate?.evidence?.kind!=='ENGINE_SEARCH_EVIDENCE')throw Error('AUTOMATIC_MOVE_EXECUTION_NOT_CONFIRMED');
 assert.equal(execution.before,before,'MUTANT_PRE_MOVE_SOURCE');
 assert(execution.requestMs<=execution.beforeMs&&execution.beforeMs<=execution.afterMs,'MUTANT_EVENT_ORDER');
 const from=JSON.parse(execution.before),to=JSON.parse(execution.after);
 assert.equal(to.history.length,from.history.length+1,'MUTANT_MOVE_RECORDED');
 assert.notDeepEqual(to.board,from.board,'MUTANT_BOARD_CHANGED');
 return{before,execution};
}
try{
 const c=await browser.newContext(),p=await c.newPage(),requested=[];p.on('request',r=>requested.push(r.url()));await p.goto(process.argv[4]);await idle(p);assert.equal(await p.locator('#aiCoachPanel').count(),0);assert(!requested.some(x=>/ai-coach-(?!config)/.test(x)));record('default OFF: no UI, import, Worker or hidden suggestion');await c.close();
 for(const[width,height]of[[320,568],[375,812],[390,844],[844,390],[1440,1000]]){
  const{ctx,p}=await page({width,height});assert.match(await p.title(),/象棋/);assert.equal(await p.locator('canvas').count()>0,true);const before=await state(p);assert.equal(await p.locator('#coachMessage').innerText(),'卡住時可以問電腦；棋子仍由你自己移動。');assert.equal((await p.evaluate(()=>__chess.aiCoach)).candidate,null);
  await p.locator('#btnCoach').focus();await p.keyboard.press('Enter');await p.waitForFunction(()=>__chess.aiCoach.status!=='idle');assert.equal(await p.evaluate(()=>document.activeElement.id),'btnCoach','SEARCH_FOCUS');await p.waitForFunction(()=>__chess.aiCoach.status==='ready');assert.equal(await p.evaluate(()=>document.activeElement.id),'btnCoach','RESULT_FOCUS');const v=await p.evaluate(()=>__chess.aiCoach);assert.equal(await state(p),before,'NO_AUTO_MOVE');assert.equal(v.markers.length,2);assert(v.markers.every(m=>m.position.x===m.c-4&&m.position.z===4.5-m.r&&m.nonPicking));
  await p.screenshot({path:out+`/${width}x${height}-reference.png`});record(`${width}x${height}: loaded, no leak, native Enter/focus, no autoplay, original 3D coordinates`,{candidate:v.candidate});
  await p.keyboard.press('Escape');assert.equal((await p.evaluate(()=>__chess.aiCoach)).markers.length,0);assert.equal(await p.evaluate(()=>document.activeElement.id),'btnCoach');assert.equal(await p.locator('#coachMessage').innerText(),'卡住時可以問電腦；棋子仍由你自己移動。');record(`${width}x${height}: Esc clears DOM/markers and restores focus`);
  const found=await ask(p);const beforeStorage=await p.evaluate(async()=>({local:{...localStorage},databases:await indexedDB.databases()}));assert.equal(await state(p),before);
  await move(p,found.candidate.move,width<900);assert.equal(await p.evaluate(()=>__chess.history.length),2,'ONE_PLAYER_ONE_OPPONENT_MOVE');assert.equal((await p.evaluate(()=>__chess.aiCoach)).candidate,null);assert.equal(await p.evaluate(()=>__chess.turn===__chess.humanSide),true);record(`${width}x${height}: markers do not intercept mouse/touch; human move + isolated opponent response`);
  await p.locator('#btnUndo').click();await idle(p);assert.equal(await p.evaluate(()=>__chess.history.length),0);const afterStorage=await p.evaluate(async()=>({local:{...localStorage},databases:await indexedDB.databases()}));delete beforeStorage.local['xiangqi.viewPrefs.v1'];delete afterStorage.local['xiangqi.viewPrefs.v1'];assert.deepEqual(afterStorage,beforeStorage);record(`${width}x${height}: undo, Session and storage isolation`);
  await ctx.close();
 }
 {
  const{ctx,p}=await page();for(const pos of positions()){
   if(pos.side==='black'){await p.evaluate(()=>__chess.setHumanSide('black'));if(await p.locator('#newGameConfirmDialog').isVisible())await p.locator('#btnNewGameConfirm').click();await idle(p);}
   await p.evaluate(x=>__chess.resetTo(x.board,x.side),pos);await idle(p);const before=await state(p),v=await ask(p);assert.equal(await state(p),before);assert(v.candidate.evidence.depth>=1);record('dynamic '+pos.name,{candidate:v.candidate});await p.locator('#btnCoachClose').click();
  }
  // Ignoring an opening suggestion still permits a different legal move.
  await p.evaluate(()=>__chess.setHumanSide('red'));if(await p.locator('#newGameConfirmDialog').isVisible())await p.locator('#btnNewGameConfirm').click();await idle(p);await p.evaluate(()=>__chess.newGame());await idle(p);const v=await ask(p);const alternative={from:{r:3,c:0},to:{r:4,c:0}};assert.notDeepEqual(v.candidate.move,alternative);await move(p,alternative,false);assert.equal(await p.evaluate(()=>__chess.history.length),2);record('ignore candidate and play legal alternative');
  await p.evaluate(()=>__chess.enterGameRecordLibrary());await p.waitForFunction(()=>document.querySelector('#aiCoachPanel').hidden);assert.equal((await p.evaluate(()=>__chess.aiCoach)).candidate,null);record('leave normal game clears reference and hides preview');await ctx.close();
 }
 {
  const {ctx,p}=await page();await p.evaluate(b=>__chess.resetTo(b,'red'),captureBoard());await idle(p);const v=await ask(p);assert(v.candidate.facts.capture);const changedPixels=await visibleTarget(p);await p.screenshot({path:out+'/capture-target-visible.png'});await move(p,v.candidate.move,false);assert.equal(await p.evaluate(()=>__chess.history.length),2);record('capture target visibly surrounds occupied piece and remains clickable',{changedPixels});await ctx.close();
 }
 // Real Worker module loads; controlled replies exercise transport failure paths.
 for(const fault of ['empty','illegal','wrong-ticket','malformed','throw','timeout']){
  const{ctx,p}=await page(undefined,async ctx=>{
   await ctx.route('**/ai-coach-worker.js?*',async r=>{let body;
    if(fault==='throw')body="self.onmessage=()=>{throw Error('injected worker crash');};";
    else if(fault==='timeout')body='self.onmessage=()=>{};';
    else body=`self.onmessage=({data})=>{const q=JSON.parse(data);self.postMessage(${fault==='malformed'?"'bad JSON'":`JSON.stringify({kind:q.kind,ticket:${fault==='wrong-ticket'?"'wrong'":'q.ticket'},sourceKey:q.sourceKey,result:${fault==='illegal'?'{from:{r:0,c:0},to:{r:9,c:8},depth:3}':'null'},error:null,timeMs:1})`});};`;
    await r.fulfill({status:200,contentType:'text/javascript',body});
   });
  });const before=await state(p);await p.locator('#btnCoach').click();await p.waitForFunction(()=>__chess.aiCoach.status==='error',null,{timeout:10000});assert.equal(await state(p),before);assert.equal((await p.evaluate(()=>__chess.aiCoach)).candidate,null);assert.equal((await p.evaluate(()=>__chess.aiCoach)).markers.length,0);record('Worker fault rejects '+fault);await ctx.close();
 }
 // Mutants must load/initialize before a behavioral assertion kills them.
 const mutants=[
  {name:'capture-marker-occluded',file:'ai-coach-ui.js',from:"kind==='from'?.54:.56,kind==='from'?.66:.70",to:"kind==='from'?.54:.18,kind==='from'?.66:.33",probe:async p=>{await p.evaluate(b=>__chess.resetTo(b,'red'),captureBoard());await idle(p);const v=await ask(p);assert(v.candidate.facts.capture);await visibleTarget(p);}},
  {name:'focus-to-body',file:'ai-coach-ui.js',from:'button.disabled=!v.available;',to:"button.disabled=!v.available||v.status==='loading';",probe:async p=>{await p.locator('#btnCoach').focus();await p.keyboard.press('Enter');await p.waitForFunction(()=>__chess.aiCoach.status!=='idle');assert.equal(await p.evaluate(()=>document.activeElement.id),'btnCoach','SEARCH_FOCUS');}},
  {name:'automatic-request',file:'ai-coach-ui.js',from:'coach.sync();',to:'coach.sync();coach.request();',probe:async p=>{await p.waitForTimeout(500);assert.equal((await p.evaluate(()=>__chess.aiCoach)).candidate,null,'NO_UNREQUESTED_ANSWER');}},
  {name:'automatic-move',file:'ai-coach-ui.js',from:'if(v.candidate){const c=v.candidate,f=c.facts;',to:"if(v.candidate){const c=v.candidate,f=c.facts;const w=window.__automaticMoveWitness;w.entered++;w.candidate=c;w.beforeMs=performance.now();w.before=JSON.stringify({board:__chess.board,history:__chess.history,turn:__chess.turn,session:__chess.normalGameRecordSession});window.__chess.doMove(c.move.from,c.move.to);w.after=JSON.stringify({board:__chess.board,history:__chess.history,turn:__chess.turn,session:__chess.normalGameRecordSession});w.afterMs=performance.now();w.completed++;",prepare:prepareAutomaticMoveProbe,expectedAssertion:'NO_AUTO_MOVE',probe:async(p,prepared)=>{assert.equal(await state(p),prepared.before,'NO_AUTO_MOVE');}},
  {name:'wrong-3d-coordinate',file:'ai-coach-ui.js',from:'mesh.position.set(v.x,.04,v.z);',to:'mesh.position.set(v.x+1,.04,v.z);',probe:async p=>{const v=await ask(p);assert(v.markers.every(m=>m.position.x===m.c-4),'MARKER_COORDINATES');}},
  {name:'stale-marker-after-close',file:'ai-coach-ui.js',from:'if(!move)return;',to:'if(!move)return;',replace:body=>body.replace('for(const mesh of [...group.children])','for(const mesh of (move?[...group.children]:[]))'),probe:async p=>{await ask(p);await p.locator('#btnCoachClose').click();assert.equal((await p.evaluate(()=>__chess.aiCoach)).markers.length,0,'CLEAR_MARKERS');}},
  {name:'persist-coach-answer',file:'ai-coach-ui.js',from:'if(v.candidate){const c=v.candidate,f=c.facts;',to:"if(v.candidate){const c=v.candidate,f=c.facts;localStorage.setItem('coach-mutant','answer');",probe:async p=>{const before=await p.evaluate(()=>({...localStorage}));await ask(p);assert.equal(await p.evaluate(()=>localStorage.getItem('coach-mutant')),null,'NO_COACH_STORAGE_INJECTED_KEY');}},
 ];
 for(const m of mutants){let imported=false,initialized=false,detected=false,reason='';const{ctx,p}=await page(undefined,async ctx=>{await ctx.route('**/'+m.file+'?*',async route=>{const response=await route.fetch();let body=await response.text();assert(body.includes(m.from));body=m.replace?m.replace(body):body.replace(m.from,m.to);await route.fulfill({response,body});imported=true;});});initialized=await p.locator('#btnCoach').count()===1;
  const prepared=m.prepare?await m.prepare(p):null;
  try{await m.probe(p,prepared);}catch(e){if(e.code!=='ERR_ASSERTION'||(m.expectedAssertion&&!e.message.startsWith(m.expectedAssertion)))throw e;detected=true;reason=e.message;}
  negative.push({name:m.name,importSucceeded:imported,initializationSucceeded:initialized,detected,reason,...(prepared?{execution:prepared.execution}:{})});assert(detected,m.name+' survived');await ctx.close();
 }
 fs.writeFileSync(out+'/results.json',JSON.stringify({status:'PASS',browser:browser.version(),positive:results,negative,errors,sourceHashes:Object.fromEntries(['main.js','ai-coach-contract.js','ai-coach-controller.js','ai-coach-ui.js','ai-coach-worker.js','ai-coach-framing.js'].map(f=>[f,createHash('sha256').update(fs.readFileSync(f)).digest('hex')]))},null,2));console.log(JSON.stringify({positive:results.length,negative:negative.length,errors}));
}catch(e){fs.writeFileSync(out+'/failure.json',JSON.stringify({error:e.stack,results,negative,errors},null,2));throw e;}finally{await browser.close();}
