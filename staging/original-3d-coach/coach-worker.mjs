import { findBestMove } from '../../ai.js?v=356f6af929';
import { validateRequest } from './contract.mjs';
self.onmessage=({data})=>{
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
