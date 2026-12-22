import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import { childHint,childHintNext,childFactLines } from './child-presentation.mjs';
import { createSandbox } from './model.mjs';
const fixtures=JSON.parse(fs.readFileSync(new URL('../thinking-coach-core/fixtures.json',import.meta.url))).fixtures;
const stages=['observe','candidate','defense','variation','reflect'];
// Presentation-state matrix, not a claim that every terminal fixture can reach every stage.
for(const f of fixtures)for(const stage of stages)test(`${f.id} / ${stage}: one concrete reminder, actual side and separate next action`,()=>{
  for(const side of ['red','black'])for(const level of [1,2]){
    const reminder=childHint(stage,level,side),next=childHintNext(stage,side);
    assert(!/半回合|候選|變化|成立|最佳|安全|正在被攻擊|證據分類|CANONICAL|[0-9]列|[0-9]行/.test(reminder+next));
    assert.equal((reminder.match(/[。？]/g)||[]).length,1);assert(reminder.length<40);
    if(stage!=='reflect')assert(reminder.includes(side==='red'?'紅方':'黑方')||stage==='observe'&&level===2);
    if(stage==='observe')assert.equal(next,'回到棋盤後，按「開始試走」。');
    else if(stage==='reflect')assert.equal(next,'回到棋盤後，按「繼續試走」。');
    else assert.equal(next,`請在棋盤點一枚${side==='red'?'紅方':'黑方'}棋子。`);
  }
});
for(const f of fixtures)test(`${f.id}: rejected move atomic; child facts come only from accepted played position`,async()=>{
  const s=createSandbox(JSON.stringify({sessionId:'copy-'+f.id,source:f.source}));let v=JSON.parse(s.view());
  v=JSON.parse(s.act(JSON.stringify({type:'observe',token:v.token})));const original=s.view();
  assert.throws(()=>s.act(JSON.stringify({type:'move',token:v.token,move:f.illegal})));assert.equal(s.view(),original);
  v=JSON.parse(s.act(JSON.stringify({type:'move',token:v.token,move:f.candidate})));
  const result=JSON.parse(await s.check(JSON.stringify({type:'check',token:v.token})));assert(result.accepted);
  const lines=childFactLines(result.view.facts,result.view.side,result.view.canCheck);assert.equal(lines[0],'棋規：這一步符合棋規。');
  assert.equal(lines[1],result.view.facts.checked?'將軍：有形成將軍。':'將軍：沒有形成將軍。');
  assert.equal(lines[2],result.view.facts.capture?'吃子：有吃到棋子。':'吃子：沒有吃到棋子。');
  assert(!/候選|種立即|CANONICAL|ENGINE|UNPROVEN|最佳|比較安全|[0-9]列/.test(lines.join('')));
  if(f.id==='B'){assert(result.view.facts.capture);assert.equal(result.view.facts.recapture,'REFUTED');assert.match(lines[3],/黑方下一步可以/);}
  if(f.id==='D'){assert.equal(result.view.facts.terminal.reason,'checkmate');assert.match(lines[3],/沒有下一步可檢查/);assert(lines.includes('這個棋面已將死。'));}
  s.destroy();
});
const fact=()=>({kind:'CANONICAL_FACT',checked:false,capture:null,recapture:'SUPPORTED_FOR_NEXT_MOVE_ONLY',terminal:null});
test('unplayed or unproven input never becomes a legality claim',()=>{
  assert.throws(()=>childFactLines(fact(),'red',false),/UNVERIFIED/);
  for(const kind of ['UNPROVEN_HYPOTHESIS','ENGINE_SEARCH_EVIDENCE',undefined])assert.throws(()=>childFactLines({...fact(),kind},'red',true),/UNVERIFIED/);
});
test('unsupported fact values fail closed',()=>{
  for(const changed of[{checked:1},{capture:'unknown'},{recapture:'SAFE_FOREVER'},{recapture:'NOT_APPLICABLE_TERMINAL'}])assert.throws(()=>childFactLines({...fact(),...changed},'red',true),/UNVERIFIED/);
});
test('advanced counters, comparisons and answers are not read',()=>{
  const f=fact();for(const k of ['replyCount','explored','comparisons','legalReplies','bestMove'])Object.defineProperty(f,k,{get(){throw Error(k+' READ');}});
  assert.equal(childFactLines(f,'red',true).length,4);
});
test('negative recapture fact is limited to the next move, never safety or move quality',()=>{
  const lines=childFactLines(fact(),'black',true);assert.match(lines[3],/黑方下一步不能照棋規/);assert(!/安全|好棋|正確答案|以後|最佳/.test(lines.join('')));
});
test('recapture labels the current opponent side, including a black move followed by red',()=>{
  assert.match(childFactLines({...fact(),recapture:'REFUTED'},'red',true)[3],/紅方下一步可以/);
  assert.match(childFactLines({...fact(),recapture:'REFUTED'},'black',true)[3],/黑方下一步可以/);
});
test('unsupported stage/side/level cannot fabricate guidance',()=>{
  assert.throws(()=>childHintNext('solved','red'));assert.throws(()=>childHint('observe',1,'blue'));assert.throws(()=>childHint('observe',3,'red'));assert.throws(()=>childFactLines(fact(),'blue',true));
});
