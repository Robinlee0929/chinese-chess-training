// Real Chrome; isolated synthetic contexts. Faults exist only in server memory.
import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';
import {createServer} from 'node:http';import {fileURLToPath,pathToFileURL} from 'node:url';import {createHash} from 'node:crypto';
import {createCoachSession} from '../thinking-coach-core/core.mjs';
const root=fileURLToPath(new URL('../../',import.meta.url)),out=path.resolve(process.argv[2]);
assert(!out.startsWith(path.resolve(root)+path.sep));fs.mkdirSync(out);
const fixtures=JSON.parse(fs.readFileSync(new URL('../thinking-coach-core/fixtures.json',import.meta.url))).fixtures,f=id=>fixtures.find(x=>x.id===id);
const source=new Map(['app.mjs','model.mjs','index.html','style.css','child-presentation.mjs'].map(n=>[n,fs.readFileSync(new URL(n,import.meta.url),'utf8')]));
const start="if(action==='start'){if(act('observe'))focusCell(roving);}";
const mutations=[
  {name:'rejected-check-drops-dialog-focus',file:'app.mjs',from:"else if(!busy&&target.hidden&&active===$('child-hint-status'))$('child-hint-question').focus({preventScroll:true});",to:'',oracle:'flow-rejected-focus'},
  {name:'check-visible-before-more',file:'app.mjs',from:"$('child-hint-three').hidden=childHintLevel!==2||!view.canCheck||!!view.facts;",to:"$('child-hint-three').hidden=!view.canCheck||!!view.facts;",oracle:'flow-progressive'},
  {name:'check-visible-without-played-node',file:'app.mjs',from:"$('child-hint-three').hidden=childHintLevel!==2||!view.canCheck||!!view.facts;",to:"$('child-hint-three').hidden=childHintLevel!==2||!!view.facts;",oracle:'flow-unplayed'},
  {name:'reopen-keeps-second-reminder',file:'app.mjs',from:"childFactsRequested=false;childHintLevel=1;$('child-help').showModal();",to:"childFactsRequested=false;$('child-help').showModal();",oracle:'flow-reopen'},
  {name:'hidden-check-bypasses-progress',file:'app.mjs',from:"uiMode!=='child'||childHintLevel!==2||!view.canCheck||childFactsRequested",to:"uiMode!=='child'||!view.canCheck||childFactsRequested",oracle:'flow-early'},
  {name:'advanced-counters-in-child-results',file:'app.mjs',from:"for(const text of childFactLines(view.facts,view.side,view.canCheck))target.append(textElement('p',text));",to:"for(const text of childFactLines(view.facts,view.side,view.canCheck))target.append(textElement('p',text));target.append(textElement('p','候選 1：3 種立即合法回應。'));",oracle:'flow-simple'},
  {name:'hint-uses-wrong-side',file:'app.mjs',from:"childHint(view.teaching.stage,childHintLevel,view.side)",to:"childHint(view.teaching.stage,childHintLevel,'red')",oracle:'flow-side'},
  {name:'recapture-fact-inverted',file:'child-presentation.mjs',from:'下一步可以照棋規吃掉剛走的棋子。',to:'下一步不能照棋規吃掉剛走的棋子。',oracle:'flow-fact'},
  {name:'result-focus-not-transferred',file:'app.mjs',from:"target.querySelector('h3').focus({preventScroll:true});",to:"$('child-hint-three').focus({preventScroll:true});",oracle:'flow-result-focus'},
  {name:'more-focus-remains-hidden',file:'app.mjs',from:"childHintLevel=2;renderChild();$('child-hint-question').focus({preventScroll:true});",to:"childHintLevel=2;renderChild();$('child-hint-two').focus({preventScroll:true});",oracle:'flow-more-focus'},
  {name:'answer-in-second-reminder',file:'app.mjs',from:"$('child-hint-question').textContent=childHint(view.teaching.stage,childHintLevel,view.side);",to:"$('child-hint-question').textContent=childHintLevel===2?'AUTO_ANSWER：未探索解答 7列5行':childHint(view.teaching.stage,childHintLevel,view.side);",oracle:'flow-leak'},
  {name:'mode-enabled-before-load',file:'index.html',from:'id="ui-mode" disabled',to:'id="ui-mode"',oracle:'loading-disabled'},
  {name:'mode-unguarded-before-load',file:'app.mjs',from:"if(!model||!view){$('ui-mode').value=uiMode;return;}",to:'',oracle:'loading-guard'},
  {name:'advanced-default',file:'app.mjs',from:"let uiMode = 'child', childFactsRequested = false, childHintLevel = 1;",to:"let uiMode = 'advanced', childFactsRequested = false, childHintLevel = 1;",oracle:'default'},
  {name:'automatic-first-move',file:'app.mjs',from:start,to:"if(action==='start'){if(act('observe')){act('move',{move:"+JSON.stringify(f('A').candidate)+"});focusCell(roving);}}",oracle:'auto'},
  {name:'mandatory-text',file:'app.mjs',from:start,to:"if(action==='start'){if(!$('thought').value)return;if(act('observe'))focusCell(roving);}",oracle:'text'},
  {name:'mode-resets-session',file:'app.mjs',from:"if(act('clearFacts')){uiMode=next;render();$('ui-mode').focus({preventScroll:true});}",to:"if(act('reset')){uiMode=next;render();$('ui-mode').focus({preventScroll:true});}",oracle:'preserve'},
  {name:'mode-allows-old-result',file:'app.mjs',from:"if(act('clearFacts')){uiMode=next;render();$('ui-mode').focus({preventScroll:true});}",to:"if(true){uiMode=next;render();$('ui-mode').focus({preventScroll:true});}",oracle:'pending-mode'},
  {name:'visited-route-pruned',file:'app.mjs',from:"['child-visited',view.visited,'node']",to:"['child-visited',view.visited.filter(n=>n.selected),'node']",oracle:'routes'},
  {name:'answer-in-child-question',file:'app.mjs',from:"$('child-question').textContent=p.question;",to:"$('child-question').textContent='AUTO_ANSWER：未探索解答 7列5行';",oracle:'leak'},
  {name:'hint-checks-without-request',file:'app.mjs',from:"$('child-help').showModal();renderChild();$('child-hint-question').focus({preventScroll:true});",to:"$('child-help').showModal();renderChild();$('child-hint-question').focus({preventScroll:true});$('check').click();",oracle:'hint-consent'},
  {name:'illegal-intent-remapped',file:'model.mjs',from:"{ move: c.move }); rootMode = false;",to:"{ move: c.move.from.r===4&&c.move.from.c===4 ? {from:{r:2,c:0},to:{r:2,c:4}} : c.move }); rootMode = false;",oracle:'illegal'},
  {name:'help-close-keeps-old-result',file:'app.mjs',from:"if(fence&&model)act('clearFacts');",to:"if(false)act('clearFacts');",oracle:'pending-close'},
  {name:'mode-switches-during-reset',file:'app.mjs',from:"if($('reset-dialog').open){$('ui-mode').value=uiMode;",to:"if(false){$('ui-mode').value=uiMode;",oracle:'reset-mode'},
  {name:'help-wrong-focus',file:'app.mjs',from:"if(restore&&uiMode==='child')$('child-hint').focus({preventScroll:true});",to:"if(restore&&uiMode==='child')$('ui-mode').focus({preventScroll:true});",oracle:'focus'},
  {name:'child-persists-note',file:'app.mjs',from:start,to:"if(action==='start'){localStorage.setItem('child-note','unexpected');if(act('observe'))focusCell(roving);}",oracle:'storage'},
  {name:'tiny-touch-board',file:'style.css',from:'min-width:396px;',to:'min-width:0;',oracle:'targets'},
];
for(const m of mutations)assert.equal(source.get(m.file).split(m.from).length-1,1,m.name+' exact injection');
const server=createServer((req,res)=>{try{
  let p=new URL(req.url,'http://localhost').pathname,mutant=null;
  if(p.startsWith('/mutant/')){const bits=p.split('/');mutant=mutations.find(m=>m.name===bits[2]);assert(mutant);p='/'+bits.slice(3).join('/');}
  if(p.endsWith('/'))p+='index.html';const file=path.resolve(root,'.'+decodeURIComponent(p));assert(file.startsWith(path.resolve(root)+path.sep));
  const ext=path.extname(file);assert(['.html','.mjs','.js','.css','.json'].includes(ext));let bytes=fs.readFileSync(file);
  if(mutant&&file===fileURLToPath(new URL(mutant.file,import.meta.url)))bytes=Buffer.from(source.get(mutant.file).replace(mutant.from,mutant.to));
  res.writeHead(200,{'Content-Type':{'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.json':'application/json'}[ext]+'; charset=utf-8','Cache-Control':'no-store'});res.end(bytes);
}catch{res.writeHead(404);res.end();}});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const base='http://127.0.0.1:'+server.address().port;
const{chromium}=await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href),browser=await chromium.launch({channel:'chrome',headless:true});
const report={status:'RUNNING',browser:browser.version(),base,positive:[],negative:[],errors:[],requests:[],contexts:0,sourceHashes:Object.fromEntries([...source].map(([n,t])=>[n,createHash('sha256').update(t).digest('hex')])),start:new Date().toISOString(),HUMAN_UAT:'NOT_RUN'};
const sizes=[[320,568],[375,812],[390,844],[844,390],[1440,1000]],cell=(p,x)=>p.locator('.cell[data-r="'+x.r+'"][data-c="'+x.c+'"]');
const board=p=>p.locator('.cell').evaluateAll(c=>c.map(x=>x.textContent));
const tap=(p,x,t)=>t?x.tap():x.click(),move=async(p,m,t=false)=>{await tap(p,cell(p,m.from),t);await tap(p,cell(p,m.to),t);};
async function noLeak(p){for(const id of ['facts','prediction-facts','child-facts'])assert.equal(await p.locator('#'+id).innerHTML(),'');const text=await p.locator('body').evaluate(x=>x.outerHTML)+'\n'+await p.locator('body').ariaSnapshot();assert(!/AUTO_ANSWER|AUTO_SCORE|最佳著|未探索解答|legalMoves|legalReplies|sourceFingerprint/.test(text));}
async function open(size,mutant='',testLoading=false){
  const touch=size[0]<=390||size[1]<=390,ctx=await browser.newContext({viewport:{width:size[0],height:size[1]},hasTouch:touch});report.contexts++;
  await ctx.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort());
  await ctx.addInitScript(()=>{globalThis.__writes=[];for(const k of ['setItem','removeItem','clear'])Storage.prototype[k]=function(){__writes.push('storage.'+k);throw Error('STORAGE_WRITE');};for(const k of ['open','deleteDatabase'])IDBFactory.prototype[k]=function(){__writes.push('idb.'+k);throw Error('IDB_WRITE');};globalThis.Worker=class{constructor(){__writes.push('Worker');throw Error('WORKER');}};});
  await ctx.addInitScript(()=>{const original=setTimeout;globalThis.__slowCheck=false;globalThis.setTimeout=(fn,ms,...args)=>original(fn,globalThis.__slowCheck&&ms===0?500:ms,...args);});
  const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(['error','warning'].includes(m.type()))errors.push(m.text());});page.on('request',r=>report.requests.push(r.url()));
  let release,loading;const gate=new Promise(r=>release=r);
  if(testLoading)await ctx.route('**/positions.json',async r=>{await gate;await r.continue();});
  const prefix=(mutant?'/mutant/'+mutant:'')+'/staging/thinking-coach-sandbox/';await page.goto(base+prefix,{waitUntil:'commit'});
  if(testLoading){await page.waitForFunction(()=>document.querySelectorAll('.cell').length===90);loading=await page.evaluate(()=>{const s=document.getElementById('ui-mode'),before={inert:document.getElementById('app').inert,disabled:s.disabled};s.value='advanced';s.dispatchEvent(new Event('change',{bubbles:true}));return{...before,value:s.value};});release();}
  await page.waitForFunction(()=>!document.getElementById('app').inert&&document.querySelectorAll('.cell').length===90);
  assert.equal(page.url(),base+prefix);assert.equal(await page.title(),'思考練習室｜象棋思考沙盒');assert.equal(await page.locator('#load-status').textContent(),'');
  assert(!/vite-error-overlay|nextjs-portal|webpack-error/.test(await page.locator('body').innerHTML()));return{ctx,page,errors,touch,prefix,loading};
}
async function idle(p){await p.waitForFunction(()=>!document.getElementById('check').hasAttribute('aria-busy')&&!document.getElementById('hint-three').hasAttribute('aria-busy'));}
async function resetSettled(p){await p.waitForFunction(()=>{const d=document.getElementById('reset-dialog');return !d.open&&d.returnValue==='';});}
async function clean(p,errors){assert.deepEqual(errors,[]);assert.deepEqual(await p.evaluate(()=>__writes),[]);assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));}
async function targets(p){const rect=await cell(p,{r:0,c:0}).boundingBox();assert(rect.width>=43.99&&rect.height>=43.99,'44px intersection targets');}
async function more(p){if(!await p.locator('#child-more').evaluate(d=>d.open))await p.locator('#child-more>summary').click();}
async function candidate(p,id='A',touch=false){await p.locator('#position').selectOption(id);await p.locator('#child-action').click();await move(p,f(id).candidate,touch);}
async function record(name,fn){const detail=await fn();report.positive.push({name,status:'PASS',detail});fs.writeFileSync(out+'/results.json',JSON.stringify(report,null,2));console.log('PASS '+name);}
async function simpleFacts(p){
  const text=await p.locator('#child-facts').textContent();assert(!/候選|半回合|種立即|已探索|CANONICAL|UNPROVEN|ENGINE|最佳|安全/.test(text));
  const lines=await p.locator('#child-facts p').allTextContents();assert.equal(lines[0],'棋規：這一步符合棋規。');assert.match(lines[1],/^將軍：/);assert.match(lines[2],/^吃子：/);assert.match(lines[3],/^被吃回：/);assert(lines.length===4||lines.length===5);
}
async function runHintOracle(p,type){
  if(type==='flow-rejected-focus'){await rejectedCheck(p);return;}
  if(type!=='flow-unplayed')await candidate(p,'B');
  await p.locator('#child-hint').click();
  if(type==='flow-progressive'){assert.equal(await p.locator('#child-hint-three').isVisible(),false);return;}
  if(type==='flow-early'){await p.evaluate(()=>document.getElementById('child-hint-three').click());await idle(p);await noLeak(p);return;}
  if(type==='flow-side'){assert.match(await p.locator('#child-hint-question').textContent(),/黑方/);return;}
  await p.locator('#child-hint-two').click();
  if(type==='flow-unplayed'){assert.equal(await p.locator('#child-hint-three').isVisible(),false);return;}
  if(type==='flow-reopen'){await p.keyboard.press('Escape');await p.locator('#child-hint').click();assert.equal(await p.locator('#child-hint-two').isVisible(),true);return;}
  if(type==='flow-more-focus'){assert.equal(await p.evaluate(()=>document.activeElement.id),'child-hint-question');return;}
  if(type==='flow-leak'){await noLeak(p);return;}
  await p.locator('#child-hint-three').click();await p.locator('#child-facts h3').waitFor();
  if(type==='flow-simple')await simpleFacts(p);
  else if(type==='flow-fact')assert.match((await p.locator('#child-facts p').allTextContents())[3],/黑方下一步可以照棋規/);
  else if(type==='flow-result-focus')assert.equal(await p.evaluate(()=>document.activeElement===document.querySelector('#child-facts h3')),true);
  else throw Error('UNKNOWN_HINT_ORACLE');
}
async function rejectedCheck(p){
  await candidate(p,'B');await p.locator('#ui-mode').selectOption('advanced');
  await p.evaluate(()=>{globalThis.__slowCheck=true;document.getElementById('check').click();const s=document.getElementById('ui-mode');s.value='child';s.dispatchEvent(new Event('change',{bubbles:true}));document.getElementById('child-hint').click();document.getElementById('child-hint-two').click();document.getElementById('child-hint-three').focus();document.getElementById('child-hint-three').click();});
  await p.waitForFunction(()=>document.getElementById('child-hint-status').hidden);
  assert.equal(await p.evaluate(()=>document.activeElement.id),'child-hint-question');assert.equal(await p.locator('#child-help').evaluate(d=>d.open),true);await noLeak(p);
  await p.evaluate(()=>new Promise(resolve=>setTimeout(resolve,550)));await p.evaluate(()=>globalThis.__slowCheck=false);
  await p.locator('#child-hint-three').click();await p.locator('#child-facts h3').waitFor();await simpleFacts(p);
}
try{
  for(const size of sizes)await record(size.join('x')+' rejected delayed check restores visible dialog focus and can retry',async()=>{const{ctx,page:p,errors}=await open(size);await rejectedCheck(p);await clean(p,errors);await ctx.close();return{delayedOldResult:true,rejectionFocus:'child-hint-question',retryAccepted:true};});
  for(const size of sizes)await record(size.join('x')+' progressive hints before moves across A/B/C/D',async()=>{
    const{ctx,page:p,errors}=await open(size);
    for(const id of ['A','B','C','D']){
      await p.locator('#position').selectOption(id);const before=await board(p);
      await p.locator('#child-hint').click();assert.equal(await p.locator('#child-hint-one').count(),0);assert.equal(await p.locator('#child-hint-two').isVisible(),true);assert.equal(await p.locator('#child-hint-three').isVisible(),false);assert.equal(await p.locator('#child-hint-three').isDisabled(),true);
      assert.match(await p.locator('#child-hint-question').textContent(),/紅方的帥/);assert.match(await p.locator('#child-hint-next').textContent(),/開始試走/);assert.equal(await p.evaluate(()=>document.activeElement.id),'child-hint-question');await p.keyboard.press('Tab');assert.equal(await p.evaluate(()=>document.activeElement.id),'child-hint-two');
      if(id==='A')await p.screenshot({path:out+'/hint-first-'+size.join('x')+'.png',fullPage:false});
      await p.locator('#child-hint-two').click();assert.equal(await p.locator('#child-hint-two').isVisible(),false);assert.equal(await p.locator('#child-hint-three').isVisible(),false);assert.match(await p.locator('#child-hint-question').textContent(),/黑方的將/);await p.keyboard.press('Tab');assert.equal(await p.evaluate(()=>document.activeElement.id),'child-help-close');await noLeak(p);
      await p.keyboard.press('Escape');await p.locator('#child-hint').click();assert.equal(await p.locator('#child-hint-two').isVisible(),true);await p.locator('#child-help-close').click();assert.deepEqual(await board(p),before);
      await p.locator('#child-action').click();await p.locator('#child-hint').click();assert.match(await p.locator('#child-hint-question').textContent(),/紅方這一步/);assert.match(await p.locator('#child-hint-next').textContent(),/點一枚紅方棋子/);await p.locator('#child-hint-two').click();assert.equal(await p.locator('#child-hint-three').isVisible(),false);await p.keyboard.press('Escape');
    }
    await clean(p,errors);await ctx.close();return{fixtures:4,stages:['observe','candidate'],progressive:true,noUnplayedCheck:true};
  });
  for(const size of sizes)await record(size.join('x')+' explicit four-fact projection, side and focus across A/B/C/D',async()=>{
    const{ctx,page:p,errors,touch}=await open(size);
    for(const id of ['A','B','C','D']){
      await candidate(p,id,touch);const before=await board(p);await p.locator('#child-hint').click();assert.match(await p.locator('#child-hint-turn').textContent(),/黑方/);assert.match(await p.locator('#child-hint-question').textContent(),id==='D'?/剛才哪一步讓你意外/:/黑方/);assert.equal(await p.locator('#child-hint-three').isVisible(),false);
      await p.evaluate(()=>document.getElementById('child-hint-three').click());await idle(p);await noLeak(p);
      await p.locator('#child-hint-two').click();assert.equal(await p.locator('#child-hint-three').isEnabled(),true);assert.equal(await p.evaluate(()=>document.activeElement.id),'child-hint-question');await p.keyboard.press('Tab');assert.equal(await p.evaluate(()=>document.activeElement.id),'child-hint-three');
      const busy=await p.evaluate(()=>{document.getElementById('child-hint-three').click();return{disabled:document.getElementById('child-hint-three').disabled,active:document.activeElement.id};});assert.equal(busy.disabled,true);assert.equal(busy.active,'child-hint-status');
      await p.locator('#child-facts h3').waitFor();await simpleFacts(p);assert.equal(await p.evaluate(()=>document.activeElement===document.querySelector('#child-facts h3')),true);assert.equal(await p.locator('#child-hint-three').isVisible(),false);assert.deepEqual(await board(p),before);
      if(id==='B'){assert.match(await p.locator('#child-facts').textContent(),/黑方下一步可以照棋規/);await p.screenshot({path:out+'/hint-result-'+size.join('x')+'.png',fullPage:false});}
      if(id==='D'){assert.match(await p.locator('#child-facts').textContent(),/將死/);assert.match(await p.locator('#child-hint-next').textContent(),/悔棋/);}
      await p.keyboard.press('Escape');assert.equal(await p.evaluate(()=>document.activeElement.id),'child-hint');await noLeak(p);
      await more(p);await p.locator('#child-reflect').click();await p.locator('#child-hint').click();assert.match(await p.locator('#child-hint-question').textContent(),/哪一步讓你意外/);assert.match(await p.locator('#child-hint-next').textContent(),id==='D'?/悔棋.*回到起點/:/繼續試走/);await p.keyboard.press('Escape');
    }
    await clean(p,errors);await ctx.close();return{fixtures:4,stages:['defense','reflect'],simpleCanonicalFacts:true,playedMoveOnly:true,validFocus:true};
  });
  for(const size of sizes)await record(size.join('x')+' variation wording, rapid reopen and stale check fences',async()=>{
    const{ctx,page:p,errors,touch}=await open(size);await candidate(p);await move(p,f('A').expected.replies[0],touch);await p.locator('#child-hint').click();assert.match(await p.locator('#child-hint-question').textContent(),/輪到紅方/);await p.locator('#child-hint-two').click();assert(!/半回合|候選|成立/.test(await p.locator('#child-help').innerText()));
    await p.evaluate(()=>{document.getElementById('child-hint-three').click();document.getElementById('child-help-close').click();document.getElementById('child-hint').click();});await idle(p);await noLeak(p);assert.equal(await p.locator('#child-hint-two').isVisible(),true);assert.equal(await p.evaluate(()=>document.activeElement.id),'child-hint-question');
    await p.locator('#child-hint-two').click();await p.evaluate(()=>{document.getElementById('child-hint-three').click();const s=document.getElementById('ui-mode');s.value='advanced';s.dispatchEvent(new Event('change',{bubbles:true}));});await idle(p);await noLeak(p);assert.equal(await p.locator('#child-help').evaluate(d=>d.open),false);assert.equal(await p.evaluate(()=>document.activeElement.id),'ui-mode');
    await p.locator('#ui-mode').selectOption('child');await p.locator('#child-hint').click();await p.locator('#child-hint-two').click();await p.evaluate(()=>{document.getElementById('child-hint-three').click();document.getElementById('child-help-close').click();document.getElementById('child-reset').click();});await idle(p);await noLeak(p);await p.keyboard.press('Escape');await resetSettled(p);assert.equal(await p.locator('[data-child-node]').count(),2);
    await clean(p,errors);await ctx.close();return{stage:'variation',oldCheckRejected:true,reopenStartsFirst:true,resetCancelPreservesNodes:true};
  });
  await record('delayed initialization fences mode interaction',async()=>{const{ctx,page:p,errors,loading}=await open([390,844],'',true);assert.deepEqual(loading,{inert:true,disabled:true,value:'child'});assert.equal(await p.locator('#ui-mode').isEnabled(),true);await p.locator('#ui-mode').selectOption('advanced');assert.equal(await p.locator('#ui-mode').inputValue(),'advanced');await clean(p,errors);await ctx.close();return{...loading,enabledAfterLoad:true};});
  for(const size of sizes)await record(size.join('x')+' A first use without text, oral reflection and undo',async()=>{
    const{ctx,page:p,errors,touch}=await open(size);assert.equal(await p.locator('#ui-mode').inputValue(),'child');assert(!(await p.locator('#thought').isVisible()));assert.equal(await p.locator('.stages').isVisible(),false);await noLeak(p);await targets(p);
    const original=await board(p);assert.match(await p.locator('#child-turn').textContent(),/紅方/);if(size[0]<=390){const r=await p.locator('#child-action').boundingBox();assert(r.y>=0&&r.y+r.height<=size[1],'initial primary visible without scrolling');}await p.screenshot({path:out+'/child-initial-'+size.join('x')+'.png',fullPage:true});
    await p.locator('#child-action').focus();await p.keyboard.press('Enter');assert.deepEqual(await board(p),original);assert.equal(await p.locator('[data-child-branch]').count(),0);assert.equal(await p.locator('[data-child-step][aria-current]').getAttribute('data-child-step'),'2');
    await move(p,f('A').candidate,touch);assert.match(await p.locator('#child-turn').textContent(),/黑方/);assert.equal(await p.locator('[data-child-step][aria-current]').getAttribute('data-child-step'),'3');await noLeak(p);
    await move(p,f('A').expected.replies[0],touch);assert.match(await p.locator('#child-turn').textContent(),/紅方/);await p.locator('#child-action').click();assert.match(await p.locator('#child-question').textContent(),/說說看/);assert.equal(await p.locator('#thought').inputValue(),'');await p.locator('#child-action').click();assert.equal(await p.locator('.cell:focus').count(),1);
    await p.locator('#undo').click();assert.notEqual(await p.evaluate(()=>document.activeElement.tagName),'BODY');await move(p,f('A').expected.replies[1],touch);assert.equal(await p.locator('[data-child-node]').count(),3);await p.locator('#root').click();assert.deepEqual(await board(p),original);await more(p);await p.locator('[data-child-branch]').first().click();assert.equal(await p.locator('[data-child-node]').count(),3);await clean(p,errors);await ctx.close();return{textRequired:false,manualBothSides:true,oralReflection:true,undoPreservesNodes:true};
  });
  for(const size of sizes)await record(size.join('x')+' B two candidates, multiple defenses, deeper calculation and opt-in hints',async()=>{
    const{ctx,page:p,errors,touch}=await open(size);await candidate(p,'A',touch);await move(p,f('A').expected.replies[0],touch);
    const core=createCoachSession({sessionId:'child-depth-reference',source:f('A').source});core.observe();core.addCandidate(f('A').candidate);core.play(f('A').expected.replies[0]);await move(p,core.coverage().unexplored[0],touch);assert.match(await p.locator('#challenge-progress').textContent(),/目前路線 3 個半回合/);
    await p.locator('#child-hint').click();await noLeak(p);await p.locator('#child-hint-two').click();assert.match(await p.locator('#child-hint-question').textContent(),/想想[紅黑]方走完後，[紅黑]方可能怎麼走/);await p.locator('#child-hint-three').click();await p.locator('#child-facts h3').waitFor();assert.equal(await p.locator('#child-facts').getAttribute('data-kind'),'CANONICAL_FACT');await p.keyboard.press('Escape');assert.equal(await p.evaluate(()=>document.activeElement.id),'child-hint');await noLeak(p);
    await p.locator('#position').selectOption('B');await p.locator('#child-action').click();await move(p,f('B').candidate,touch);await move(p,f('B').expected.recapture,touch);await more(p);await p.locator('#child-another').click();await move(p,f('B').expected.alternative,touch);assert.equal(await p.locator('[data-child-branch]').count(),2);await p.locator('[data-child-branch]').first().click();await p.locator('[data-child-branch]').last().click();assert.equal(await p.locator('[data-child-branch]').last().getAttribute('aria-pressed'),'true');assert(!(await p.locator('#notice').textContent()).includes('錯誤'));await clean(p,errors);await ctx.close();return{plies:3,candidates:2,noAlternativePenalty:true,hintsOptIn:true};
  });
  for(const size of sizes)await record(size.join('x')+' C mode switches preserve drafts, branches and reject pending results',async()=>{
    const{ctx,page:p,errors}=await open(size);await candidate(p,'B');await p.locator('#ui-mode').selectOption('advanced');await p.locator('#thought').fill('合成測試：防守草稿');await p.locator('#guidance-tools summary').click();await p.locator('#expect-capture').selectOption('yes');await p.locator('#predict').click();await move(p,f('B').expected.recapture);
    const original=await board(p),branch=await p.locator('[data-branch]').first().getAttribute('data-branch'),nodes=await p.locator('[data-node]').count(),forecast=await p.locator('#prediction-status').textContent();
    await p.evaluate(()=>{document.getElementById('hint-three').click();const s=document.getElementById('ui-mode');s.value='child';s.dispatchEvent(new Event('change',{bubbles:true}));});await idle(p);await noLeak(p);assert.deepEqual(await board(p),original);
    await p.locator('#ui-mode').selectOption('advanced');assert.equal(await p.locator('#thought').inputValue(),'合成測試：防守草稿');assert.equal(await p.locator('#prediction-status').textContent(),forecast);assert.equal(await p.locator('[data-branch]').first().getAttribute('data-branch'),branch);assert.equal(await p.locator('[data-node]').count(),nodes);assert.equal(await p.locator('#expect-capture').inputValue(),'yes');
    await p.evaluate(()=>{document.getElementById('check').click();const s=document.getElementById('ui-mode');s.value='child';s.dispatchEvent(new Event('change',{bubbles:true}));});await idle(p);await noLeak(p);assert.deepEqual(await board(p),original);assert.equal(await p.evaluate(()=>document.activeElement.id),'ui-mode');await clean(p,errors);await ctx.close();return{draftAndPredictionPreserved:true,branchNodeStable:true,asyncCheckAndForecastFenced:true};
  });
  for(const size of sizes)await record(size.join('x')+' keyboard, panning, reset, illegal move and rapid hint reopen',async()=>{
    const{ctx,page:p,errors,touch}=await open(size);await targets(p);const scroll=p.locator('#board-scroll');
    if(await p.locator('#board-pan').isVisible()){await p.locator('#pan-right').click();assert(await scroll.evaluate(e=>e.scrollLeft>0));await p.locator('#pan-left').click();assert.equal(await scroll.evaluate(e=>e.scrollLeft),0);}
    await p.locator('#position').selectOption('C');await p.locator('#child-action').click();const before=await board(p);await move(p,f('C').illegal,touch);assert.deepEqual(await board(p),before);assert.match(await p.locator('#notice').textContent(),/不符合棋規/);await p.keyboard.press('Escape');assert.equal(await p.locator('.cell:focus').count(),1);
    await p.locator('#position').selectOption('A');await p.locator('#child-action').click();for(const x of[f('A').candidate.from,f('A').candidate.to]){await cell(p,x).focus();await p.keyboard.press('Enter');}assert.equal(await p.locator('[data-child-branch]').count(),1);
    await p.locator('#child-hint').click();await p.locator('#child-hint-two').click();await p.evaluate(()=>{document.getElementById('child-hint-three').click();document.getElementById('child-help-close').click();});await idle(p);await noLeak(p);
    await p.locator('#child-hint').click();await p.evaluate(()=>{document.getElementById('child-help-close').click();document.getElementById('child-hint').click();});assert.equal(await p.locator('#child-help').evaluate(d=>d.open),true);await p.keyboard.press('Escape');assert.equal(await p.evaluate(()=>document.activeElement.id),'child-hint');
    await more(p);await p.locator('#child-reset').click();await p.evaluate(()=>{const s=document.getElementById('ui-mode');s.value='advanced';s.dispatchEvent(new Event('change',{bubbles:true}));});assert.equal(await p.locator('#ui-mode').inputValue(),'child');assert(await p.locator('#reset-dialog').evaluate(d=>d.open));await p.keyboard.press('Escape');await resetSettled(p);assert.equal(await p.locator('[data-child-branch]').count(),1);assert.equal(await p.evaluate(()=>document.activeElement.id),'child-reset');
    await p.locator('#child-reset').click();await p.locator('#confirm-reset').click();await resetSettled(p);assert.equal(await p.locator('[data-child-branch]').count(),0);assert.equal(await p.locator('#thought').inputValue(),'');await noLeak(p);await clean(p,errors);await ctx.close();return{minimumIntersection:44,narrowPan:true,illegalAtomic:true,keyboard:true,resetAndCancel:true,staleHelpCloseRejected:true};
  });
  for(const size of sizes)await record(size.join('x')+' D canonical terminal fact only on request and fixture clearing',async()=>{
    const{ctx,page:p,errors,touch}=await open(size);await candidate(p,'D',touch);await noLeak(p);await p.locator('#child-hint').click();await noLeak(p);await p.locator('#child-hint-two').click();await p.locator('#child-hint-three').click();await p.locator('#child-facts h3').waitFor();assert.match(await p.locator('#child-facts').textContent(),/將死/);await p.keyboard.press('Escape');await p.locator('#position').selectOption('A');assert.equal(await p.locator('[data-child-branch]').count(),0);assert.equal(await p.locator('#thought').inputValue(),'');await noLeak(p);await clean(p,errors);await ctx.close();return{canonicalTerminalOnlyAfterConsent:true,newFixtureClears:true};
  });
  for(const m of mutations){
    const{ctx,page:p,prefix,errors,loading}=await open([320,568],m.name,m.oracle.startsWith('loading-'));
    // Import and model initialization must succeed outside the behavior-oracle catch.
    await p.evaluate(async({prefix,source})=>{const{createGuidedSandbox}=await import(prefix+'guidance-model.mjs');const s=createGuidedSandbox(JSON.stringify({sessionId:'fault-init',source}));JSON.parse(s.view());s.destroy();},{prefix,source:f('A').source});
    let detected=false,reason;
    try{
      if(m.oracle.startsWith('flow-'))await runHintOracle(p,m.oracle);
      else if(m.oracle==='loading-disabled')assert.equal(loading.disabled,true);
      else if(m.oracle==='loading-guard')assert.equal(loading.value,'child');
      else if(m.oracle==='default')assert.equal(await p.locator('#ui-mode').inputValue(),'child');
      else if(m.oracle==='leak')await noLeak(p);
      else if(m.oracle==='targets')await targets(p);
      else if(m.oracle==='auto'||m.oracle==='text'||m.oracle==='storage'){
        const before=await board(p);await p.locator('#child-action').click();
        if(m.oracle==='auto'){assert.deepEqual(await board(p),before);assert.equal(await p.locator('[data-child-branch]').count(),0);}
        else if(m.oracle==='text')assert.equal(await p.locator('[data-child-step][aria-current]').getAttribute('data-child-step'),'2');
        else assert.deepEqual(await p.evaluate(()=>__writes),[]);
      }else if(m.oracle==='preserve'){
        await candidate(p,'B');await p.locator('#ui-mode').selectOption('advanced');await p.locator('#thought').fill('原本的草稿');const before=await board(p);await p.locator('#ui-mode').selectOption('child');assert.deepEqual(await board(p),before);await p.locator('#ui-mode').selectOption('advanced');assert.equal(await p.locator('#thought').inputValue(),'原本的草稿');
      }else if(m.oracle==='pending-mode'){
        await candidate(p,'B');await p.locator('#ui-mode').selectOption('advanced');await p.evaluate(()=>{document.getElementById('check').click();const s=document.getElementById('ui-mode');s.value='child';s.dispatchEvent(new Event('change',{bubbles:true}));});await idle(p);await noLeak(p);
      }else if(m.oracle==='routes'){
        await candidate(p);await move(p,f('A').expected.replies[0]);await p.locator('#undo').click();assert.equal(await p.locator('[data-child-node]').count(),2);
      }else if(m.oracle==='illegal'){
        await p.locator('#position').selectOption('C');await p.locator('#child-action').click();const before=await board(p);await move(p,f('C').illegal);assert.deepEqual(await board(p),before);
      }else if(m.oracle==='reset-mode'){
        await candidate(p);await more(p);await p.locator('#child-reset').click();await p.evaluate(()=>{const s=document.getElementById('ui-mode');s.value='advanced';s.dispatchEvent(new Event('change',{bubbles:true}));});assert.equal(await p.locator('#ui-mode').inputValue(),'child');
      }else{
        await candidate(p);await p.locator('#child-hint').click();
        if(m.oracle==='hint-consent'){await idle(p);await noLeak(p);}
        else if(m.oracle==='pending-close'){await p.locator('#child-hint-two').click();await p.evaluate(()=>{document.getElementById('child-hint-three').click();document.getElementById('child-help-close').click();});await idle(p);await noLeak(p);}
        else if(m.oracle==='focus'){await p.locator('#child-help-close').click();assert.equal(await p.evaluate(()=>document.activeElement.id),'child-hint');}
        else throw Error('UNKNOWN_ORACLE');
      }
    }catch(e){if(e.code!=='ERR_ASSERTION')throw e;detected=true;reason=e.message;}
    report.negative.push({name:m.name,oracle:m.oracle,importSucceeded:true,initializationSucceeded:true,detected,reason,observedErrors:errors});await ctx.close();assert(detected,m.name+' ineffective');console.log('DETECTED '+m.name);
  }
  report.status='PASS';
}catch(e){report.status='FAIL';report.errors.push(e.stack);process.exitCode=1;}
finally{await browser.close();await new Promise(resolve=>server.close(resolve));report.end=new Date().toISOString();fs.writeFileSync(out+'/results.json',JSON.stringify(report,null,2));console.log(JSON.stringify({status:report.status,positive:report.positive.length,negative:report.negative.filter(x=>x.detected).length,errors:report.errors}));}
