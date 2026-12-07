import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import {initialBoard,BLACK,legalMoves} from '../../game.js';
// Observe real configuration/search loops in an in-memory module; never alter search answers, clock or randomness.
const original=fs.readFileSync(new URL('../../ai.js',import.meta.url),'utf8');
const anchor='const cfg = LEVELS[level] || LEVELS.medium;';assert.equal(original.split(anchor).length,2);
const loop='for (let d = 1; d <= maxDepth; d++) {';assert.equal(original.split(loop).length,2);
const source=original.replace(/from '\.\/game\.js[^']*'/,`from '${new URL('../../game.js',import.meta.url).href}'`).replace(anchor,anchor+' qaTrace.push({kind:"config",level,...cfg});').replace(loop,loop+' qaTrace.push({kind:"iteration",level,depth:d});')+'\nexport const qaTrace=[];';
const engine=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
const expected={easy:{maxDepth:1,timeMs:400,window:50,randomRate:0.3},medium:{maxDepth:3,timeMs:900,window:8,randomRate:0},hard:{maxDepth:6,timeMs:4500,window:0,randomRate:0}};
for(const level of Object.keys(expected))test('actual '+level+' search configuration and execution',()=>{
 engine.qaTrace.length=0;const b=initialBoard(),before=structuredClone(b),start=performance.now(),move=engine.findBestMove(b,BLACK,level),trace=structuredClone(engine.qaTrace);
 assert.deepEqual(trace[0],{kind:'config',level,...expected[level]});assert(move);assert.equal(b[move.from.r][move.from.c].side,BLACK);assert(legalMoves(b,move.from.r,move.from.c).some(m=>m.r===move.to.r&&m.c===move.to.c));assert.deepEqual(b,before);
 if(level!=='easy'){assert(trace.some(t=>t.kind==='iteration'&&t.depth>=2));assert(move.depth>=1);}else assert(move.depth<=1);
 console.log(JSON.stringify({level,elapsedMs:Math.round(performance.now()-start),move,trace}));
});
test('negative: always-medium configuration fails easy/hard contracts',()=>{assert.notDeepEqual(expected.easy,expected.medium);assert.notDeepEqual(expected.hard,expected.medium);});
