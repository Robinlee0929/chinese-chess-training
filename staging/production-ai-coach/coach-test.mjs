import test from 'node:test';
import assert from 'node:assert/strict';
import { initialBoard, applyMove, hashBoard } from '../../game.js?v=356f6af929';
import { replayGameTimeline } from '../../game-record.js?v=356f6af929';
import { makeRequest, validateRequest, parseWire, resultFacts, eligible, currentSource } from '../../ai-coach-contract.js';
import { createCoach } from '../../ai-coach-controller.js';

export function source(board=initialBoard(),side='red',moves=[]) {
  const session={id:'coach-test-session',createdAt:'2026-12-01T00:00:00.000Z',initialPosition:{board,sideToMove:side},
    mode:'medium',humanSide:moves.length%2?(side==='red'?'black':'red'):side,modeRevision:1};
  const snap=replayGameTimeline({id:session.id,createdAt:session.createdAt,initialPosition:session.initialPosition,mode:session.mode,moves},moves.length);
  return {available:true,normalScreen:true,blocked:false,busy:false,aiThinking:false,over:false,recordError:null,
    session,mode:session.mode,humanSide:session.humanSide,modeRevision:1,revision:0,board:structuredClone(snap.board),turn:snap.sideToMove,
    history:moves,positionHashes:[...snap.positionHashes],repetitionHistory:structuredClone(snap.repetitionHistory)};
}
export const move={from:{r:3,c:0},to:{r:4,c:0},depth:2};
export function reply(w,m=move,extra={}) {const q=typeof w==='string'?parseWire(w):w;return JSON.stringify({kind:q.kind,ticket:q.ticket,sourceKey:q.sourceKey,result:m,error:null,timeMs:25,...extra});}
export function harness(timeoutMs=6000){let s=source();const workers=[],renders=[];
  const coach=createCoach({read:()=>s,render:v=>renders.push(v),timeoutMs,workerFactory:()=>{
    const worker={wire:null,terminated:0,postMessage(w){this.wire=w;},terminate(){this.terminated++;}};workers.push(worker);return worker;
  }});return {coach,workers,renders,get s(){return s;},set s(x){s=x;},deliver:(i=workers.length-1,m=move)=>workers[i].onmessage?.({data:reply(workers[i].wire,m)})};}

