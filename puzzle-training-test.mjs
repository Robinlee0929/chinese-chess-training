import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { puzzle } from './tools/training/fixture.mjs';
import * as core from './puzzle-schedule.js';
import { createTrainingStore, JOURNAL_KEY, SCHEDULE_KEY } from './puzzle-training-store.js';
import { createPracticeAnalyticsStore, PRACTICE_ANALYTICS_KEY } from './puzzle-analytics.js';
import { createPuzzleStore, PUZZLE_STORAGE_KEY } from './puzzle-store.js';

const epoch = '2026-01-01T12:00:00.000Z';
const day = 86400000;
const at = (offset = 0) => new Date(Date.parse(epoch) + offset).toISOString();
const saved = (id = 'a') => ({ ...puzzle(id), createdAt: epoch });
const a = saved();
function event(sequence, ms = 0, changes = {}, p = a) {
  return { sequence, attemptId: crypto.randomUUID(), createdAt: p.createdAt, content: core.contentOf(p),
    attempt: { puzzleId: p.id, startedAt: at(ms), endedAt: at(ms), outcome: 'completed', mistakes: 0,
      hintRequests: 0, maxHintLevel: 0, ...changes } };
}
const hinted = { hintRequests: 2, maxHintLevel: 2 };
const wrong = { mistakes: 1 };
const first = () => core.advance(core.emptySchedule(), a, event(1));
const get = state => core.recordFor(core.validateSchedule(state), a);

test('training: full delayed ladder, late lapse, ten minute cooldown and recovery', () => {
  let s = core.emptySchedule(), t = 0;
  for (const [i, n] of [1, 3, 7, 14, 30, null].entries()) {
    s = core.advance(s, a, event(i + 1, t));
    const r = get(s);
    assert.equal(r.stage, i + 1);
    if (n) {
      const due = new Date(at(t));
      due.setDate(due.getDate() + n);
      assert.equal(r.dueAt, due.toISOString());
      t = due.getTime() - Date.parse(epoch);
    } else assert.equal(r.dueAt, null);
  }
  assert.equal(core.dailyPlan(s, [a], at(t)).mastered, 1);
  s = core.advance(s, a, event(7, t, { ...wrong, ...hinted }));
  assert.equal(get(s).lastOutcome, 'MISTAKE_COMPLETION');
  assert.equal(get(s).stage, 0);
  assert.equal(get(s).dueAt, at(t + 600000));
  s = core.advance(s, a, event(8, t + 599999));
  assert.equal(get(s).stage, 0);
  assert.equal(core.dailyPlan(s, [a], at(t + 600000)).book.length, 1);
  s = core.advance(s, a, event(9, t + 600000));
  assert.equal(get(s).stage, 1);
  assert.equal(get(s).recovered, 1);
  assert.equal(get(s).passed, 5);
});

test('training: unique receipt, same-day and just-before-due repeats cannot advance', () => {
  const e = event(1);
  let s = core.advance(core.emptySchedule(), a, e);
  assert.equal(core.advance(s, a, e), s);
  for (const [i, ms] of [0, 1, day - 1].entries()) s = core.advance(s, a, event(2 + i, ms));
  assert.equal(get(s).stage, 1);
  assert.equal(get(s).dueAt, at(day));
  assert.equal(core.advance(s, a, e), s);
  assert.equal(get(s).completed, 4);
});

test('training: abandonment retains eligibility, hint resets, supported denominators only', () => {
  let s = core.advance(first(), a, event(2, day, { outcome: 'abandoned', ...hinted }));
  assert.equal(get(s).dueAt, at(day));
  assert.equal(get(s).stage, 1);
  assert.equal(core.dailyPlan(s, [a], at(day)).queue.length, 1);
  s = core.advance(s, a, event(3, day, hinted));
  assert.equal(get(s).lastOutcome, 'ASSISTED_COMPLETION');
  assert.equal(get(s).stage, 0);
  assert.equal(get(s).dueAt, at(2 * day));
  assert.deepEqual(core.summary(core.dailyPlan(s, [a], at(day)).items),
    { clean: '50%（1/2）', delayed: '0%（0/1）', hints: 4, recovered: 0 });
  assert.equal(core.summary([]).clean, '尚無足夠紀錄');
});

