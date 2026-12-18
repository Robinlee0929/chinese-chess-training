import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { initialBoard, inCheck } from './game.js';
import { confirmAuthoredPosition } from './puzzle-editor.js';
import { createCustomGameRoot, createMutableCustomGamePosition } from './custom-position-play.js';
import { createRecorder, recordMove, finishRecording } from './puzzle-recorder.js';
import { terminal } from './tools/game-transfer-fixtures.mjs';
import { parseFen, validateFen, normalizeFen, serializeFen, FenError } from './fen.js';

// Engine opening and hand-encoded asymmetric fixtures, independent of the codec.
const start = 'rnbakabnr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/RNBAKABNR';
const mid = 'r3k2nr/4a4/2n1b2c1/2p3p1p/4p4/2P1P4/P5P1P/1C2B1N2/4A4/RN2K3R';
const mate = '3pkp3/9/9/9/9/9/9/3Rp4/9/4K4';
const end = '4k4/9/9/9/9/R8/9/9/9/3K5';
const check = 'R3k4/9/9/9/9/9/9/9/9/3K5';

test('standard placement and both active colors independently', () => {
  for (const [marker, sideToMove] of [['w', 'red'], ['b', 'black']]) {
    const canonical = start + ' ' + marker + ' - - 0 1';
    assert.deepEqual(parseFen(canonical), { board: initialBoard(), sideToMove, halfmove: 0, fullmove: 1 });
    assert.equal(serializeFen({ board: initialBoard(), sideToMove }), canonical);
    assert.equal(validateFen(canonical).playable, true);
  }
});

test('asymmetric middlegame, row orientation, colors, corner files, empty runs and aliases', () => {
  const canonical = mid + ' b - - 23 58';
  const variant = 'r3k2hr/4a4/2h1e2c1/2p3p1p/4p4/2P1P4/P5P1P/1C2E1H2/4A4/RH2K3R';
  assert.equal(normalizeFen('  ' + variant + '\tb  - - 023 058\n'), canonical);
  const { board, sideToMove } = parseFen(canonical);
  assert.equal(sideToMove, 'black');
  assert.deepEqual(board[0][1], { type: 'N', side: 'red' });
  assert.deepEqual(board[7][7], { type: 'C', side: 'black' });
  assert.equal(board[7][1], null);
  assert.deepEqual(board[4][2], { type: 'P', side: 'red' });
  assert.deepEqual(board[9][8], { type: 'R', side: 'black' });
  assert.equal(validateFen(canonical).playable, true);
  assert.equal(normalizeFen(start + ' r'), start + ' w - - 0 1');
  assert.equal(normalizeFen('rheakaehr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/RHEAKAEHR w'), start + ' w - - 0 1');
});

for (const fen of [start + ' w', mid + ' b', end + ' b', mate + ' w', check + ' b']) {
  test('editor round trip ' + fen, () => {
    const result = validateFen(fen);
    assert.ok(result.formatValid && result.editable && result.playable);
    const text = serializeFen(result.editor);
    assert.equal(text, fen + ' - - 0 1');
    assert.deepEqual(validateFen(text).editor, result.editor);
  });
}

test('check can be answered, non-moving side in check cannot start', () => {
  const result = validateFen(check + ' b');
  assert.ok(inCheck(result.editor.board, 'black'));
  assert.equal(result.playable, true);
  assert.equal(validateFen(check + ' w').error.code, 'NON_MOVING_SIDE_IN_CHECK');
});

for (const [placement, code, editable] of [
  ['9/9/9/9/9/9/9/9/9/9', 'KING_COUNT', false],
  [end.replace('3K5', '3KK4'), 'KING_COUNT', false],
  [end.replace('3K5', '4K4'), 'KINGS_FACING', true],
  [end.replace('3K5', 'K8'), 'KING_OUTSIDE_PALACE', true],
  [end.replace('R8', 'RRR6'), 'PIECE_LIMIT', true],
  ['R3k4/8R/9/9/9/9/9/9/9/3K5', 'TERMINAL_POSITION', true],
  ['4k4/R8/5R3/9/9/9/9/9/9/3K5', 'TERMINAL_POSITION', true],
]) {
  test('syntax / editor confirmation / play are separate ' + placement, () => {
    const result = validateFen(placement + ' b');
    assert.equal(result.formatValid, true);
    assert.equal(result.editable, editable);
    assert.equal(result.playable, false);
    assert.equal(result.error.code, code);
    assert.match(result.error.message, /[一-龥]/);
  });
}

