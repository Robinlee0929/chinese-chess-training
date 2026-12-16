import { ROWS, COLS, RED, BLACK } from './game.js?v=55caf291f2';
import { createEditorState, confirmAuthoredPosition } from './puzzle-editor.js?v=55caf291f2';
import { validateCustomPlayPosition } from './custom-position-play.js?v=55caf291f2';

// Text exchange only. A position never carries moves, repetition keys or provenance.
export const MAX_FEN_LENGTH = 256;

export class FenError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'FenError';
    this.code = code;
  }
}

function parseRank(rank, index) {
  const row = [];
  const label = `由上往下第 ${index + 1} 列`;
  if (/[0-9]{2}/.test(rank)) {
    throw new FenError('EMPTY_RUN', `${label}的空位數字相連。請用一個 1 到 9 的數字表示連續空位。`);
  }
  for (const token of rank) {
    if (/[1-9]/.test(token)) {
      row.push(...Array(Number(token)).fill(null));
    } else if (/^[kabnrcpheKABNRCPHE]$/.test(token)) {
      const letter = token.toUpperCase();
      const type = letter === 'H' ? 'N' : letter === 'E' ? 'B' : letter;
      row.push({ type, side: token === letter ? RED : BLACK });
    } else {
      throw new FenError('PIECE', `${label}有無效字元。請用 K、A、B/E、N/H、R、C、P（黑方小寫）或數字 1 到 9。`);
    }
  }
  if (row.length !== COLS) throw new FenError('WIDTH', `${label}有 ${row.length} 格，請修正為 9 格。`);
  return row;
}

export function parseFen(text) {
  if (typeof text !== 'string' || text.length > MAX_FEN_LENGTH) {
    throw new FenError('LENGTH', '請只貼上一個局面的 FEN，長度不可超過 256 個字元。');
  }
  const line = text.trim();
  if (!line) throw new FenError('EMPTY', '請貼上包含棋面與輪走方的 FEN。');
  if (/[^\x20-\x7e\t]/.test(line)) throw new FenError('CHARACTER', '請使用單行半形英數字，移除換行或特殊字元。');
  const fields = line.split(/[ \t]+/);
  const [placement, side, castling, target, half, full] = fields;
  if (!['w', 'r', 'b'].includes(side)) throw new FenError('TURN', '請在棋面後加上空格及輪走方，紅方用 w 或 r，黑方用 b。');
  if (fields.length !== 2 && fields.length !== 6) {
    throw new FenError('FIELDS', '請只保留棋面和輪走方，或在兩欄後加上「- - 0 1」。');
  }
  if (fields.length === 6 && (castling !== '-' || target !== '-' ||
      !/^\d+$/.test(half) || !/^\d+$/.test(full) || Number(full) < 1 ||
      !Number.isSafeInteger(Number(half)) || !Number.isSafeInteger(Number(full)))) {
    throw new FenError('COUNTERS', '後四欄請用「- - 半回合數 回合數」，半回合從 0 起、回合從 1 起，數字須為安全整數。');
  }
  const ranks = placement.split('/');
  if (ranks.length !== ROWS) throw new FenError('HEIGHT', '請用 / 分隔 10 列棋面，黑方底線排在最前面。');
  return { board: ranks.map(parseRank).reverse(), sideToMove: side === 'b' ? BLACK : RED,
    halfmove: Number(half ?? 0), fullmove: Number(full ?? 1) };
}

function encodeRank(row) {
  let result = '', empty = 0;
  for (const piece of row) {
    if (!piece) { empty++; continue; }
    if (empty) result += empty;
    empty = 0;
    result += piece.side === RED ? piece.type : piece.type.toLowerCase();
  }
  return result + (empty || '');
}

export function serializeFen({ board, sideToMove, halfmove = 0, fullmove = 1 }) {
  if (!Array.isArray(board) || ![RED, BLACK].includes(sideToMove)) {
    throw new FenError('POSITION', '請提供完整棋面及輪走方。');
  }
  if (!Number.isSafeInteger(halfmove) || halfmove < 0 || !Number.isSafeInteger(fullmove) || fullmove < 1) {
    throw new FenError('COUNTERS', '請檢查半回合數及回合數。');
  }
  const state = createEditorState({ board, sideToMove });
  const placement = state.board.map(encodeRank).reverse().join('/');
  return `${placement} ${sideToMove === RED ? 'w' : 'b'} - - ${halfmove} ${fullmove}`;
}

export const normalizeFen = text => serializeFen(parseFen(text));

export function validateFen(text) {
  let parsed;
  try {
    parsed = parseFen(text);
  } catch (error) {
    if (!(error instanceof FenError)) throw error;
    return { formatValid: false, editable: false, playable: false, error };
  }
  const editor = createEditorState(parsed);
  const authored = confirmAuthoredPosition(editor);
  const play = validateCustomPlayPosition({ initialBoard: editor.board, sideToMove: editor.sideToMove });
  return { formatValid: true, editable: authored.ok, playable: play.ok, editor, error: play.error };
}
