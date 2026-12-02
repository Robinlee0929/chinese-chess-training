import { eligible, makeRequest, parseWire, currentSource, resultFacts, boardKey, DEADLINE_MS } from './ai-coach-contract.js?v=6a4ad6174a';

export function createCoach({read,render,workerFactory=()=>new Worker(new URL('./ai-coach-worker.js?v=6a4ad6174a',import.meta.url),{type:'module'}),
  timeoutMs=DEADLINE_MS}) {
  let generation=0, pending=null, owner=null, status='idle', candidate=null, message='', disposed=false;
  const publish=()=>render({status,candidate,message,available:!disposed&&eligible(read())});
  const stop=()=>{if(pending){clearTimeout(pending.timer);pending.worker.onmessage=null;pending.worker.onerror=null;
    pending.worker.onmessageerror=null;pending.worker.terminate();pending=null;}};
  function clear(){generation++;stop();owner=null;status='idle';candidate=null;message='';publish();}
  function owns(o,s){return !!o && eligible(s) && o.session===s.session && o.revision===s.revision
    &&o.modeRevision===s.modeRevision&&o.key===boardKey(s);}
  function sync(){
    if(disposed)return;
    if(owner&&!owns(owner,read())) clear(); else publish();
  }
  function request(){
    if(disposed||!eligible(read()))return false;
    clear();const s=read(),epoch=generation;
    owner={session:s.session,revision:s.revision,modeRevision:s.modeRevision,key:boardKey(s)};
    status='loading';message='電腦正在找一個可以研究的走法…';publish();
    let q,w,settled=false;
    const failed=()=>{if(epoch!==generation||disposed||settled)return;settled=true;stop();status='error';candidate=null;
      message='這次沒有完成可靠的搜尋。你可以自己走棋，或再試一次。';publish();};
    try {
      const wire=makeRequest(s,`${s.session.id}:${generation}`);q=parseWire(wire);
      w=workerFactory();pending={worker:w,timer:null};
      w.onmessage=({data})=>{
        if(disposed||epoch!==generation||pending?.worker!==w)return;
        if(!owns(owner,read())||!currentSource(q,read())) {clear();return;}
        try {const found=resultFacts(q,data);settled=true;stop();status='ready';candidate=found;message='';publish();}
        catch {failed();}
      };
      w.onerror=e=>{e.preventDefault?.();failed();};w.onmessageerror=failed;
      pending.timer=setTimeout(failed,timeoutMs);w.postMessage(wire);
    } catch {failed();}
    return true;
  }
  return {request,clear,sync,destroy(){clear();disposed=true;},
    view:()=>({status,candidate: candidate ? JSON.parse(JSON.stringify(candidate)):null,generation,pending:!!pending})};
}