test('request uses actual Session identity and replayed history; no record fabrication',()=>{const s=source(),q=validateRequest(makeRequest(s,'one'));assert.equal(q.source.timeline.id,s.session.id);assert.equal(q.sourceKey,JSON.stringify(q.source));assert.equal(q.source.repetition.length,1);assert.equal('recordId' in q,false);});
test('replaying a live midgame matches all historical keys without mutating source',()=>{const s=source(initialBoard(),'red',[{from:{r:3,c:0},to:{r:4,c:0}},{from:{r:6,c:0},to:{r:5,c:0}}]);const before=structuredClone(s);validateRequest(makeRequest(s,'middle'));assert.deepEqual(s,before);});
for(const field of ['repetitionHistory','positionHashes','board','turn'])test('rejects source/replay mismatch '+field,()=>{const s=source();if(field==='repetitionHistory')s[field][0].check=true;else if(field==='positionHashes')s[field][0]='wrong';else if(field==='board')s.board[3][0]=null;else {s.turn='black';s.humanSide='black';s.session.humanSide='black';}assert.throws(()=>makeRequest(s,'bad'));});
test('snapshot is detached from subsequent live writes',()=>{const s=source(),w=makeRequest(s,'one');s.board[3][0]=null;assert.equal(validateRequest(w).source.board[3][0].type,'P');});
test('source no longer current after history, revision, mode or board change',()=>{for(const change of [s=>s.revision++,s=>s.mode='hard',s=>s.board[3][0]=null,s=>s.repetitionHistory[0].check=true]){const s=source(),q=parseWire(makeRequest(s,'one'));change(s);assert.equal(currentSource(q,s),false);}});
for(const field of ['busy','aiThinking','over','blocked','recordError'])test('disabled while '+field,()=>{const s=source();s[field]=true;assert.equal(eligible(s),false);});
test('disabled for opponent, pvp and inconsistent player/session',()=>{for(const change of [s=>s.turn='black',s=>s.mode='pvp',s=>s.session.humanSide='black',s=>s.modeRevision++]){const s=source();change(s);assert.equal(eligible(s),false);}});
test('JSON boundary rejects Proxy/getter without triggering traps, large/deep data and extras',()=>{let traps=0;const p=new Proxy({},{get(){traps++;},ownKeys(){traps++;}});assert.throws(()=>parseWire(p));assert.equal(traps,0);assert.throws(()=>parseWire(' '.repeat(524289)));assert.throws(()=>parseWire('['.repeat(17)+'0'+']'.repeat(17)));const q=parseWire(makeRequest(source(),'x'));q.extra=1;assert.throws(()=>validateRequest(JSON.stringify(q)));});
test('finite facts are canonical and do not expose scores or unrequested replies',()=>{const s=source(),q=parseWire(makeRequest(s,'x')),before=structuredClone(s),r=resultFacts(q,reply(q));assert.equal(r.facts.legal,true);assert.equal(r.facts.check,false);assert.equal(r.facts.capture,false);assert.equal(r.evidence.kind,'ENGINE_SEARCH_EVIDENCE');assert.equal(r.evidence.bestProven,false);assert(!/score|bestMove|replies/.test(JSON.stringify(r)));assert.deepEqual(s,before);});
test('illegal and zero-completed-depth results rejected, no fallback',()=>{const q=parseWire(makeRequest(source(),'x'));for(const m of [{...move,to:{r:8,c:0}},{...move,depth:0},null])assert.throws(()=>resultFacts(q,reply(q,m)));});
test('mismatched ticket / source / kind / extra payload are rejected',()=>{const q=parseWire(makeRequest(source(),'x'));for(const extra of [{ticket:'y'},{sourceKey:'wrong'},{kind:'normal-game'},{unsafe:true}])assert.throws(()=>resultFacts(q,reply(q,move,extra)));});
test('only explicit request creates Worker; success never moves board',()=>{const h=harness(),before=structuredClone(h.s);h.coach.sync();assert.equal(h.workers.length,0);h.coach.request();h.deliver();assert.equal(h.coach.view().status,'ready');assert.deepEqual(h.s,before);assert.equal(h.workers[0].terminated,1);h.coach.clear();});
test('stale same-board Session reference cannot receive result',()=>{const h=harness();h.coach.request();h.s={...h.s,session:{...h.s.session}};h.deliver();assert.equal(h.coach.view().candidate,null);h.coach.clear();});
test('duplicate and late error cannot overwrite accepted result',()=>{const h=harness();h.coach.request();const w=h.workers[0],receive=w.onmessage,error=w.onerror;receive({data:reply(w.wire)});const before=h.coach.view();receive({data:reply(w.wire,null)});error({preventDefault(){}});assert.deepEqual(h.coach.view(),before);h.coach.clear();});
test('out of order request, cancel, reset and late failure do not cross generation',()=>{const h=harness();h.coach.request();const old=h.workers[0].onmessage;h.coach.request();old({data:reply(h.workers[0].wire)});assert.equal(h.coach.view().status,'loading');h.deliver();assert.equal(h.coach.view().status,'ready');const last=h.workers[1].onmessage;h.coach.clear();last?.({data:reply(h.workers[1].wire)});assert.equal(h.coach.view().candidate,null);});
test('pending request clears on revision, opponent turn, leave or modal',()=>{for(const change of [s=>s.revision++,s=>s.turn='black',s=>s.available=false,s=>s.blocked=true]){const h=harness();h.coach.request();change(h.s);h.coach.sync();assert.equal(h.coach.view().status,'idle');assert.equal(h.workers[0].terminated,1);}});
test('worker failure and no result show error with no default move',()=>{for(const mode of ['error','messageerror','empty','badJSON']){const h=harness();h.coach.request();const w=h.workers[0];if(mode==='error')w.onerror({});else if(mode==='messageerror')w.onmessageerror();else w.onmessage({data:mode==='empty'?reply(w.wire,null):'not JSON'});assert.equal(h.coach.view().status,'error');assert.equal(h.coach.view().candidate,null);h.coach.clear();}});
test('watchdog timeout retires Worker; late result rejected; retry works',async()=>{const h=harness(8);h.coach.request();const old=h.workers[0].onmessage;await new Promise(r=>setTimeout(r,25));assert.equal(h.coach.view().status,'error');old({data:reply(h.workers[0].wire)});assert.equal(h.coach.view().candidate,null);h.coach.request();h.deliver();assert.equal(h.coach.view().status,'ready');h.coach.clear();});
test('destroy rejects future requests and queued reply',()=>{const h=harness();h.coach.request();const old=h.workers[0].onmessage;h.coach.destroy();old({data:reply(h.workers[0].wire)});assert.equal(h.coach.view().candidate,null);assert.equal(h.coach.request(),false);});
test('capture and immediate legal recapture are facts, not a quality judgement',()=>{
 const b=Array.from({length:10},()=>Array(9).fill(null));for(const[r,c,type,side]of[[0,4,'K','red'],[9,4,'K','black'],[4,4,'P','red'],[3,0,'R','red'],[3,2,'P','black'],[3,5,'R','black']])b[r][c]={type,side};
 const q=parseWire(makeRequest(source(b),'facts')),r=resultFacts(q,reply(q,{from:{r:3,c:0},to:{r:3,c:2},depth:1}));assert.equal(r.facts.capture,true);assert.equal(r.facts.recapture,true);assert.equal(r.evidence.bestProven,false);
});
test('checkmate fact cannot imply an immediate recapture after terminal',()=>{
 const b=Array.from({length:10},()=>Array(9).fill(null));for(const[r,c,type,side]of[[0,4,'K','red'],[9,4,'K','black'],[2,3,'R','red'],[2,4,'P','black'],[9,0,'R','red'],[9,8,'R','red']])b[r][c]={type,side};
 const q=parseWire(makeRequest(source(b),'mate')),r=resultFacts(q,reply(q,{from:{r:2,c:3},to:{r:2,c:4},depth:1}));assert.equal(r.facts.check,true);assert.equal(r.facts.terminal,true);assert.equal(r.facts.recapture,false);assert.equal(r.facts.capture,true);
});
