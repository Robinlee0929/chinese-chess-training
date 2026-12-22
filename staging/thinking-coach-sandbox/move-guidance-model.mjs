import { createGuidedSandbox } from './guidance-model.mjs';
import { createBrowserCoach, fingerprintJSON } from '../thinking-coach-browser/browser-coach.mjs';
import { lessonJSON } from './move-lessons.mjs';

// Opt-in teaching projection. It cannot commit a move to the live sandbox.
// curriculum* keys use fingerprintJSON over the complete named inputs, not Core's
// normalized/history-bearing positionFingerprint. All keys and live identity must match.
export function createMoveGuidedSandbox(sourceText) {
  const base=createGuidedSandbox(sourceText); // Core validates primitive JSON before any access.
  const source=JSON.parse(sourceText).source, sourceHash=fingerprintJSON(JSON.stringify(source));
  const lessons=JSON.parse(lessonJSON).entries;
  let generation=0,serial=0,closed=false;
  const fail=code=>{throw Object.assign(new Error(code),{code});};
  const view=()=>JSON.parse(base.view());
  const route=v=>{const result=[];let n=v.visited.find(n=>n.selected);while(n){result.unshift(n.move);n=v.visited.find(x=>x.id===n.parentId);}return result;};
  const hash=x=>fingerprintJSON(JSON.stringify(x));
  function command(text) {
    if(typeof text!=='string'||text.length>4096)fail('JSON_TEXT_REQUIRED');
    fingerprintJSON(text); // Same strict JSON parser: depth, duplicates, forbidden keys, no hooks.
    const c=JSON.parse(text),v=view();
    if(closed||!c||Array.isArray(c)||Object.keys(c).sort().join()!=='token,type'
      ||!['reference','counterexample'].includes(c.type))fail('INVALID_COMMAND');
    if(!c.token||Object.keys(c.token).sort().join()!=='key,version'
      ||c.token.key!==v.token.key||c.token.version!==v.token.version)fail('STALE_VIEW');
    return {c,v};
  }
  function inspect(v,type) {
    if(v.teaching.stage==='observe')return {available:false,reason:'START_FIRST'};
    const moves=route(v),positionHash=hash({board:v.board,sideToMove:v.side});
    const known=lessons.some(e=>e.curriculumSourceKey===sourceHash&&e.sourceId===source.sourceId);
    if(!known)return {available:false,reason:'NO_RELIABLE_LESSON'};
    const probe=createBrowserCoach(sourceText),run=(op,x={})=>JSON.parse(probe.dispatch(JSON.stringify({op,...x})));
    try {
      run('observe');for(const[i,move]of moves.entries())run(i?'play':'addCandidate',{move});
      const state=run('snapshot'),b=state.branches[0],p=b?b.nodes.find(n=>n.id===b.cursor).position:state.source;
      if(hash({board:p.board,sideToMove:p.sideToMove})!==positionHash)fail('POSITION_MISMATCH');
      const before=moves.length?run('nodeFacts'):null;
      if(before?.terminal)return {available:false,reason:'TERMINAL_POSITION'};
      let move,lesson,id;
      if(type==='reference') {
        const row=lessons.find(e=>e.sourceId===source.sourceId&&e.curriculumSourceKey===sourceHash
          &&e.curriculumHistoryRouteKey===hash({history:source.history,route:moves})
          &&e.curriculumBoardSideKey===positionHash&&e.side===v.side&&e.ply===moves.length
          &&hash(e.route)===hash(moves));
        if(!row)return {available:false,reason:'NO_RELIABLE_LESSON'};
        ({move,lesson,id}=row);
      } else {
        if(!v.facts||v.facts.kind!=='CANONICAL_FACT'||v.facts.recapture!=='REFUTED'||!moves.length)
          return {available:false,reason:'CHECK_FIRST'};
        const target=moves.at(-1).to,c=run('coverage');
        move=[...c.explored,...c.unexplored].find(m=>m.to.r===target.r&&m.to.c===target.c);
        if(!move)fail('RECAPTURE_MISMATCH');lesson='RECAPTURE';id='verified-immediate-recapture';
      }
      run(moves.length?'play':'addCandidate',{move}); // Canonical legality, not a second engine.
      const facts=run('nodeFacts'),recapture=run('checkNoImmediateRecapture');
      const moved=v.board[move.from.r][move.from.c];
      const reasons={
        CHECK:[facts.checked,'這一步可以將軍。試走後，換你替對方找一個應付的方法。'],
        CAPTURE_RECAPTURE:[!!facts.capture&&recapture.verdict==='REFUTED','這一步會吃到棋子，也存在合法回吃。值得試著分別走雙方，看看會發生什麼。'],
        LEGAL_ROOK:[moved?.type==='R','這是車的一個合法走法。可以用它練習接著替對方找回應。'],
        ANSWER_CHECK:[before?.checked===true,'這一步符合棋規，可以應付眼前的將軍。接著換你替對方試走。'],
        RECAPTURE:[!!facts.capture&&moves.length>0&&move.to.r===moves.at(-1).to.r&&move.to.c===moves.at(-1).to.c,'對方有這個合法走法，可以吃回剛走的棋子。你可以自己試走看看。'],
      };
      if(!reasons[lesson]?.[0])fail('LESSON_EVIDENCE_MISMATCH');
      return {available:true,id,move,side:v.side,reason:reasons[lesson][1],kind:'CANONICAL_FACT',
        scope:'one-legal-move-only',quality:'NOT_PROVEN',continuationProved:false,
        binding:{curriculumSourceKey:sourceHash,curriculumBoardSideKey:positionHash,
          curriculumHistoryRouteKey:hash({history:source.history,route:moves}),ply:moves.length,
          context:v.guidance.context,token:v.token}};
    } finally { probe.destroy(); }
  }
  async function requestMove(text) {
    const {c,v}=command(text),g=generation,t=++serial;
    const result=inspect(v,c.type);
    await new Promise(resolve=>setTimeout(resolve,0));
    if(closed||g!==generation||t!==serial||hash(view().token)!==hash(v.token))
      return JSON.stringify({accepted:false,reason:'STALE_VIEW'});
    serial++; // A request is consumed once, including unavailable results.
    return JSON.stringify({accepted:true,...result,token:v.token});
  }
  const invalidate=()=>{generation++;serial++;};
  return Object.freeze({view:()=>base.view(),requestMove,
    act(text){const r=base.act(text);invalidate();return r;},
    guide(text){const r=base.guide(text);invalidate();return r;},
    check(text){invalidate();return base.check(text);},
    verifyPrediction(text){invalidate();return base.verifyPrediction(text);},
    destroy(){closed=true;invalidate();base.destroy();}});
}
