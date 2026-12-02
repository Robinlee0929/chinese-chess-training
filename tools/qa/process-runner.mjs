import fs from 'node:fs';
import {spawn,spawnSync} from 'node:child_process';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function processInfo(pid){try{const s=fs.readFileSync('/proc/'+pid+'/stat','utf8');const fields=s.slice(s.lastIndexOf(')')+2).split(' ');return{pid:+pid,state:fields[0],parent:+fields[1],group:+fields[2],start:fields[19]};}catch{return null;}}
export function linuxGroup(group){if(process.platform!=='linux')return[];return fs.readdirSync('/proc').filter(n=>/^\d+$/.test(n)).map(processInfo).filter(p=>p?.group===group&&p.state!=='Z'&&p.state!=='X');}
export async function runProcess(command,args,{cwd,env=process.env,timeoutMs=600000,graceMs=1000,killWaitMs=2000,onData=()=>{},onSpawn=()=>{}}={}){
 const linux=process.platform==='linux',started=Date.now();let code=null,signal=null,closed=false,error=null,timedOut=false;const observed=new Map();
 const child=spawn(command,args,{cwd,env,windowsHide:true,detached:linux,stdio:['ignore','pipe','pipe']});
 onSpawn(child.pid);child.on('error',e=>{error=e.message;});child.on('close',(c,s)=>{code=c;signal=s;closed=true;});for(const stream of[child.stdout,child.stderr])stream?.on('data',onData);
 const collect=()=>{if(linux&&child.pid){for(const p of linuxGroup(child.pid))observed.set(p.pid,p);for(const name of fs.readdirSync('/proc').filter(n=>/^\d+$/.test(n))){const p=processInfo(name);if(p&&observed.has(p.parent))observed.set(p.pid,p);}}};
 const alive=()=>linux?[...observed.values()].map(p=>{const q=processInfo(p.pid);return q?.start===p.start&&!['Z','X'].includes(q.state)?q:null;}).filter(Boolean):[];
 while(!closed&&Date.now()-started<timeoutMs){collect();await sleep(25);}collect();timedOut=!closed;
 let cleanupTriggered=timedOut||alive().length>0,forced=false,cleanupErrors=[];
 const send=sig=>{collect();for(const p of alive().sort((a,b)=>b.pid-a.pid)){try{process.kill(p.pid,sig);}catch(e){if(e.code!=='ESRCH')cleanupErrors.push(e.message);}}};
 if(cleanupTriggered){
  if(linux){send('SIGTERM');const deadline=Date.now()+graceMs;while((!closed||alive().length)&&Date.now()<deadline){collect();await sleep(25);}if(!closed||alive().length){forced=true;send('SIGKILL');}}
  else if(process.platform==='win32'&&child.pid){const r=spawnSync('taskkill',['/PID',String(child.pid),'/T','/F'],{windowsHide:true,timeout:killWaitMs,encoding:'utf8'});if(r.error)cleanupErrors.push(r.error.message);try{child.kill();}catch{}forced=true;}
  else{try{child.kill('SIGTERM');}catch{}await sleep(graceMs);if(!closed){forced=true;try{child.kill('SIGKILL');}catch{}}}
  const deadline=Date.now()+killWaitMs;while((!closed||alive().length)&&Date.now()<deadline){collect();await sleep(25);}
 }
 const remaining=alive();if(!closed){child.stdout?.destroy();child.stderr?.destroy();child.unref();}const cleanupComplete=remaining.length===0&&closed&&cleanupErrors.length===0;
 return{exitCode:timedOut||!cleanupComplete||cleanupTriggered?1:(code??2),nativeExitCode:code,signal,timedOut,error,completed:!timedOut&&!error&&cleanupComplete&&!cleanupTriggered,cleanup:{triggered:cleanupTriggered,forced,complete:cleanupComplete,observed:[...observed.values()],remaining,errors:cleanupErrors},durationMs:Date.now()-started};
}
