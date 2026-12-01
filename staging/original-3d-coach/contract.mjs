import { hashBoard, legalMoves, inCheck } from '../../game.js?v=356f6af929';
import { replayGameTimeline } from '../../game-record.js?v=356f6af929';
import { createGameAnalysisFromPosition, applyGameAnalysisMove } from '../../game-analysis.js?v=356f6af929';

export const PRESET = 'review-v1';
export const DEADLINE_MS = 6000;
const same = (a,b) => JSON.stringify(a) === JSON.stringify(b);
const fail = () => { throw new Error('COACH_SOURCE_OR_PROTOCOL_INVALID'); };
const exact = (o,keys) => o && !Array.isArray(o) && typeof o === 'object'
  && Object.keys(o).sort().join('|') === [...keys].sort().join('|');
const coord = p => exact(p,['r','c']) && Number.isInteger(p.r) && Number.isInteger(p.c)
  && p.r>=0 && p.r<10 && p.c>=0 && p.c<9;
export function parseWire(text) {
  // A primitive string is required BEFORE any reflection/coercion: no Proxy/getter entry path.
  if (typeof text !== 'string' || text.length > 524288) fail();
  let depth=0, quoted=false, escaped=false;
  for(const c of text) {
    if(quoted) { if(escaped) escaped=false; else if(c==='\\') escaped=true; else if(c==='"') quoted=false; }
    else if(c==='"') quoted=true;
    else if(c==='{'||c==='[') { if(++depth>16) fail(); }
    else if(c==='}'||c===']') depth--;
  }
  return JSON.parse(text);
}
export function eligible(s) {
  return !!s && s.available === true && !s.blocked && !s.busy && !s.aiThinking && !s.over && !s.recordError
    && ['easy','medium','hard','experimental-b'].includes(s.mode) && s.turn === s.humanSide
    && !!s.session && s.session.mode===s.mode && s.session.humanSide===s.humanSide
    && s.session.modeRevision===s.modeRevision && Number.isSafeInteger(s.revision);
}
// Only the trusted live adapter calls this function; no external objects enter it.
export function captureSource(s) {
  if(!eligible(s) || !Array.isArray(s.history) || s.history.length>1024) fail();
  return { timeline:{id:s.session.id,createdAt:s.session.createdAt,initialPosition:s.session.initialPosition,
    mode:s.mode,moves:s.history.map(({from,to})=>({from,to}))}, board:s.board,side:s.turn,
    repetition:s.repetitionHistory,positions:s.positionHashes,modeRevision:s.modeRevision,revision:s.revision };
}
export function validateRequest(text) {
  const q=parseWire(text);
  if(!exact(q,['kind','ticket','source','sourceKey','preset']) || q.kind!=='live-coach-v1'
    || typeof q.ticket!=='string' || q.ticket.length<1 || q.ticket.length>160 || q.preset!==PRESET
    || !exact(q.source,['timeline','board','side','repetition','positions','modeRevision','revision'])) fail();
  const s=q.source;
  if(!Number.isSafeInteger(s.revision)||s.revision<0||!Number.isSafeInteger(s.modeRevision)||s.modeRevision<0
    || !Array.isArray(s.timeline?.moves)||s.timeline.moves.length>1024||q.sourceKey!==JSON.stringify(s)) fail();
  const replay=replayGameTimeline(s.timeline,s.timeline.moves.length);
  if(replay.terminal || !same(replay.board,s.board)||replay.sideToMove!==s.side
    ||!same(replay.repetitionHistory,s.repetition)||!same(replay.positionHashes,s.positions)) fail();
  return q;
}
export function makeRequest(s,ticket) {
  const source=parseWire(JSON.stringify(captureSource(s)));
  const wire=JSON.stringify({kind:'live-coach-v1',ticket,source,sourceKey:JSON.stringify(source),preset:PRESET});
  validateRequest(wire);
  return wire;
}
export function currentSource(request,s) {
  try { return eligible(s) && request.sourceKey===JSON.stringify(captureSource(s)); } catch { return false; }
}
export function resultFacts(request,text) {
  const r=parseWire(text);
  if(!exact(r,['kind','ticket','sourceKey','result','error','timeMs']) || r.kind!=='live-coach-v1'
    || r.ticket!==request.ticket || r.sourceKey!==request.sourceKey
    || !Number.isFinite(r.timeMs)||r.timeMs<0) fail();
  if(r.error!==null || !r.result) throw new Error(r.error==='timeout'?'COACH_TIMEOUT':'COACH_SEARCH_FAILED');
  const m=r.result;
  if(!exact(m,['from','to','depth'])||!coord(m.from)||!coord(m.to)||!Number.isInteger(m.depth)||m.depth<1||m.depth>3) fail();
  const s=request.source;
  if(s.board[m.from.r][m.from.c]?.side!==s.side
    ||!legalMoves(s.board,m.from.r,m.from.c).some(p=>same(p,m.to))) fail();
  const analysis=createGameAnalysisFromPosition({sourceRecordId:s.timeline.id,sourcePly:s.timeline.moves.length,
    board:s.board,sideToMove:s.side,repetitionHistory:s.repetition});
  const next=applyGameAnalysisMove(analysis,m.from,m.to);
  // A terminal position has no next turn, so no immediate recapture is claimed.
  let recapture=false;
  if(!next.terminal) for(let row=0;row<10;row++) for(let col=0;col<9;col++) {
    if(next.currentBoard[row][col]?.side===next.currentSide
      &&legalMoves(next.currentBoard,row,col).some(p=>same(p,m.to))) recapture=true;
  }
  return {move:{from:m.from,to:m.to},notation:next.moves[0].notation,
    evidence:{kind:'ENGINE_SEARCH_EVIDENCE',preset:PRESET,depth:m.depth,timeMs:r.timeMs,bestProven:false},
    facts:{kind:'CANONICAL_FACT',legal:true,check:inCheck(next.currentBoard,next.currentSide),
      capture:!!s.board[m.to.r][m.to.c],recapture,terminal:!!next.terminal,history:'VERIFIED_FROM_SESSION_ROOT'},
    question:'如果照這樣走，對方可能怎麼應付？'};
}
export function boardKey(s) { return s?.board ? hashBoard(s.board)+'|'+s.turn : ''; }
