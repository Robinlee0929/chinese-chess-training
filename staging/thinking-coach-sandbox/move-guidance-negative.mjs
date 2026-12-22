// Mutants stay in memory; an assertion about behavior (not import/init failure) must detect each.
import fs from 'node:fs';import assert from 'node:assert/strict';
import {createBrowserCoach} from '../thinking-coach-browser/browser-coach.mjs';import {lessonJSON} from './move-lessons.mjs';
const out=process.argv[2],source=fs.readFileSync(new URL('./move-guidance-model.mjs',import.meta.url),'utf8');
const positions=JSON.parse(fs.readFileSync(new URL('./positions.json',import.meta.url))),catalog=JSON.parse(lessonJSON);
const move={from:{r:7,c:0},to:{r:7,c:4}},input=(id='A',change=()=>{})=>{const o={sessionId:'negative-'+id,source:structuredClone(positions.find(x=>x.id===id).source)};change(o);return JSON.stringify(o);};
const v=s=>JSON.parse(s.view()),act=(s,type,extra={})=>s.act(JSON.stringify({type,token:v(s).token,...extra})),ask=(s,type='reference')=>s.requestMove(JSON.stringify({type,token:v(s).token})).then(JSON.parse);
const tests=[
  {name:'cross-source-session',patches:[["const known=lessons.some(e=>e.curriculumSourceKey===sourceHash&&e.sourceId===source.sourceId);","const known=true;"],["e.sourceId===source.sourceId&&e.curriculumSourceKey===sourceHash","e.sourceId===source.sourceId"]],oracle:'source'},
  {name:'wrong-history',patches:[["const known=lessons.some(e=>e.curriculumSourceKey===sourceHash&&e.sourceId===source.sourceId);","const known=true;"],["e.sourceId===source.sourceId&&e.curriculumSourceKey===sourceHash","e.sourceId===source.sourceId"],["e.curriculumHistoryRouteKey===hash({history:source.history,route:moves})","true"]],oracle:'history'},
  {name:'wrong-position-key',catalog:c=>c.entries[0].curriculumBoardSideKey='bad',patches:[["e.curriculumBoardSideKey===positionHash","true"]],oracle:'catalog-reject'},
  {name:'wrong-route',catalog:c=>c.entries[0].route=[move],patches:[["hash(e.route)===hash(moves)","true"]],oracle:'catalog-reject'},
  {name:'illegal-proposal',catalog:c=>c.entries[0].move.to={r:9,c:4},patches:[["run(moves.length?'play':'addCandidate',{move}); // Canonical legality", "run(moves.length?'play':'addCandidate',{move:{from:{r:7,c:0},to:{r:7,c:4}}}); // Canonical legality"]],oracle:'legal'},
  {name:'unverified-reason',catalog:c=>c.entries[0].lesson='CAPTURE_RECAPTURE',patches:[["if(!reasons[lesson]?.[0])fail('LESSON_EVIDENCE_MISMATCH');","if(false)fail('LESSON_EVIDENCE_MISMATCH');"]],oracle:'catalog-reject'},
  {name:'stale-results-accepted',patches:[["closed||g!==generation||t!==serial||hash(view().token)!==hash(v.token)","false"]],oracle:'stale'},
  {name:'foreign-session-token',patches:[["c.token.key!==v.token.key","false"]],oracle:'foreign'},
  {name:'out-of-order-accepted',patches:[["t!==serial","false"]],oracle:'order'},
  {name:'advice-commits-live-move',patches:[["serial++; // A request", "if(result.available)base.act(JSON.stringify({type:'move',token:v.token,move:result.move}));serial++; // A request"]],oracle:'no-move'},
  {name:'default-view-answer',patches:[["view:()=>base.view(),requestMove", "view:()=>JSON.stringify({...JSON.parse(base.view()),reference:lessons[0].move}),requestMove"]],oracle:'no-answer'},
  {name:'persistent-write',patches:[["const result=inspect(v,c.type);","localStorage.setItem('reference','unexpected');const result=inspect(v,c.type);"]],oracle:'storage'},
  {name:'getter-coercion',patches:[["if(typeof text!=='string'||text.length>4096)","if(typeof text!=='string')text=JSON.stringify(text);if(typeof text!=='string'||text.length>4096)"]],oracle:'getter'},
  {name:'false-best-claim',patches:[["quality:'NOT_PROVEN'","quality:'BEST_MOVE'"]],oracle:'quality'},
];
async function oracle(create,kind){let writes=0;globalThis.localStorage={setItem(){writes++;}};
  const s=create(input('A',o=>{if(kind==='source')o.source.sourceSessionId+='-different';if(kind==='history')o.source.history={kind:'partial',root:{board:o.source.board,sideToMove:o.source.sideToMove},moves:[]};}));
  act(s,'observe'); // Successful initialization is required outside any detection catch.
  const before=s.view();
  try{
    if(['source','history'].includes(kind))assert.equal((await ask(s)).available,false);
    else if(kind==='catalog-reject'){let rejected=false;try{rejected=!(await ask(s)).available;}catch(e){if(e.code==='LESSON_EVIDENCE_MISMATCH')rejected=true;else throw e;}assert(rejected,'unreliable catalog must not be disclosed');}
    else if(kind==='legal'){const r=await ask(s),probe=createBrowserCoach(input());probe.dispatch('{"op":"observe"}');let legal=true;try{probe.dispatch(JSON.stringify({op:'addCandidate',move:r.move}));}catch(e){if(e.code==='ILLEGAL_MOVE')legal=false;else throw e;}probe.destroy();assert(legal,'disclosed move must be legal');}
    else if(kind==='stale'){const p=ask(s);act(s,'reset');assert.equal((await p).accepted,false);}
    else if(kind==='foreign'){const other=create(input());act(other,'observe');let rejected=false;try{await s.requestMove(JSON.stringify({type:'reference',token:v(other).token}));}catch(e){if(e.code==='STALE_VIEW')rejected=true;else throw e;}other.destroy();assert(rejected);}
    else if(kind==='order'){const a=ask(s),b=ask(s);const first=await a;await b;assert.equal(first.accepted,false);}
    else if(kind==='getter'){let hooks=0;const bad={get type(){hooks++;return'reference';},token:v(s).token};try{await s.requestMove(bad);}catch{}assert.equal(hooks,0);}
    else{const r=await ask(s);assert(r.available);
      if(kind==='no-move')assert.equal(s.view(),before);
      if(kind==='no-answer')assert.equal(Object.hasOwn(v(s),'reference'),false);
      if(kind==='storage')assert.equal(writes,0);
      if(kind==='quality')assert.equal(r.quality,'NOT_PROVEN');
    }
  }finally{s.destroy();delete globalThis.localStorage;}
}
const report={status:'RUNNING',negative:[],atUTC:new Date().toISOString()};
try{for(const [i,t]of tests.entries()){
  let code=source;for(const[from,to]of t.patches){assert.equal(code.split(from).length-1,1,t.name+' exact injection');code=code.replace(from,to);}
  const c=structuredClone(catalog);t.catalog?.(c);code=code.replace("import { lessonJSON } from './move-lessons.mjs';",'const lessonJSON='+JSON.stringify(JSON.stringify(c))+';');
  code=code.replace(/from '(\.\.?\/[^']+)'/g,(_,p)=>'from '+JSON.stringify(new URL(p,import.meta.url).href));
  const mod=await import('data:text/javascript;base64,'+Buffer.from(code+'\n// mutant '+i).toString('base64'));
  // Demonstrate module and Session initialization before allowing only an assertion to count.
  const init=mod.createMoveGuidedSandbox(input());assert.equal(v(init).side,'red');init.destroy();let detected=false,reason='';
  try{await oracle(mod.createMoveGuidedSandbox,t.oracle);}catch(e){if(e.code==='ERR_ASSERTION'){detected=true;reason=e.message;}else throw e;}
  report.negative.push({name:t.name,importSucceeded:true,initializationSucceeded:true,detected,reason});assert(detected,t.name+' ineffective');console.log('DETECTED '+t.name);
}report.status='PASS';}catch(e){report.status='FAIL';report.error=e.stack;console.error(e);process.exitCode=1;}
fs.writeFileSync(out,JSON.stringify(report,null,2));console.log(JSON.stringify({status:report.status,effective:report.negative.filter(x=>x.detected).length}));
