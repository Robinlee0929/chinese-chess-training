// Separate executable review: compare every baseline file with cache URLs removed,
// then check state-machine invariants on reproducible, generated event traces.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { advance, dailyPlan, emptySchedule, recordFor, validateSchedule } from '../../puzzle-schedule.js';
import { puzzle } from './fixture.mjs';
const base = 'd08fbdc609700e37614ea8918fbac12c2261abb2';
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trimEnd();
const strip = source => source.replaceAll(/(\.js|\.css)\?v=[0-9a-f]{10}/g, '$1');
const changed = git('diff', '--name-only', '--diff-filter=MD', base).split('\n');
const functional = changed.filter(name => strip(readFileSync(name, 'utf8').trimEnd()) !== strip(git('show', base + ':' + name)));
assert.deepEqual(functional, ['css/style.css','index.html','main.js']);
const puzzles = Array.from({ length: 16 }, (_, n) => ({ ...puzzle(String(n)), createdAt: '2025-01-01T00:00:00.000Z' }));
let state = emptySchedule();
let ms = Date.parse('2026-01-01T12:00:00.000Z');
let seed = 759;
const random = max => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) % max);
const cases = 1800;
for (let sequence = 1; sequence <= cases; sequence++) {
  ms += random(48 * 60) * 60000;
  const p = puzzles[random(101) % puzzles.length];
  const r = recordFor(state, p);
  const at = new Date(ms).toISOString();
  const outcome = random(11) === 0 ? 'abandoned' : 'completed';
  const mistakes = Number(random(7) === 0), hints = Number(random(5) === 0);
  const event = { sequence, attemptId: crypto.randomUUID(), attempt: {
    puzzleId: p.id, startedAt: at, endedAt: at, outcome, mistakes, hintRequests: hints, maxHintLevel: hints,
  } };
  const before = JSON.stringify(state);
  const next = validateSchedule(advance(state, p, event));
  assert.equal(JSON.stringify(state), before);
  const n = recordFor(next, p);
  if (outcome === 'abandoned') assert.deepEqual([n.stage,n.dueAt], [r.stage,r.dueAt]);
  else if (mistakes || hints) assert.equal(n.stage, 0);
  else if (r.dueAt > at || r.stage === 6) assert.equal(n.stage, r.stage);
  else assert.equal(n.stage, r.stage + 1);
  assert.equal(n.completed, r.completed + Number(outcome === 'completed'));
  assert.deepEqual(advance(next, p, event), next);
  const plan = dailyPlan(next, puzzles.slice(1), at);
  const ids = plan.queue.map(item => item.puzzle.id);
  assert(!ids.includes('0') && new Set(ids).size === ids.length);
  assert(plan.queue.filter(item => item.fresh).length <= 3);
  assert(plan.queue.length <= 10);
  state = next;
}
console.log(JSON.stringify({ status: 'PASS', base, functional, cacheOnly: changed.length - functional.length, cases }));