for (const [i, bad] of [null, undefined, [], '', ' \t', 'x'.repeat(257), end, end + ' W', end + ' x',
  end + ' wb', end + ' w - -', end + ' w - - -1 1', end + ' w - - 0 0', end + ' w - - 0 1.5',
  end + ' w - - 0 1 moves a0a1', end + ' w KQ - 0 1', end + ' w - e3 0 1',
  end + ' w - - 9999999999999999999 5', end + '\n w', end + '\u0000 w', end + ' 黑',
  end.slice(2) + ' w', end + '/9 w', ...['8', '9P', '10', '45', '0', '', '8X', '8K', '8＋', '8.'].map(row => end.replace('R8', row) + ' b'),
  end + ' w' + ' '.repeat(256), 'position fen ' + end + ' w'].entries()) {
  test('reject malformed input #' + i, () => {
    const result = validateFen(bad);
    assert.ok(!result.formatValid && !result.editable && !result.playable && !result.editor);
    assert.match(result.error.message, /[一-龥]/);
    assert.throws(() => normalizeFen(bad), FenError);
  });
}

test('serialize rejects missing side, malformed rows, sparse cells, bad types and invalid counters', () => {
  for (const mutate of [
    p => delete p.sideToMove, p => delete p.board, p => p.board.pop(), p => delete p.board[1][3],
    p => p.board[0][0].type = 'Z', p => p.board[0][0].side = 'white', p => p.halfmove = -1, p => p.fullmove = 0,
  ]) {
    const position = { board: initialBoard(), sideToMove: 'red' };
    mutate(position);
    assert.throws(() => serializeFen(position));
  }
});

test('one-move mate, explicit recorder and independent move oracle', () => {
  const result = validateFen(mate + ' w');
  const { position } = confirmAuthoredPosition(result.editor);
  const expected = terminal();
  assert.deepEqual(position.initialBoard, expected.initialPosition.board);
  const recorder = createRecorder(position);
  assert.deepEqual(recorder.solution, []);
  const [{ from, to }] = expected.moves;
  const finished = finishRecording(recordMove(recorder, from, to));
  assert.equal(finished.checkmate, true);
  assert.deepEqual(finished.result.solution, [{ side: 'red', from, to }]);
  assert.equal(serializeFen({ board: finished.finalBoard, sideToMove: 'black' }), '3pkp3/9/9/9/9/9/9/4R4/9/4K4 b - - 0 1');
});

test('play creates an isolated root with no inherited history, identifiers or counters', () => {
  const { editor } = validateFen(end + ' b - - 33 60');
  const root = createCustomGameRoot(confirmAuthoredPosition(editor).position, { difficulty: 'easy', humanSide: 'black' });
  assert.deepEqual(root.initialPosition, editor);
  assert.equal(root.sourceRecordId, null);
  assert.equal(root.savedPositionId, null);
  const playable = createMutableCustomGamePosition(root);
  playable.board[4][0].type = 'N';
  assert.equal(serializeFen(editor), end + ' b - - 0 1');
  assert.equal(root.initialPosition.board[4][0].type, 'R');
});

test('export is read-only even on mutable records with history', () => {
  const record = terminal();
  const before = structuredClone(record);
  assert.equal(serializeFen(record.initialPosition), mate + ' w - - 0 1');
  assert.deepEqual(record, before);
});

// Run real mutations in data modules. Import must succeed before testing the oracle.
const source = readFileSync(new URL('./fen.js', import.meta.url), 'utf8')
  .replace(/from '([^']+)'/g, (_, url) => "from '" + new URL(url, import.meta.url).href + "'");
for (const [label, original, mutation, oracle] of [
  ['NC1 color', 'token === letter ? RED : BLACK', 'token === letter ? BLACK : RED',
    f => assert.equal(f.parseFen(end + ' b').board[4][0].side, 'red')],
  ['NC2 rank', 'ranks.map(parseRank).reverse()', 'ranks.map(parseRank)',
    f => assert.equal(f.parseFen(end + ' b').board[4][0]?.type, 'R')],
  ['NC3 turn', "side === 'b' ? BLACK : RED", 'RED',
    f => assert.equal(f.parseFen(end + ' b').sideToMove, 'black')],
  ['NC6 history', 'board: ranks.map', 'repetitionHistory: [{ check: true }], board: ranks.map',
    f => assert.deepEqual(Object.keys(f.parseFen(end + ' b - - 8 16')).sort(), ['board', 'fullmove', 'halfmove', 'sideToMove'])],
]) {
  test(label + ' mutant detected', async () => {
    assert.equal(source.split(original).length, 2);
    const compile = text => import('data:text/javascript;base64,' + Buffer.from(text).toString('base64'));
    oracle(await compile(source));
    const mutated = await compile(source.replace(original, mutation));
    assert.throws(() => oracle(mutated), { code: 'ERR_ASSERTION' });
  });
}