test('training: local midnight, timezone change and DST preserve the UTC due instant', () => {
  const prior = process.env.TZ;
  try {
    process.env.TZ = 'America/New_York';
    const t = Date.parse('2026-03-07T17:00:00.000Z') - Date.parse(epoch);
    const s = core.advance(core.emptySchedule(), a, event(1, t));
    assert.equal(get(s).dueAt, '2026-03-08T16:00:00.000Z');
    assert.equal(core.dailyPlan(s, [a], '2026-03-08T04:59:59.999Z').done, 1);
    assert.equal(core.dailyPlan(s, [a], '2026-03-08T05:00:00.000Z').done, 0);
    process.env.TZ = 'Asia/Taipei';
    assert.equal(core.dailyPlan(s, [a], '2026-03-08T15:59:59.999Z').queue.length, 0);
    assert.equal(core.dailyPlan(s, [a], '2026-03-08T16:00:00.000Z').queue.length, 1);
  } finally {
    if (prior === undefined) delete process.env.TZ;
    else process.env.TZ = prior;
  }
});

test('training: ordered daily limits, overflow, deletion, manual inclusion and ID reuse', () => {
  const b = saved('b'), rest = Array.from({ length: 12 }, (_, i) => saved('x' + i));
  const all = [a, b, ...rest];
  let s = core.advance(first(), b, event(2, 0, wrong, b));
  const plan = core.dailyPlan(s, all, at(day));
  assert.deepEqual(plan.queue.map(i => i.puzzle.id), ['b', 'a', 'x0', 'x1', 'x2']);
  assert.equal(core.dailyPlan({ ...s, limit: 1, newLimit: 0 }, all, at(day)).due.length, 2);
  assert.equal(core.dailyPlan(s, [a], at(day)).book.length, 0);
  assert.equal(core.dailyPlan(s, [], at(day)).queue.length, 0);
  assert.equal(core.recordFor(s, { ...a, createdAt: at(1) }).stage, 0);
  assert.equal(core.recordFor(s, { ...a, sideToMove: 'black' }).stage, 0);
  assert.equal(core.recordFor(s, { ...a, tags: ['test'] }).stage, 1);
  s = core.toggleBook(s, a, at(5));
  assert.equal(get(s).dueAt, at(day));
  assert.equal(get(core.toggleBook(s, a, at(5))).stage, 1);
  for (const p of rest) s = core.toggleBook(s, p, at(1));
  assert.equal(core.dailyPlan(s, all, at(day)).queue.length, 5);
  for (const p of rest) s = core.advance(s, p, event(s.sequence + 1, 2, wrong, p));
  assert.equal(core.dailyPlan(s, all, at(day)).queue.length, 10);
  assert.equal(core.dailyPlan(s, all, at(day)).due.length, 14);
});

test('training: backup preview is pure, conflict, absent and mismatch cases, reject entire malformed input', () => {
  const b = saved('b'), c = saved('c');
  const s = first(), prior = structuredClone(s);
  const backup = core.portable(core.toggleBook(core.toggleBook(s, b, epoch), c, epoch), [a,b,c]);
  const p = core.previewRestore(s, [a, { ...b, sideToMove: 'black' }], backup);
  assert.deepEqual([p.matched, p.conflicts, p.missing, p.changed], [1,1,1,1]);
  assert.equal(p.next.sequence, s.sequence);
  assert.equal(get(core.previewRestore(core.emptySchedule(), [a], backup).next).stage, 1);
  for (const change of [{ stage: 6 }, { dueAt: '2026-02-31' }, { dueAt: at(31 * day) }, { clean: 4 }, { extra: 1 },
    { lastAttemptId: 'x' }, { content: 42 }, { inBook: 1 }]) {
    const bad = structuredClone(backup);
    Object.assign(bad.records[change.dueAt === at(31 * day) ? 0 : 2], change);
    assert.throws(() => core.previewRestore(s, [a], bad));
  }
  assert.throws(() => core.previewRestore(s, [a], { ...backup, version: 2 }));
  assert.throws(() => core.previewRestore(s, [a], { ...backup, records: [...backup.records, backup.records[0]] }));
  assert.deepEqual(s, prior);
});

async function harness() {
  const map = new Map();
  let fail, held = false, tick = 0;
  let interleave;
  const legacy = { getItem: k => map.get(k) ?? null, setItem: (k, v) => map.set(k, v) };
  const storage = {
    getItem: legacy.getItem,
    setItem(k, v) {
      if (k === fail) throw Error('quota');
      if (k === interleave?.key) {
        const inject = interleave.action;
        interleave = null;
        inject(legacy);
      }
      map.set(k, v);
    },
    removeItem(k) { if (fail === 'cleanup') throw Error('cleanup'); map.delete(k); },
  };
  const locks = { async request(name, options, fn) {
    if (held) return fn(null);
    held = true;
    try { return await fn({ name }); } finally { held = false; }
  } };
  const create = () => createTrainingStore({ storage, locks, now: () => at(tick) });
  const store = create();
  await store.acquire();
  store.puzzles.importPuzzles([puzzle()]);
  function begin() {
    store.puzzles.markPracticeStarted(a.id);
    return { ...event(0, tick++), ...store.begin(a.id) };
  }
  return { store, map, create, begin, failAt(k) { fail = k; },
    race(key, action) { interleave = { key, action }; } };
}

