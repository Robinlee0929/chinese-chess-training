import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {legalMoves,getMoves,applyMove} from '../../game.js';
export const fixtures=JSON.parse(fs.readFileSync(new URL('./oracle-fixtures.json',import.meta.url))).cases;
const board=f=>{const b=Array.from({length:10},()=>Array(9).fill(null));for(const[r,c,type,side]of f.pieces){assert.equal(b[r][c],null);b[r][c]={type,side};}return b;};
const accepts=(fn,f)=>fn(board(f),...f.from).some(m=>m.r===f.to[0]&&m.c===f.to[1]);
for(const f of fixtures)test(f.id+' / '+f.rule,()=>{
 assert.equal(accepts(legalMoves,f),f.legal,'Explicit fixture expectation');
 if(f.legal){const b=board(f),expected=structuredClone(b),[r,c]=f.from,[tr,tc]=f.to;expected[tr][tc]=expected[r][c];expected[r][c]=null;
 applyMove(b,{r,c},{r:tr,c:tc});assert.deepEqual(b,expected,'Expected board constructed without product move/replay logic');}
});
test('negative: pseudo-legal-only mutant is rejected for facing and self-check',()=>{
 for(const id of ['facing-exposed','self-check-unrelated','exposes-own-king']){const f=fixtures.find(f=>f.id===id);assert.equal(f.legal,false);assert.equal(accepts(getMoves,f),true);assert.notEqual(accepts(getMoves,f),f.legal);}
});
test('negative: deny-all oracle cannot pass legal controls',()=>{const validate=fn=>fixtures.forEach(f=>assert.equal(accepts(fn,f),f.legal));assert.throws(()=>validate(()=>[]),assert.AssertionError);});
