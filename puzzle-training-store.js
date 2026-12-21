import { createPuzzleStore, PUZZLE_STORAGE_KEY } from './puzzle-store.js?v=152c5cf95a';
import { createPracticeAnalyticsStore, PRACTICE_ANALYTICS_KEY } from './puzzle-analytics.js?v=152c5cf95a';
import { advance, contentOf, emptySchedule, exact, recordFor, requireValid,
  validId, validateSchedule } from './puzzle-schedule.js?v=152c5cf95a';

export const SCHEDULE_KEY = 'chinese-chess-training:schedule:v1';
export const JOURNAL_KEY = SCHEDULE_KEY + ':pending';
export const WATCHED = [SCHEDULE_KEY, JOURNAL_KEY, PUZZLE_STORAGE_KEY, PRACTICE_ANALYTICS_KEY];
const conflict = () => { throw Error('其他分頁或舊版資料衝突，已停止寫入。請先匯出核對資料、關閉其他分頁，勿直接重整。'); };
const equal = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// One Web Lock per library session. Legacy tabs do not participate. Keep a read
// fence on all four keys, verify writes, and stop on storage events or divergence.
export function createTrainingStore({ storage, locks, puzzleStore, now = () => new Date().toISOString() }) {
  let release, expected, recovering = false, invalid = false;
  // An unconsumed reservation belongs to this document only. Once the journal
  // is written it owns recovery, even if readback or cleanup subsequently fails.
  let reservation, lastEvent;
  const changes = new Map();
  function invalidate(key, oldValue, newValue) {
    if (!release) return;
    invalid = true;
    // Keep the first divergent value per key, even if the write was already
    // overwritten before the asynchronous storage notification arrived.
    if (WATCHED.includes(key) && !changes.has(key)) changes.set(key, { key, oldValue, newValue });
  }
  function evidence() {
    return { lastEvent, conflicts: [...changes.values()] };
  }
  function check() {
    if (!release) throw Error('本分頁無寫入權限，請關閉其他練習分頁後重新開啟題庫。');
    if (invalid) conflict();
    for (const key of WATCHED) {
      const actual = storage.getItem(key);
      if (expected.get(key) !== actual) {
        invalidate(key, expected.get(key), actual);
        conflict();
      }
    }
  }
  function guard(submitting = false) {
    check();
    if (!recovering && ((!submitting && reservation?.event) || expected.get(JOURNAL_KEY) !== null)) throw Error('有未完成的儲存，請先重試。');
  }
  function write(key, text) {
    guard(key === JOURNAL_KEY);
    if (text === null) storage.removeItem(key);
    else {
      storage.setItem(key, text);
      if (key === JOURNAL_KEY) reservation = null;
    }
    expected.set(key, text);
    check();
  }
  const adapter = { getItem: key => storage.getItem(key), setItem: write };
  const puzzles = puzzleStore || createPuzzleStore({ storage: adapter, now });
  const analytics = createPracticeAnalyticsStore({ storage: adapter, now });
  function read() {
    const raw = storage.getItem(SCHEDULE_KEY);
    if (raw === null) return emptySchedule();
    try { return validateSchedule(JSON.parse(raw)); }
    catch { throw Error('排程損壞或版本不相容，原資料保留。'); }
  }
  function save(state) {
    const current = read();
    requireValid(state.sequence === current.sequence + Number(recovering));
    write(SCHEDULE_KEY, JSON.stringify(validateSchedule(state)));
  }
  function acquire() {
    if (release) return Promise.resolve();
    if (!locks) return Promise.reject(Error('瀏覽器不支援分頁寫入鎖，請使用新版瀏覽器及 HTTPS 或 localhost。'));
    return new Promise((resolve, reject) => {
      locks.request(SCHEDULE_KEY, { ifAvailable: true }, lock => {
        if (!lock) throw Error('其他分頁正在使用題庫，請先在該頁返回棋局。');
        expected = new Map(WATCHED.map(k => [k, storage.getItem(k)]));
        if (invalid) conflict();
        return new Promise(unlock => {
          release = () => { release = null; unlock(); };
          resolve();
        });
      }).catch(reject);
    });
  }
  function begin(puzzleId) {
    guard();
    const puzzle = puzzles.getPuzzle(puzzleId);
    const identity = { sequence: read().sequence + 1, attemptId: crypto.randomUUID(),
      createdAt: puzzle.createdAt, content: contentOf(puzzle) };
    reservation = { puzzleId, identity };
    return { ...identity };
  }

  // Recompute the exact legacy after-image with the original analytics code.
  // A crash can leave any prefix of the three writes. Never guess when neither
  // image matches. The compact receipt survives rolling recentAttempts off.
  function projectedAnalytics(before, attempt) {
    return createPracticeAnalyticsStore({ storage: {
      getItem: () => before === null ? null : JSON.stringify({ version: 1, puzzles: [before] }),
      setItem() {},
    } }).recordAttempt(attempt);
  }
  function replay(journal) {
    exact(journal, ['version', 'event', 'before', 'started', 'completed']);
    const { event, before, started, completed } = journal;
    exact(event, ['sequence', 'attemptId', 'createdAt', 'content', 'attempt']);
    const { attempt, sequence, attemptId } = event;
    requireValid(journal.version === 1 && validId(attemptId) && Number.isSafeInteger(sequence)
      && sequence > 0 && Number.isSafeInteger(completed) && completed >= 0
      && Number.isSafeInteger(started) && started > 0 && (before === null || before.puzzleId === attempt.puzzleId));
    const puzzle = puzzles.getPuzzle(attempt.puzzleId);
    const state = read();
    if (!puzzle || puzzle.createdAt !== event.createdAt || contentOf(puzzle) !== event.content
      || puzzle.practiceCount !== started) conflict();
    const committed = sequence === state.sequence;
    if (committed ? recordFor(state, puzzle).lastAttemptId !== attemptId :
      sequence !== state.sequence + 1 || state.records.some(r => r.lastAttemptId === attemptId)) conflict();
    const after = projectedAnalytics(before, attempt);
    const next = validateSchedule(advance(state, puzzle, event));
    const current = analytics.getPuzzleAnalytics(puzzle.id);
    const target = completed + Number(attempt.outcome === 'completed');
    if ((!equal(current, after) && !equal(current, before))
      || (puzzle.completedCount !== completed && puzzle.completedCount !== target)) conflict();

    if (!equal(current, after)) analytics.recordAttempt(attempt);
    if (puzzle.completedCount !== target) puzzles.markPracticeCompleted(puzzle.id);
    if (!committed) save(next);
    check();
    if (!equal(analytics.getPuzzleAnalytics(puzzle.id), after)
      || puzzles.getPuzzle(puzzle.id)?.completedCount !== target
      || recordFor(read(), puzzle).lastAttemptId !== attemptId) conflict();
    lastEvent = event;
    write(JOURNAL_KEY, null);
    return recordFor(next, puzzle);
  }
  function recover() {
    check();
    const raw = expected.get(JOURNAL_KEY);
    if (raw === null) return null;
    recovering = true;
    try { return replay(JSON.parse(raw)); }
    finally { recovering = false; }
  }
  function receipt(event) {
    const puzzle = puzzles.getPuzzle(event.attempt.puzzleId);
    if (!puzzle || contentOf(puzzle) !== event.content || puzzle.createdAt !== event.createdAt) conflict();
    const record = recordFor(read(), puzzle);
    return record.lastAttemptId === event.attemptId ? record : null;
  }
  function finish(input) {
    guard(true);
    const state = read();
    const { attempt, ...identity } = input;
    const puzzle = puzzles.getPuzzle(attempt.puzzleId);
    if (!puzzle || contentOf(puzzle) !== input.content || puzzle.createdAt !== input.createdAt) conflict();
    const owned = reservation?.identity.attemptId === input.attemptId;
    if (owned && (reservation.puzzleId !== puzzle.id || !equal(reservation.identity, identity))) conflict();
    if (reservation?.event && !equal(reservation.event, input)) conflict();
    const seen = state.records.find(r => r.lastAttemptId === input.attemptId);
    if (seen) {
      if (!receipt(input)) conflict();
      if (owned) reservation = null;
      return null;
    }
    // Only this page knows a locally issued attempt never reached its journal.
    // A stale event from elsewhere cannot be promoted past the receipt horizon.
    if (!owned && input.sequence <= state.sequence) return null;
    if (reservation && !owned) conflict();
    if (owned) reservation.event = structuredClone(input);
    const event = owned ? { ...reservation.event, sequence: state.sequence + 1 } : input;
    if (event.sequence !== state.sequence + 1 || input.sequence > event.sequence) conflict();
    const before = analytics.getPuzzleAnalytics(puzzle.id);
    if (before?.aggregate.lastAttemptAt > attempt.endedAt) conflict();
    projectedAnalytics(before, event.attempt);
    const journal = { version: 1, event, before, started: puzzle.practiceCount, completed: puzzle.completedCount };
    validateSchedule(advance(state, puzzle, event));
    write(JOURNAL_KEY, JSON.stringify(journal));
    return recover();
  }
  function retry(event) {
    // A different tab may have left its own journal. Its recovery is never
    // acknowledgement of our volatile event.
    const restored = recover();
    if (!event) return restored;
    const result = receipt(event) || finish(event) || receipt(event);
    if (!result || result.lastAttemptId !== event.attemptId) conflict();
    return result;
  }
  function ready() {
    guard();
    read();
    analytics.loadAll();
  }
  return { puzzles, writePuzzle: write, analytics, acquire, ready, begin, finish, read, recover, save,
    pending: () => storage.getItem(JOURNAL_KEY) !== null,
    pendingId: () => JSON.parse(storage.getItem(JOURNAL_KEY))?.event?.attemptId,
    close: () => release?.(),
    invalidate, retry, evidence, conflicted: () => invalid };
}
