// Calendar intervals are applied in the user's current time zone. Persist instants only.
export const INTERVALS = Object.freeze([1, 3, 7, 14, 30]);
export const OUTCOMES = Object.freeze({
  CLEAN_COMPLETION: '獨立完成', ASSISTED_COMPLETION: '提示後完成',
  MISTAKE_COMPLETION: '曾未符合錄製答案', ABANDONED: '中止',
});
export const FORMAT = 'chinese-chess-training-schedule';
export const emptySchedule = () => ({ version: 1, sequence: 0, limit: 10, newLimit: 3, records: [] });

export function localDay(instant) {
  const date = new Date(instant);
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].join('-');
}

function later(instant, days) {
  const date = new Date(instant);
  if (days) date.setDate(date.getDate() + days);
  else date.setTime(date.getTime() + 600000);
  return date.toISOString();
}

// Lossless chess identity, independent of notes, tags, object key order and FEN aliases.
export function contentOf(puzzle) {
  const piece = p => !p ? '.' : p.side === puzzle.sideToMove ? p.type : p.type.toLowerCase();
  const moves = puzzle.solution.map(({ from, to }) => '' + from.r + from.c + to.r + to.c);
  return [puzzle.sideToMove, puzzle.initialBoard.flat().map(piece).join(''), moves.join('')].join('/');
}

export function matchRecord(record, puzzle) {
  return record && record.puzzleId === puzzle.id && record.createdAt === puzzle.createdAt
    && record.content === contentOf(puzzle);
}

function initial(puzzle) {
  return {
    puzzleId: puzzle.id, createdAt: puzzle.createdAt, content: contentOf(puzzle),
    stage: 0, dueAt: null, qualifiedAt: null, inBook: false, lapse: false,
    lastAttemptId: null, lastOutcome: null, endedAt: null, completedAt: null, firstAt: null,
    completed: 0, clean: 0, hints: 0, recovered: 0, delayed: 0, passed: 0,
  };
}

export function replaceRecord(state, record) {
  return { ...state, records: [...state.records.filter(r => r.puzzleId !== record.puzzleId), record] };
}

export function recordFor(state, puzzle) {
  return state.records.find(r => matchRecord(r, puzzle)) || initial(puzzle);
}

export function toggleBook(state, puzzle, now) {
  const record = { ...recordFor(state, puzzle) };
  record.inBook = !record.inBook;
  if (record.inBook && !record.dueAt && record.stage < 6) record.dueAt = now;
  if (!record.inBook && !record.completed && !record.lapse) record.dueAt = null;
  return replaceRecord(state, record);
}

export function classify(attempt) {
  if (attempt.outcome === 'abandoned') return 'ABANDONED';
  if (attempt.mistakes) return 'MISTAKE_COMPLETION';
  if (attempt.hintRequests) return 'ASSISTED_COMPLETION';
  return 'CLEAN_COMPLETION';
}

// sequence is local, monotonic and never restored from a portable backup.
export function advance(state, puzzle, event) {
  const { sequence, attemptId, attempt } = event;
  if (sequence <= state.sequence) return state;
  const record = { ...recordFor(state, puzzle) };
  if (sequence !== state.sequence + 1 || attempt.puzzleId !== puzzle.id
    || record.endedAt > attempt.endedAt) throw Error('練習順序或時鐘不一致');
  const now = attempt.endedAt;
  const outcome = classify(attempt);
  const due = record.dueAt !== null && now >= record.dueAt;
  const delayed = due && record.stage > 0 && localDay(now) !== localDay(record.qualifiedAt);
  Object.assign(record, { lastOutcome: outcome, lastAttemptId: attemptId, endedAt: now });
  record.hints += attempt.hintRequests;
  if (outcome !== 'ABANDONED') {
    record.completed++;
    record.completedAt = now;
    record.firstAt ??= now;
    if (delayed) record.delayed++;
    if (outcome === 'CLEAN_COMPLETION') {
      record.clean++;
      if (delayed || (!record.stage && (due || !record.dueAt))) {
        if (delayed) record.passed++;
        if (record.lapse) record.recovered++;
        record.lapse = record.inBook = false;
        record.stage++;
        record.qualifiedAt = now;
        record.dueAt = record.stage === 6 ? null : later(now, INTERVALS[record.stage - 1]);
      }
    } else {
      record.stage = 0;
      record.qualifiedAt = null;
      record.dueAt = later(now, outcome === 'MISTAKE_COMPLETION' ? 0 : 1);
      if (attempt.mistakes) record.lapse = record.inBook = true;
    }
  } else if (attempt.mistakes) {
    // Remember the mismatch even on exit, without postponing a due review.
    record.inBook = true;
  }
  return replaceRecord({ ...state, sequence }, record);
}

