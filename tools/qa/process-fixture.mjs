// Owned, isolated HTTP process trees for cleanup regression tests; no product data.
import{fileURLToPath}from'node:url';import fs from'node:fs';import http from'node:http';import{spawn}from'node:child_process';
const[file,mode,depthText]=process.argv.slice(2),depth=Number(depthText);const server=http.createServer((req,res)=>res.end('synthetic process control'));await new Promise(r=>server.listen(0,'127.0.0.1',r));fs.appendFileSync(file,JSON.stringify({pid:process.pid,parent:process.ppid,port:server.address().port,depth,mode})+'\n');console.log('CONTROL_START '+process.pid+' '+depth);
if(mode==='ignore')process.on('SIGTERM',()=>console.log('CONTROL_IGNORED_TERM '+process.pid));
if(depth>0)spawn(process.execPath,[fileURLToPath(new URL('./process-fixture.mjs',import.meta.url)),file,mode,depth-1],{stdio:['ignore','inherit','inherit'],windowsHide:true});
if(mode==='normal')setTimeout(()=>server.close(),80);
// Windows closes its owned child job on parent exit; keep parent waiting to exercise a real child timeout there.
if(mode==='child'&&depth===1&&process.platform==='linux')setTimeout(()=>process.exit(0),200);