for (const key of [JOURNAL_KEY, PRACTICE_ANALYTICS_KEY, PUZZLE_STORAGE_KEY, SCHEDULE_KEY, 'cleanup']) {
  test('training: fault and exact recovery at ' + key, async () => {
    const h = await harness();
    const e = h.begin();
    h.failAt(key);
    assert.throws(() => h.store.finish(e));
    h.failAt(null);
    h.store.close();
    await Promise.resolve();
    const next = h.create();
    await next.acquire();
    if (key === JOURNAL_KEY) {
      assert.equal(next.analytics.getPuzzleAnalytics('a'), null);
      next.finish(e);
    } else {
      assert.equal(next.pending(), true);
      assert.equal(next.recover().stage, 1);
    }
    assert.equal(next.recover(), null);
    assert.equal(next.finish(e), null);
    assert.equal(next.puzzles.getPuzzle('a').completedCount, 1);
    assert.equal(next.analytics.getPuzzleAnalytics('a').aggregate.attemptCount, 1);
    assert.equal(get(next.read()).stage, 1);
  });
}

test('training: concurrent writer, legacy divergence and corrupted schedule stop writes', async () => {
  const h = await harness();
  await assert.rejects(h.create().acquire());
  const e = h.begin();
  h.map.set(PRACTICE_ANALYTICS_KEY, '{"version":1,"puzzles":[]}');
  assert.throws(() => h.store.finish(e));
  assert.equal(h.store.pending(), false);
  h.map.set(SCHEDULE_KEY, '{');
  assert.throws(() => h.store.read());
  assert.throws(() => h.store.save(first()));
  assert.equal(h.map.get(SCHEDULE_KEY), '{');
});

test('training: legacy summaries do not seed mastery and truncating to ten does not lose receipts', async () => {
  const h = await harness();
  const old = h.begin();
  h.store.analytics.recordAttempt(old.attempt);
  assert.equal(get(h.store.read()).stage, 0);
  assert.equal(h.store.read().records.length, 0);
  for (let i = 0; i < 12; i++) h.store.finish(h.begin());
  assert.equal(h.store.finish(old), null);
  const entry = h.store.analytics.getPuzzleAnalytics('a');
  assert.equal(entry.recentAttempts.length, 10);
  assert.equal(entry.aggregate.attemptCount, 13);
  assert.equal(get(h.store.read()).completed, 12);
  assert.equal(get(h.store.read()).stage, 1);
});

test('training: historical completions are unplanned, not fresh or mastered', () => {
  const p = core.dailyPlan(core.emptySchedule(), [{ ...a, practiceCount: 20, completedCount: 18 }], epoch);
  assert.deepEqual([p.mastered,p.unplanned.length,p.fresh.length,p.queue.length], [0,1,0,1]);
  assert.equal(p.items[0].record.dueAt, null);
});

test('training: changed snapshot or malformed pending record cannot overwrite successful writes', async () => {
  const h = await harness();
  const e = h.begin();
  h.failAt(SCHEDULE_KEY);
  assert.throws(() => h.store.finish(e));
  const raw = h.map.get(PRACTICE_ANALYTICS_KEY);
  h.store.close();
  await Promise.resolve();
  h.map.set(JOURNAL_KEY, '{"version":2}');
  const next = h.create();
  await next.acquire();
  assert.throws(() => next.recover());
  assert.throws(() => next.save(core.emptySchedule()));
  assert.equal(h.map.get(PRACTICE_ANALYTICS_KEY), raw);
  assert.equal(h.map.get(JOURNAL_KEY), '{"version":2}');
});