export function dailyPlan(state, puzzles, now) {
  const today = time => time && localDay(time) === localDay(now);
  const records = new Map(state.records.map(r => [r.puzzleId, r]));
  const items = puzzles.map(puzzle => {
    const saved = records.get(puzzle.id);
    const record = matchRecord(saved, puzzle) ? saved : initial(puzzle);
    const due = !!record.dueAt && record.dueAt <= now;
    const unplanned = !record.endedAt && !!puzzle.practiceCount;
    const fresh = !record.endedAt && !unplanned;
    return { puzzle, record, due, fresh, unplanned };
  });
  const done = items.filter(i => today(i.record.completedAt)).length;
  const introduced = items.filter(i => today(i.record.firstAt)).length;
  const due = items.filter(i => i.due).sort((a, b) =>
    Number(b.record.inBook) - Number(a.record.inBook) || a.record.dueAt.localeCompare(b.record.dueAt));
  const fresh = items.filter(i => i.fresh);
  const unplanned = items.filter(i => i.unplanned);
  const queue = [];
  let slots = Math.max(0, state.limit - done);
  let newSlots = Math.max(0, state.newLimit - introduced);
  const unscheduled = items.filter(i => !i.record.firstAt && !i.due);
  for (const item of [...due, ...unscheduled]) {
    const introducedNow = !item.record.firstAt;
    const retry = today(item.record.completedAt);
    if ((introducedNow && !newSlots) || (!retry && !slots)) continue;
    // A ten-minute retry occupies the original puzzle's slot.
    if (introducedNow) newSlots--;
    if (!retry) slots--;
    queue.push(item);
  }
  return { items, done, due, fresh, unplanned, queue, book: items.filter(i => i.record.inBook),
    mastered: items.filter(i => i.record.stage === 6).length };
}

export function summary(items) {
  const sum = field => items.reduce((n, i) => n + i.record[field], 0);
  function rate(num, den) {
    return den ? Math.round(100 * num / den) + '%（' + num + '/' + den + '）' : '尚無足夠紀錄';
  }
  return { clean: rate(sum('clean'), sum('completed')), delayed: rate(sum('passed'), sum('delayed')),
    hints: sum('hints'), recovered: sum('recovered') };
}

export function requireValid(ok) {
  if (!ok) throw Error('排程資料損壞或版本不相容，已停止寫入。');
}
export function exact(value, fields) {
  requireValid(value && typeof value === 'object' && !Array.isArray(value)
    && Object.keys(value).length === fields.length && fields.every(k => Object.hasOwn(value, k)));
}
const count = n => Number.isSafeInteger(n) && n >= 0;
const instant = s => typeof s === 'string' && s.length === 24 && Number.isFinite(Date.parse(s))
  && new Date(s).toISOString() === s;
export const validId = id => typeof id === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(id);

