import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {createMoveGuidedSandbox as create} from './move-guidance-model.mjs';
import {createBrowserCoach} from '../thinking-coach-browser/browser-coach.mjs';
import {childNextOperation,childFactStory} from './child-presentation.mjs';
const positions=JSON.parse(fs.readFileSync(new URL('./positions.json',import.meta.url)));
const m=(r,c,tr,tc)=>({from:{r,c},to:{r:tr,c:tc}});
const moves={A:m(7,0,7,4),B:m(4,0,6,0),C:m(2,0,2,4),D:m(8,0,8,4)};
const input=(id,session='test-'+id)=>JSON.stringify({sessionId:session,source:positions.find(p=>p.id===id).source});
const v=s=>JSON.parse(s.view()),act=(s,type,extra={})=>JSON.parse(s.act(JSON.stringify({type,token:v(s).token,...extra})));
const ask=(s,type='reference')=>s.requestMove(JSON.stringify({type,token:v(s).token})).then(JSON.parse);
for(const id of ['A','B','C','D']) {
  test(id+': opt-in reference exact binding, canonical legality, no live mutation',async()=>{
    const s=create(input(id));assert(!(await ask(s)).available);act(s,'observe');const before=s.view();
    const r=await ask(s);assert(r.accepted&&r.available);assert.deepEqual(r.move,moves[id]);assert.equal(s.view(),before);
    assert.equal(r.kind,'CANONICAL_FACT');assert.equal(r.quality,'NOT_PROVEN');assert.equal(r.continuationProved,false);
    assert.equal(r.binding.context.session,v(s).token.key);assert.equal(r.binding.ply,0);
    const probe=createBrowserCoach(input(id));probe.dispatch('{"op":"observe"}');probe.dispatch(JSON.stringify({op:'addCandidate',move:r.move}));
    const facts=JSON.parse(probe.dispatch('{"op":"nodeFacts"}'));assert(facts.legal);
    if(id==='A'||id==='D')assert(facts.checked);if(id==='D')assert.equal(facts.terminal,null); // Deliberately not the fixture's mate answer.
    if(id==='B')assert(facts.capture);assert(!/最佳|最好|唯一|必勝/.test(r.reason));
    act(s,'move',{move:r.move});assert.equal(v(s).branches.length,1);probe.destroy();s.destroy();
  });
  test(id+': same board with different source Session or history has no curriculum',async()=>{
    for(const kind of ['session','history']){const data=JSON.parse(input(id));if(kind==='session')data.source.sourceSessionId+='-other';
      else data.source.history={kind:'partial',root:{board:data.source.board,sideToMove:data.source.sideToMove},moves:[]};
      const s=create(JSON.stringify(data));act(s,'observe');const before=s.view();const r=await ask(s);assert.equal(r.available,false);assert.equal(s.view(),before);s.destroy();}
  });
}
test('A and B authored defenses require exact one-ply history',async()=>{
  for(const [id,expected]of [['A',m(8,0,8,4)],['B',m(6,3,6,0)]]){const s=create(input(id));act(s,'observe');act(s,'move',{move:moves[id]});const r=await ask(s);assert.deepEqual(r.move,expected);assert.equal(r.side,'black');assert.equal(r.binding.ply,1);act(s,'move',{move:r.move});assert.equal((await ask(s)).available,false);s.destroy();}
});
test('B voluntary verified counterexample targets exactly the last moved piece',async()=>{
  const s=create(input('B'));act(s,'observe');act(s,'move',{move:moves.B});assert.equal((await ask(s,'counterexample')).available,false);
  await s.check(JSON.stringify({type:'check',token:v(s).token}));const before=s.view();const r=await ask(s,'counterexample');
  assert.deepEqual(r.move,m(6,3,6,0));assert.equal(s.view(),before);assert.equal(r.quality,'NOT_PROVEN');s.destroy();
});
test('unknown legal continuation never gets invented advice',async()=>{
  const s=create(input('B'));act(s,'observe');act(s,'move',{move:m(4,0,5,0)});assert.equal((await ask(s)).available,false);s.destroy();
});
for(const type of ['undo','root','reset','branch','node','reflect','clearFacts'])test('pending advice rejected after '+type,async()=>{
  const s=create(input('B'));act(s,'observe');act(s,'move',{move:moves.B});const before=v(s),pending=ask(s);
  act(s,type,['branch','node'].includes(type)?{id:type==='branch'?before.selectedId:before.visited[0].id}:{});
  assert.equal((await pending).accepted,false);s.destroy();
});
test('draft and mode fence invalidate pending advice but preserve written data',async()=>{
  const s=create(input('A'));act(s,'observe');const pending=ask(s);s.guide(JSON.stringify({type:'draft',token:v(s).token,text:'我的想法'}));
  assert.equal((await pending).accepted,false);assert.equal(v(s).guidance.text,'我的想法');const pending2=ask(s);act(s,'clearFacts');assert.equal((await pending2).accepted,false);assert.equal(v(s).guidance.text,'我的想法');s.destroy();
});
test('cross-session token, duplicate/unknown/deep JSON and hostile objects rejected without hooks',async()=>{
  const a=create(input('A')),b=create(input('A'));act(a,'observe');act(b,'observe');let traps=0;
  const hostile=new Proxy({},{get(){traps++;throw Error('HOOK');},ownKeys(){traps++;throw Error('HOOK');}});
  for(const x of [hostile,{get token(){traps++;return 1;}},null])await assert.rejects(a.requestMove(x));assert.equal(traps,0);
  await assert.rejects(a.requestMove(JSON.stringify({type:'reference',token:v(b).token})),/STALE/);
  for(const text of ['{"type":"reference","type":"reference","token":{}}','{"__proto__":{}}','['.repeat(20)+'0'+']'.repeat(20),JSON.stringify({type:'reference',token:v(a).token,move:moves.A})])await assert.rejects(a.requestMove(text));
  a.destroy();b.destroy();
});
test('newer request wins; old and destroyed requests never settle',async()=>{
  const s=create(input('A'));act(s,'observe');const one=ask(s),two=ask(s);assert.equal((await one).accepted,false);assert.equal((await two).accepted,true);
  const pending=ask(s);s.destroy();assert.equal((await pending).accepted,false);
});
test('cross-kind checks invalidate old advice and late advice does not alter checked facts',async()=>{
  const s=create(input('B'));act(s,'observe');act(s,'move',{move:moves.B});const pending=ask(s),check=s.check(JSON.stringify({type:'check',token:v(s).token}));
  assert.equal((await pending).accepted,false);assert(JSON.parse(await check).accepted);assert.equal(v(s).facts.recapture,'REFUTED');s.destroy();
});
test('view, source, notes and route identity remain isolated',async()=>{
  const original=input('A'),s=create(original);act(s,'observe');act(s,'move',{move:moves.A});const before=s.view(),r=await ask(s);
  r.move.from.r=0;r.binding.token.key='bad';assert.equal(s.view(),before);assert.equal(input('A'),original);
  assert(!/sourceFingerprint|positionFingerprint|one-legal-move|reference|lesson/.test(s.view()));s.destroy();
});
test('five stages and both sides give an explicit next operation; selection names destination',()=>{
  for(const side of ['red','black'])for(const stage of ['observe','candidate','defense','variation','reflect']){
    const text=childNextOperation(stage,side);assert(/請按|請點/.test(text));if(!['observe','reflect'].includes(stage)){assert(text.includes(side==='red'?'紅方':'黑方'));assert(text.includes('再點'));}
  }
  assert.match(childNextOperation('defense','black',true),/已選好黑方.*點想走到.*Esc/);
  assert.match(childNextOperation('reflect','black',false,true),/悔棋.*回到起點/);
});
test('capture and recapture story uses verified facts, not a value judgment',async()=>{
  const s=create(input('B'));act(s,'observe');act(s,'move',{move:moves.B});await s.check(JSON.stringify({type:'check',token:v(s).token}));
  const text=childFactStory(v(s).facts,v(s).side,true).join('');assert.match(text,/吃到一枚棋子，但對方下一步可能吃回/);assert(!/好棋|壞棋|安全|最佳|錯誤/.test(text));
  assert.throws(()=>childFactStory({...v(s).facts,kind:'UNPROVEN_HYPOTHESIS'},'black',true));s.destroy();
});