async function handoff(h, id = 'b', partial = false, time = 0) {
  if (id !== 'a') h.store.puzzles.importPuzzles([puzzle(id)]);
  const first = h.begin();
  h.failAt(JOURNAL_KEY);
  assert.throws(() => h.store.finish(first), /quota/);
  assert(!h.store.pending());
  assert.throws(() => h.store.puzzles.deletePuzzle('a'));
  h.failAt(null);
  h.store.close();
  await Promise.resolve();
  const other = h.create();
  await other.acquire();
  other.puzzles.markPracticeStarted(id);
  const second = { ...other.begin(id), attempt: { ...event(0, time).attempt, puzzleId: id } };
  assert.equal(first.sequence, second.sequence);
  assert.notEqual(first.attemptId, second.attemptId);
  if (partial) {
    h.failAt(SCHEDULE_KEY);
    assert.throws(() => other.finish(second));
    h.failAt(null);
    assert.equal(other.pendingId(), second.attemptId);
  } else assert.equal(other.finish(second).lastAttemptId, second.attemptId);
  other.close();
  await Promise.resolve();
  await h.store.acquire();
  return { first, second };
}

for (const partial of [false, true]) {
  test('training: lock handoff with distinct UUIDs and ' + (partial ? 'foreign journal' : 'occupied sequence'), async () => {
    const h = await harness();
    const { first, second } = await handoff(h, 'b', partial);
    const result = h.store.retry(first);
    assert.equal(result.lastAttemptId, first.attemptId);
    assert.equal(h.store.retry(first).lastAttemptId, first.attemptId);
    assert.equal(h.store.finish(first), null);
    assert.equal(h.store.finish(second), null);
    assert.equal(h.store.read().sequence, 2);
    assert(!h.store.pending());
    for (const { attemptId, attempt: { puzzleId } } of [first, second]) {
      assert.equal(h.store.analytics.getPuzzleAnalytics(puzzleId).aggregate.attemptCount, 1);
      assert.equal(h.store.puzzles.getPuzzle(puzzleId).completedCount, 1);
      const record = h.store.read().records.find(r => r.puzzleId === puzzleId);
      assert.equal(record.completed, 1);
      assert.equal(record.lastAttemptId, attemptId);
    }
  });
}
test('training: same puzzle and timestamp, distinct attempts survive handoff exactly once', async () => {
  const h = await harness();
  const { first, second } = await handoff(h, 'a');
  assert.equal(h.store.retry(first).lastAttemptId, first.attemptId);
  assert.equal(h.store.finish(second), null);
  assert.equal(h.store.finish(first), null);
  assert.equal(h.store.analytics.getPuzzleAnalytics('a').aggregate.attemptCount, 2);
  assert.equal(h.store.puzzles.getPuzzle('a').completedCount, 2);
  assert.equal(get(h.store.read()).completed, 2);
  assert.equal(get(h.store.read()).stage, 1);
});
test('training: older same-puzzle event cannot reverse a later review', async () => {
  const h = await harness();
  const { first } = await handoff(h, 'a', false, day);
  const before = [...h.map];
  assert.throws(() => h.store.retry(first));
  assert.deepEqual([...h.map], before);
});
test('training: quota before journal, no phantom completion after reload, original payload immutable', async () => {
  const h = await harness();
  const e = h.begin();
  h.failAt(JOURNAL_KEY);
  assert.throws(() => h.store.finish(e), /quota/);
  h.failAt(null);
  const raw = [...h.map];
  assert.throws(() => h.store.retry({ ...e, attempt: { ...e.attempt, mistakes: 2 } }));
  assert.deepEqual([...h.map], raw);
  h.store.close();
  await Promise.resolve();
  const reload = h.create();
  await reload.acquire();
  assert.equal(reload.retry(), null);
  assert.equal(reload.analytics.getPuzzleAnalytics('a'), null);
  assert.equal(reload.puzzles.getPuzzle('a').practiceCount, 1);
  assert.equal(reload.puzzles.getPuzzle('a').completedCount, 0);
  assert.equal(reload.read().sequence, 0);
});
test('training: independent import visible before the write is retained and stops the writer', async () => {
  const h = await harness();
  const e = h.begin();
  createPuzzleStore({ storage: { getItem: k => h.map.get(k) ?? null,
    setItem: (k, v) => h.map.set(k, v) }, now: () => at() }).importPuzzles([puzzle('b')]);
  const before = [...h.map];
  assert.throws(() => h.store.finish(e), /其他分頁/);
  assert.throws(() => h.store.save(h.store.read()));
  assert.deepEqual([...h.map], before);
  assert(h.store.puzzles.getPuzzle('b'));
});
for (const key of [PUZZLE_STORAGE_KEY, PRACTICE_ANALYTICS_KEY]) {
  test('training: last-check race preserves notification evidence and freezes ' + key, async () => {
    const h = await harness();
    const e = h.begin();
    let foreign;
    const before = h.map.get(key) ?? null;
    h.race(key, storage => {
      if (key === PUZZLE_STORAGE_KEY) createPuzzleStore({ storage, now: () => at() }).importPuzzles([puzzle('b')]);
      else createPracticeAnalyticsStore({ storage }).recordAttempt({ ...e.attempt, outcome: 'abandoned' });
      foreign = h.map.get(key);
    });
    assert.equal(h.store.finish(e).lastAttemptId, e.attemptId);
    assert(foreign);
    h.store.invalidate(key, before, foreign);
    const bytes = [...h.map];
    assert.throws(() => h.store.save(h.store.read()), /其他分頁/);
    assert.throws(() => h.store.puzzles.deletePuzzle('a'));
    assert.deepEqual([...h.map], bytes);
    const evidence = h.store.evidence();
    assert.equal(evidence.lastEvent.attemptId, e.attemptId);
    const old = JSON.parse(evidence.conflicts[0].newValue);
    if (key === PUZZLE_STORAGE_KEY) assert(old.puzzles.some(p => p.id === 'b'));
    else assert.equal(old.puzzles[0].aggregate.abandonedCount, 1);
  });
}
test('training: partial analytics and divergent old history must not be overwritten on recovery', async () => {
  const h = await harness();
  const e = h.begin();
  h.failAt(PUZZLE_STORAGE_KEY);
  assert.throws(() => h.store.finish(e));
  h.failAt(null);
  h.store.close();
  await Promise.resolve();
  createPracticeAnalyticsStore({ storage: { getItem: k => h.map.get(k) ?? null,
    setItem: (k, v) => h.map.set(k, v) } }).recordAttempt({ ...e.attempt, outcome: 'abandoned' });
  const before = [...h.map];
  const reload = h.create();
  await reload.acquire();
  assert.throws(() => reload.retry(), /其他分頁/);
  assert.deepEqual([...h.map], before);
});
test('training: changed puzzle content or deletion cannot inherit or receive an old result', async () => {
  const h = await harness();
  const e = h.begin();
  h.store.finish(e);
  const state = h.store.read();
  h.store.puzzles.deletePuzzle('a');
  assert.equal(core.dailyPlan(state, [], at(day)).queue.length, 0);
  assert.throws(() => h.store.retry(e));
  const replacement = puzzle();
  replacement.initialBoard[4][0] = replacement.initialBoard[3][0];
  replacement.initialBoard[3][0] = null;
  h.store.puzzles.importPuzzles([replacement]);
  const updated = h.store.puzzles.getPuzzle('a');
  assert.notEqual(core.contentOf(updated), e.content);
  assert.equal(core.recordFor(state, { ...updated, createdAt: e.createdAt }).completed, 0);
  const before = [...h.map];
  assert.throws(() => h.store.retry(e));
  assert.deepEqual([...h.map], before);
});