export function validateSchedule(state) {
  exact(state, Object.keys(emptySchedule()));
  requireValid(state.version === 1 && count(state.sequence) && count(state.limit) && state.limit >= 1
    && state.limit <= 100 && count(state.newLimit) && state.newLimit <= state.limit && Array.isArray(state.records));
  const ids = new Set(), attempts = new Set();
  const fields = Object.keys(initial({ initialBoard: [], solution: [] }));
  for (const r of state.records) {
    exact(r, fields);
    requireValid(typeof r.puzzleId === 'string' && r.puzzleId && r.puzzleId.trim() === r.puzzleId
      && !ids.has(r.puzzleId) && typeof r.createdAt === 'string' && Number.isFinite(Date.parse(r.createdAt))
      && typeof r.content === 'string' && /^(red|black)\/[.kabnrcpKABNRCP]{90}\/(?:\d[0-8]\d[0-8])+$/.test(r.content));
    ids.add(r.puzzleId);
    requireValid([r.completed, r.clean, r.delayed, r.passed, r.hints, r.recovered, r.stage].every(count)
      && r.clean <= r.completed && r.delayed <= r.completed && r.passed <= r.delayed
      && r.recovered + r.passed <= r.clean && r.stage <= 6 && r.stage <= r.clean
      && r.passed >= r.stage - 1 && typeof r.inBook === 'boolean' && typeof r.lapse === 'boolean');
    for (const s of [r.qualifiedAt, r.dueAt, r.endedAt, r.firstAt, r.completedAt]) requireValid(s === null || instant(s));
    requireValid((r.stage > 0) === !!r.qualifiedAt && (!r.stage || (!r.lapse && r.qualifiedAt <= r.completedAt))
      && (r.stage === 6 ? !r.dueAt : !r.completed || !!r.dueAt)
      && (!r.qualifiedAt || !r.dueAt || r.dueAt > r.qualifiedAt)
      && (r.completed ? r.firstAt && r.completedAt && r.firstAt <= r.completedAt && r.completedAt <= r.endedAt
        : !r.firstAt && !r.completedAt && !r.lapse));
    requireValid((!r.lapse || r.completed > r.clean) && (!r.inBook || r.endedAt || r.dueAt)
      && (r.completed || !r.dueAt || r.inBook)
      && (r.stage !== 0 || !r.completed || r.completed > r.clean));
    if (r.qualifiedAt) {
      requireValid(r.qualifiedAt >= r.firstAt);
      // The original local zone may differ from the restore zone. Allow DST.
      if (r.dueAt) {
        const duration = Date.parse(r.dueAt) - Date.parse(r.qualifiedAt);
        requireValid(Math.abs(duration - INTERVALS[r.stage - 1] * 86400000) <= 7200000);
      }
    }
    if (r.endedAt) {
      requireValid(validId(r.lastAttemptId) && !attempts.has(r.lastAttemptId) && Object.hasOwn(OUTCOMES, r.lastOutcome)
        && typeof r.lastOutcome === 'string'
        && (r.lastOutcome === 'ABANDONED' || r.completedAt === r.endedAt)
        && (r.lastOutcome !== 'ASSISTED_COMPLETION' || (r.hints && !r.stage && r.dueAt > r.endedAt))
        && (r.lastOutcome !== 'MISTAKE_COMPLETION' || (r.lapse && r.dueAt === later(r.endedAt, 0)))
        && (r.lastOutcome !== 'CLEAN_COMPLETION' || r.clean));
      attempts.add(r.lastAttemptId);
    } else requireValid(r.lastAttemptId === null && r.lastOutcome === null && !r.completed && !r.hints);
  }
  return state;
}

export function portable(state, puzzles) {
  return { format: FORMAT, ...validateSchedule({ ...state, sequence: 0,
    records: state.records.filter(r => puzzles.some(p => matchRecord(r, p))) }) };
}

export function previewRestore(state, puzzles, backup) {
  exact(backup, ['format', ...Object.keys(emptySchedule())]);
  const { format, ...incoming } = backup;
  requireValid(format === FORMAT && validateSchedule(incoming).sequence === 0);
  let next = { ...state, limit: incoming.limit, newLimit: incoming.newLimit };
  let matched = 0, conflicts = 0, missing = 0, changed = 0;
  for (const record of incoming.records) {
    const puzzle = puzzles.find(p => p.id === record.puzzleId);
    if (!puzzle) { missing++; continue; }
    if (record.content !== contentOf(puzzle)) { changed++; continue; }
    if (state.records.some(r => r.puzzleId === puzzle.id)) conflicts++;
    next = replaceRecord(next, { ...record, createdAt: puzzle.createdAt });
    matched++;
  }
  return { next: validateSchedule(next), matched, conflicts, missing, changed };
}
