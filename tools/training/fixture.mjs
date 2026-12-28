import { serializePuzzleExport } from '../../puzzle-transfer.js';

// Synthetic one-ply mates for isolated localhost QA only.
export function puzzle(id = 'a', tags = ['雙車']) {
  const board = Array.from({ length: 10 }, () => Array(9).fill(null));
  for (const [r,c,type,side] of [
    [9,4,'K','black'], [0,3,'K','red'], [8,0,'R','red'], [6,8,'R','red'],
    [5,3,'P','red'], [3,0,'P','red'], [5,6,'P','red'], [6,6,'P','black'], [9,8,'P','black'],
  ]) board[r][c] = { type, side };
  return { id, title: '雙車練習 ' + id, tags, notes: '', initialBoard: board, sideToMove: 'red',
    solution: [{ side: 'red', from: { r: 6, c: 8 }, to: { r: 9, c: 8 } }] };
}

export const sample = () => serializePuzzleExport(['A', 'B', 'C', 'D'].map((id, i) =>
  puzzle(id, i === 1 ? [] : ['雙車'])));