// Each mutant must import, execute and violate the same observable assertion.
const source = readFileSync(new URL('./puzzle-schedule.js', import.meta.url), 'utf8');
const probes = [
  ['NC1', 'sequence <= state.sequence', 'sequence < state.sequence', m => {
    const e = event(1);
    const s = m.advance(m.emptySchedule(), a, e);
    return m.advance(s, a, e).records[0].stage;
  }, 1],
  ['NC2', 'if (attempt.hintRequests)', 'if (false)', m =>
    m.advance(m.emptySchedule(), a, event(1, 0, hinted)).records[0].clean, 0],
  ['NC3', 'if (delayed ||', 'if (record.stage || delayed ||', m =>
    m.advance(first(), a, event(2, 1)).records[0].stage, 1],
  ['NC4', 'const items = puzzles.map', 'const items = [...puzzles, ' + JSON.stringify(a) + '].map', m =>
    m.dailyPlan(first(), [], at(day)).queue.length, 0],
  ['NC6', 'let next = { ...state, limit:', 'state.limit = 99; let next = { ...state, limit:', m => {
    const s = first();
    m.previewRestore(s, [a], m.portable(s, [a]));
    return s.limit;
  }, 10],
];
for (const [name, search, replacement, probe, expected] of probes) {
  test(name + ' training mutant detected', async () => {
    assert.equal(probe(core), expected);
    let mutant = source.replace(search, replacement);
    if (name === 'NC1') {
      // Simulate an old duplicate being treated as another delayed success.
      mutant = mutant.replace('sequence !== state.sequence + 1', 'sequence > state.sequence + 1')
        .replace('if (delayed ||', 'if (record.stage || delayed ||');
    }
    assert.notEqual(mutant, source);
    const module = await import('data:text/javascript;base64,' + Buffer.from(mutant).toString('base64'));
    const observed = probe(module);
    assert.throws(() => assert.equal(observed, expected), assert.AssertionError);
  });
}
