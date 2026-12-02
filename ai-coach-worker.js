import { AI_COACH_ENABLED } from './ai-coach-config.js?v=97484776b2';
import { findBestMove } from './ai.js?v=97484776b2';
import { validateRequest } from './ai-coach-contract.js?v=97484776b2';
self.onmessage=({data})=>{
  if (AI_COACH_ENABLED !== true) { self.postMessage('AI_COACH_DISABLED'); return; }
  let q;
  try { q=validateRequest(data); } catch { self.postMessage('INVALID_REQUEST'); return; }
  const started=Date.now(); let result=null,error=null;
  try {
    const found=findBestMove(q.source.board,q.source.side,q.preset,[],{repetitionPrefix:q.source.repetition});
    if(found && found.depth>=1) result={from:found.from,to:found.to,depth:found.depth};
    else error='no-completed-search';
  } catch { error='search-failed'; }
  self.postMessage(JSON.stringify({kind:q.kind,ticket:q.ticket,sourceKey:q.sourceKey,result,error,timeMs:Date.now()-started}));
};
