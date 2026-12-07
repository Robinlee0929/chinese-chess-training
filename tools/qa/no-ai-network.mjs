// Loaded by every Node test process. Runtime tests may use loopback, not external TCP.
import net from'node:net';import fs from'node:fs';import{syncBuiltinESMExports}from'node:module';
const record=v=>{if(process.env.QA_NETWORK_LOG)fs.appendFileSync(process.env.QA_NETWORK_LOG,JSON.stringify({pid:process.pid,...v})+'\n');};
record({type:'guard-installed',node:process.version});
const connect=net.Socket.prototype.connect;
net.Socket.prototype.connect=function(...args){let a=Array.isArray(args[0])?args[0]:args;let first=a[0],host;
 if(typeof first==='object'&&first!==null){if(first.path)return connect.apply(this,args);host=first.host||'localhost';}
 else if(typeof first==='number'||(typeof first==='string'&&/^\d+$/.test(first)))host=typeof a[1]==='string'?a[1]:'localhost';
 else return connect.apply(this,args); // named pipes / Unix domain sockets, not TCP
 if(!['localhost','127.0.0.1','::1','[::1]'].includes(host)){record({type:'denied',host});throw new Error('QA_EXTERNAL_NODE_NETWORK_DENIED');}
 record({type:'loopback',host});return connect.apply(this,args);
};syncBuiltinESMExports();
