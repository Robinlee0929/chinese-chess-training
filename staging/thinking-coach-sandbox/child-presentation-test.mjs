import test from 'node:test';
import assert from 'node:assert/strict';
import { childPresentation, childHint } from './child-presentation.mjs';

const state = (stage, extra={}) => ({stage,side:'red',depth:0,hasBranch:false,...extra});
test('the five engine stages remain a three-step presentation, not another game state',()=>{
  assert.deepEqual(['observe','candidate','defense','variation','reflect'].map(stage=>childPresentation(state(stage)).step),[1,2,3,3,3]);
});
test('turn label follows the validated current side, not an assumption about the child',()=>{
  for(const stage of ['observe','candidate','defense','variation','reflect']){
    assert.equal(childPresentation(state(stage)).turn,'輪到紅方');
    assert.equal(childPresentation(state(stage,{side:'black'})).turn,'輪到黑方');
  }
});
test('candidate and first defense do not issue an automatic move action',()=>{
  assert.equal(childPresentation(state('candidate')).action,null);
  assert.equal(childPresentation(state('defense',{depth:1,hasBranch:true})).action,null);
});
test('reflection is oral and returning to a branch is a presentation intent only',()=>{
  const p=childPresentation(state('reflect',{depth:3,hasBranch:true}));
  assert.equal(p.action,'continue');assert.equal(p.textRequired,false);assert.equal(p.quality,'NOT_PROVEN');
});
test('three or more plies do not create a calculation-depth cap or correctness score',()=>{
  for(const depth of [2,3,5,40,127]){
    const p=childPresentation(state('variation',{depth,hasBranch:true}));
    assert.equal(p.action,'reflect');assert.equal(p.textRequired,false);
    assert.deepEqual(Object.keys(p).sort(),['action','actionLabel','quality','question','step','textRequired','turn']);
  }
});
test('presentation never reads board or analysis objects or returns any answer coordinates',()=>{
  const input=state('observe');Object.defineProperty(input,'board',{get(){throw Error('BOARD_READ');}});
  Object.defineProperty(input,'analysis',{get(){throw Error('ANALYSIS_READ');}});
  const p=childPresentation(input);assert(Object.isFrozen(p));
  assert(!/from|to|legalMoves|legalReplies|bestMove|score|sourceFingerprint/.test(JSON.stringify(p)));
});
test('all prompts are fixed questions and leave move quality unproved',()=>{
  for(const stage of ['observe','candidate','defense','variation','reflect']){
    const p=childPresentation(state(stage));
    assert(p.question.includes('？'));assert.equal(p.quality,'NOT_PROVEN');assert.equal(p.textRequired,false);
  }
});
test('unsupported UI state is rejected instead of fabricating a chess conclusion',()=>{
  for(const extra of [{stage:'solved'},{side:'blue'},{depth:-1},{depth:1.5},{hasBranch:'yes'}])
    assert.throws(()=>childPresentation({...state('observe'),...extra}),/INVALID_PRESENTATION/);
});
test('child hints work orally without requiring hidden notes or forecast controls',()=>{
  for(const stage of ['observe','candidate','defense','variation','reflect'])for(const level of [1,2]){
    const hint=childHint(stage,level);assert(hint.length>8);assert(!/筆記|記下|寫下|標記|最佳|[0-9]列|[0-9]行/.test(hint));
  }
  assert.throws(()=>childHint('solved',1),/INVALID_CHILD_HINT/);
  assert.throws(()=>childHint('observe',3),/INVALID_CHILD_HINT/);
});
