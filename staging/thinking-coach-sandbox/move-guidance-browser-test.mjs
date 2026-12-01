// Chrome integration and behavior-based faults; all synthetic, no live storage or network.
import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';
import {createServer} from 'node:http';import {fileURLToPath,pathToFileURL} from 'node:url';import {createHash} from 'node:crypto';
const root=fileURLToPath(new URL('../../',import.meta.url)),out=path.resolve(process.argv[2]);
assert(!out.startsWith(path.resolve(root)+path.sep));fs.mkdirSync(out);
const source=new Map(['app.mjs','move-guidance-model.mjs','move-lessons.mjs','child-presentation.mjs','index.html','style.css'].map(n=>[n,fs.readFileSync(new URL(n,import.meta.url),'utf8')]));
const mutations=[
  {name:'preconsent-hidden-answer',file:'app.mjs',from:"positions=await response.json();loadPosition();",to:"positions=await response.json();loadPosition();$('reference-body').textContent='① 第8列第1行 → 第8列第5行';",oracle:'preconsent'},
  {name:'reference-before-more',file:'app.mjs',from:"$('child-reference').hidden=childHintLevel!==2||childFactsRequested;",to:"$('child-reference').hidden=childFactsRequested;",oracle:'sequence'},
  {name:'hidden-request-bypass',file:'app.mjs',from:"childHintLevel!==2||childFactsRequested||view.teaching.stage==='observe'",to:"childFactsRequested||view.teaching.stage==='observe'",oracle:'hidden-click'},
  {name:'automatic-reference-move',file:'app.mjs',from:'reference=result;referenceTask=null;childFactsRequested=false;',to:"reference=result;referenceTask=null;childFactsRequested=false;act('move',{move:result.move});",oracle:'manual'},
  {name:'stale-reference-retained',file:'app.mjs',from:'function clearReference() {',to:'function clearReference() { return;',oracle:'revoke'},
  {name:'wrong-endpoint-markers',file:'app.mjs',from:"button.dataset.reference=marker;",to:"button.dataset.reference=marker==='from'?'to':'from';",oracle:'markers'},
  {name:'accessible-endpoints-missing',file:'app.mjs',from:"+'，參考起點，先選這枚棋子'",to:"+''",oracle:'unused'},
  {name:'reference-focus-lost',file:'app.mjs',from:'focusCell((9-result.move.from.r)*9+result.move.from.c);',to:"$('child-reference').focus();",oracle:'focus'},
  {name:'reference-called-best',file:'app.mjs',from:'可自行試走，也可換別步；這不代表最好。',to:'這是最佳走法，照著走就會贏。',oracle:'quality'},
  {name:'markers-anchored-to-board',file:'style.css',from:'.cell[data-reference]{position:relative}',to:'.cell[data-reference]{position:static}',oracle:'marker-position'},
  {name:'wrong-next-side',file:'app.mjs',from:'childNextOperation(view.teaching.stage,view.side,!!selection,knownTerminal())',to:"childNextOperation(view.teaching.stage,'red',!!selection,knownTerminal())",oracle:'next'},
  {name:'terminal-still-says-continue',file:'app.mjs',from:"if(result.reason==='TERMINAL_POSITION'){rememberTerminal();renderBoard();renderChild();}",to:'',oracle:'terminal-next'},
  {name:'selection-still-asks-origin',file:'app.mjs',from:'已選好①的棋子。請點②的位置，也可以自己選別的位置。',to:'請點棋盤①的棋子，再點②的位置。',oracle:'selected-next'},
  {name:'unsupported-advice-focus-misdirected',file:'app.mjs',from:"$('reference-feedback').focus({preventScroll:true});",to:"$('child-help-close').focus({preventScroll:true});",oracle:'unavailable-focus'},
  {name:'counterexample-error-focus-hidden',file:'app.mjs',from:"$('reference-feedback').focus({preventScroll:true});",to:"$('child-hint-question').focus({preventScroll:true});",oracle:'error-focus'},
];
const setups=[
  {name:'counter-throws',file:'move-guidance-model.mjs',from:'const result=inspect(v,c.type);',to:"if(c.type==='counterexample')throw Error('SIMULATED_VERIFICATION_FAILURE');const result=inspect(v,c.type);"},
  {name:'counter-rejects',file:'move-guidance-model.mjs',from:'const result=inspect(v,c.type);',to:"const result=inspect(v,c.type);if(c.type==='counterexample')return JSON.stringify({accepted:false,reason:'SIMULATED_REJECTION'});"},
];
// Attribute oracle removes only the consented marker's accessible suffix, preserving normal board names.
mutations.find(m=>m.oracle==='unused').from="+(marker==='from'?'，參考起點，先選這枚棋子':'，參考落點，再點這裡')";
mutations.find(m=>m.oracle==='unused').to="+''";mutations.find(m=>m.oracle==='unused').oracle='accessible';
for(const m of mutations)assert.equal(source.get(m.file).split(m.from).length-1,1,m.name+' exact injection');
const server=createServer((req,res)=>{try{let p=new URL(req.url,'http://127.0.0.1').pathname,mutant=null;
  if(p.startsWith('/mutant/')){const bits=p.split('/');mutant=[...mutations,...setups].find(m=>m.name===bits[2]);assert(mutant);p='/'+bits.slice(3).join('/');}
  if(p.endsWith('/'))p+='index.html';const file=path.resolve(root,'.'+decodeURIComponent(p));assert(file.startsWith(path.resolve(root)+path.sep));
  const ext=path.extname(file);assert(['.html','.mjs','.js','.css','.json'].includes(ext));let bytes=fs.readFileSync(file);
  if(mutant&&file===fileURLToPath(new URL(mutant.file,import.meta.url)))bytes=Buffer.from(source.get(mutant.file).replace(mutant.from,mutant.to));
  if(mutant?.oracle==='error-focus'&&file===fileURLToPath(new URL(setups[0].file,import.meta.url)))bytes=Buffer.from(source.get(setups[0].file).replace(setups[0].from,setups[0].to));
  res.writeHead(200,{'Content-Type':{'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.json':'application/json'}[ext]+'; charset=utf-8','Cache-Control':'no-store'});res.end(bytes);
}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
const{chromium}=await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href),browser=await chromium.launch({channel:'chrome',headless:true});
const report={status:'RUNNING',browser:browser.version(),positive:[],negative:[],errors:[],sourceHashes:Object.fromEntries([...source].map(([n,s])=>[n,createHash('sha256').update(s).digest('hex')])),start:new Date().toISOString(),HUMAN_UAT:'NOT_RUN'};
const sizes=[[320,568],[375,812],[390,844],[844,390],[1440,1000]],m=(r,c,tr,tc)=>({from:{r,c},to:{r:tr,c:tc}}),moves={A:m(7,0,7,4),B:m(4,0,6,0),C:m(2,0,2,4),D:m(8,0,8,4)};
const cell=(p,x)=>p.locator('.cell[data-r="'+x.r+'"][data-c="'+x.c+'"]'),board=p=>p.locator('.cell').evaluateAll(xs=>xs.map(x=>x.textContent));
async function move(p,move,touch=false){for(const x of[move.from,move.to]){const el=cell(p,x);if(touch)await el.tap();else{await el.focus();await p.keyboard.press('Enter');}}}
async function open(size,mutant=''){
  const ctx=await browser.newContext({viewport:{width:size[0],height:size[1]},hasTouch:true});
  await ctx.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort());
  await ctx.addInitScript(()=>{globalThis.__writes=[];for(const k of['setItem','removeItem','clear'])Storage.prototype[k]=function(){__writes.push(k);throw Error('STORAGE');};for(const k of['open','deleteDatabase'])IDBFactory.prototype[k]=function(){__writes.push(k);throw Error('IDB');};globalThis.Worker=class{constructor(){__writes.push('Worker');throw Error('WORKER');}};const timer=setTimeout;globalThis.__slow=false;globalThis.setTimeout=(f,ms,...a)=>timer(f,__slow&&ms===0?600:ms,...a);});
  const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('console',e=>{if(['error','warning'].includes(e.type()))errors.push(e.text());});
  const url=base+(mutant?'/mutant/'+mutant:'')+'/staging/thinking-coach-sandbox/';await p.goto(url);await p.waitForFunction(()=>!document.getElementById('app').inert);
  assert.equal(p.url(),url);assert.equal(await p.title(),'思考練習室｜象棋思考沙盒');assert.equal(await p.locator('.cell').count(),90);assert.equal(await p.locator('#load-status').textContent(),'');
  return{ctx,p,errors};
}
async function noAdvice(p){assert.equal(await p.locator('#reference-body').innerHTML(),'');assert.equal(await p.locator('[data-reference]').count(),0);assert(!/參考起點|參考落點/.test(await p.locator('#board').ariaSnapshot()));}
async function begin(p,id='A'){await p.locator('#position').selectOption(id);await p.locator('#child-action').click();}
async function help(p){await p.locator('#child-hint').click();await p.locator('#child-hint-two').click();}
async function resetSettled(p){await p.waitForFunction(()=>{const d=document.getElementById('reset-dialog');return !d.open&&d.returnValue==='';});}
async function request(p){await help(p);await p.locator('#child-reference').click();await p.locator('#reference-panel').waitFor();}
async function terminalNext(p){await begin(p,'D');await move(p,m(8,0,9,0));await help(p);await p.locator('#child-reference').click();await p.waitForFunction(()=>document.getElementById('reference-feedback').textContent.includes('路線已結束'));await noAdvice(p);assert.match(await p.locator('#child-hint-next').textContent(),/悔棋.*回到起點/);assert.equal(await p.locator('#child-action').isVisible(),false);await p.keyboard.press('Escape');assert.match(await p.locator('#child-next-action').textContent(),/悔棋.*回到起點/);await p.locator('#undo').click();assert(!/路線已結束/.test(await p.locator('#child-next-action').textContent()));}
async function counterFailure(p){await begin(p,'B');await move(p,moves.B);await help(p);await p.locator('#child-hint-three').click();await p.locator('#child-facts h3').waitFor();const before=await board(p);await p.locator('#child-counterexample').click();await p.locator('#reference-feedback').waitFor();await noAdvice(p);assert.deepEqual(await board(p),before);assert.equal(await p.evaluate(()=>document.activeElement.id),'reference-feedback');assert(await p.locator('#child-help').evaluate(e=>e.open));await p.keyboard.press('Escape');assert.equal(await p.evaluate(()=>document.activeElement.id),'child-hint');}
async function endpoints(p,id){const from=cell(p,moves[id].from),to=cell(p,moves[id].to);assert.equal(await from.getAttribute('data-reference'),'from');assert.equal(await to.getAttribute('data-reference'),'to');assert.match(await from.getAttribute('aria-label'),/參考起點/);assert.match(await to.getAttribute('aria-label'),/參考落點/);assert.equal(await p.locator('[data-reference]').count(),2);
  for(const el of[from,to]){assert.equal(await el.evaluate(e=>getComputedStyle(e).position),'relative','endpoint must anchor its own pseudo marker');assert.match(await el.evaluate(e=>getComputedStyle(e,'::after').content),/[①②]/);}
}
async function finish(x){assert.deepEqual(x.errors,[]);assert.deepEqual(await x.p.evaluate(()=>__writes),[]);assert(await x.p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await x.ctx.close();}
async function record(name,fn){await fn();report.positive.push({name,status:'PASS'});fs.writeFileSync(out+'/results.json',JSON.stringify(report,null,2));console.log('PASS '+name);}
try {
  for(const size of sizes){
    await record(size+' verification throws/rejects after valid check retain visible dialog focus',async()=>{for(const s of setups){const x=await open(size,s.name);await counterFailure(x.p);await finish(x);}});
    await record(size+' terminal opt-in next action aligns with Undo/Root and expires after undo',async()=>{const x=await open(size);await terminalNext(x.p);await finish(x);});
    await record(size+' A/B/C/D explicit request, manual legal move, keyboard/touch, next side',async()=>{const x=await open(size),p=x.p;
      for(const id of['A','B','C','D']){await p.locator('#position').selectOption(id);await noAdvice(p);await p.locator('#child-hint').click();assert.equal(await p.locator('#child-reference').isVisible(),false);await p.locator('#child-hint-two').click();assert(await p.locator('#child-reference').isDisabled());await p.keyboard.press('Escape');await p.locator('#child-action').click();
        const before=await board(p);await p.locator('#child-hint').click();assert.equal(await p.locator('#child-reference').isVisible(),false);await p.evaluate(()=>document.getElementById('child-reference').click());await noAdvice(p);
        await p.locator('#child-hint-two').click();await noAdvice(p);await p.locator('#child-reference').click();await p.locator('#reference-panel').waitFor();assert.deepEqual(await board(p),before);await endpoints(p,id);
        assert.equal(await cell(p,moves[id].from).evaluate(e=>e===document.activeElement),true);assert.match(await p.locator('#reference-body').textContent(),/不代表最好/);
        if(id==='B')await p.screenshot({path:out+'/reference-'+size.join('x')+'.png',fullPage:true});
        await cell(p,moves[id].from).click();assert.match(await p.locator('#child-next-action').textContent(),/已選好①.*請點②/);await p.keyboard.press('Escape');
        await move(p,moves[id],size[0]<500);await noAdvice(p);assert.match(await p.locator('#child-next-action').textContent(),/輪到黑方.*點一枚黑方棋子.*再點/);assert.equal(await p.locator('[data-child-branch]').count(),1);
      }await finish(x);});
    await record(size+' B understandable facts and voluntary recapture, no automatic response',async()=>{const x=await open(size),p=x.p;await begin(p,'B');await move(p,moves.B);await help(p);await p.locator('#child-hint-three').click();await p.locator('#child-facts h3').waitFor();assert.match(await p.locator('#child-facts').textContent(),/吃到一枚棋子，但對方下一步可能吃回/);await noAdvice(p);
      await p.screenshot({path:out+'/check-'+size.join('x')+'.png',fullPage:true});const before=await board(p);await p.locator('#child-counterexample').click();await p.locator('#reference-panel').waitFor();assert.deepEqual(await board(p),before);assert.equal(await cell(p,{r:6,c:3}).getAttribute('data-reference'),'from');assert.equal(await cell(p,{r:6,c:0}).getAttribute('data-reference'),'to');await move(p,m(6,3,6,0));await noAdvice(p);assert.match(await p.locator('#child-next-action').textContent(),/輪到紅方/);await finish(x);});
    await record(size+' revoke on undo, root, branch, mode, reset and new fixture',async()=>{const x=await open(size),p=x.p;await begin(p,'B');await move(p,moves.B);
      await request(p);await p.locator('#undo').click();await noAdvice(p);assert.equal(await p.locator('[data-child-branch]').count(),1);
      await request(p);await p.locator('#ui-mode').selectOption('advanced');await noAdvice(p);assert.equal(await p.locator('[data-branch]').count(),1);await p.locator('#ui-mode').selectOption('child');await request(p);await p.locator('#position').selectOption('A');await noAdvice(p);
      await p.locator('#child-action').click();await move(p,moves.A);await request(p);await p.locator('#root').click();await noAdvice(p);await request(p);await p.locator('#child-more>summary').click();await p.locator('[data-child-branch]').first().click();await noAdvice(p);
      await request(p);await p.locator('#child-reset').click();await noAdvice(p);await p.locator('#reset-dialog button[value=cancel]').click();await resetSettled(p);assert.equal(await p.locator('[data-child-branch]').count(),1);await p.locator('#child-reset').click();await p.locator('#confirm-reset').click();await resetSettled(p);assert.equal(await p.locator('[data-child-branch]').count(),0);await finish(x);});
    await record(size+' delayed request close/reopen and mode fence',async()=>{const x=await open(size),p=x.p;await begin(p);await help(p);await p.evaluate(()=>__slow=true);await p.locator('#child-reference').click();await p.locator('#reference-status').waitFor();await p.keyboard.press('Escape');await p.waitForTimeout(700);await noAdvice(p);assert.equal(await p.evaluate(()=>document.activeElement.id),'child-hint');
      await help(p);await p.locator('#child-reference').click();await p.evaluate(()=>{const e=document.getElementById('ui-mode');e.value='advanced';e.dispatchEvent(new Event('change'));});await p.waitForTimeout(700);await noAdvice(p);assert.equal(await p.locator('#ui-mode').inputValue(),'advanced');await p.locator('#ui-mode').selectOption('child');await p.evaluate(()=>__slow=false);await request(p);await endpoints(p,'A');await finish(x);});
    await record(size+' unsupported route, focus, selection and Esc retain legal play',async()=>{const x=await open(size),p=x.p;await begin(p,'C');await move(p,moves.C);await help(p);await p.locator('#child-reference').click();await p.waitForFunction(()=>document.getElementById('reference-feedback').textContent.includes('沒有核對過'));
      await noAdvice(p);assert.equal(await p.evaluate(()=>document.activeElement.id),'reference-feedback');await p.keyboard.press('Escape');await cell(p,{r:5,c:6}).click();assert.match(await p.locator('#child-next-action').textContent(),/已選好黑方.*點想走到/);await p.keyboard.press('Escape');assert.match(await p.locator('#child-next-action').textContent(),/點一枚黑方棋子/);assert.equal(await p.locator('.cell:focus').count(),1);await finish(x);});
  }
  for(const mut of mutations){const x=await open([390,844],mut.name),p=x.p;let detected=false,reason='';
    // Import and meaningful initialization already passed outside the behavioral assertion catch.
    try{
      if(mut.oracle==='preconsent')await noAdvice(p);
      else if(mut.oracle==='terminal-next')await terminalNext(p);
      else if(mut.oracle==='error-focus')await counterFailure(p);
      else if(mut.oracle==='next'){await begin(p,'B');await move(p,moves.B);assert.match(await p.locator('#child-next-action').textContent(),/輪到黑方/);}
      else if(mut.oracle==='unavailable-focus'){await begin(p,'C');await move(p,moves.C);await help(p);await p.locator('#child-reference').click();await p.waitForFunction(()=>document.getElementById('reference-feedback').textContent.includes('沒有核對過'));assert.equal(await p.evaluate(()=>document.activeElement.id),'reference-feedback');}
      else{await begin(p);const before=await board(p);
        if(mut.oracle==='sequence'){await p.locator('#child-hint').click();assert.equal(await p.locator('#child-reference').isVisible(),false);}
        else if(mut.oracle==='hidden-click'){await p.locator('#child-hint').click();await p.evaluate(()=>document.getElementById('child-reference').click());await p.waitForTimeout(100);await noAdvice(p);}
        else{await request(p);
          if(mut.oracle==='manual')assert.deepEqual(await board(p),before);
          if(mut.oracle==='revoke'){await p.locator('#ui-mode').selectOption('advanced');await noAdvice(p);}
          if(['markers','accessible','marker-position'].includes(mut.oracle))await endpoints(p,'A');
          if(mut.oracle==='focus')assert.equal(await cell(p,moves.A.from).evaluate(e=>e===document.activeElement),true);
          if(mut.oracle==='selected-next'){await cell(p,moves.A.from).click();assert.match(await p.locator('#child-next-action').textContent(),/已選好①.*請點②/);}
          if(mut.oracle==='quality')assert.match(await p.locator('#reference-body').textContent(),/不代表最好/);
        }
      }
    }catch(e){if(e.code==='ERR_ASSERTION'){detected=true;reason=e.message;}else throw e;}
    assert.deepEqual(x.errors,[]);report.negative.push({name:mut.name,detected,reason,importSucceeded:true,initializationSucceeded:true});await x.ctx.close();assert(detected,mut.name+' ineffective');console.log('DETECTED '+mut.name);
  }
  report.status='PASS';
}catch(e){report.status='FAIL';report.errors.push(e.stack);console.error(e);process.exitCode=1;}
finally{await browser.close();await new Promise(r=>server.close(r));report.end=new Date().toISOString();fs.writeFileSync(out+'/results.json',JSON.stringify(report,null,2));console.log(JSON.stringify({status:report.status,positive:report.positive.length,negative:report.negative.filter(x=>x.detected).length,errors:report.errors}));}
