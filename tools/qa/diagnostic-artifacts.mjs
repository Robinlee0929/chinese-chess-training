// Diagnostics remain explicitly unvalidated; only named QA suites and evidence extensions are copied.
import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';
import {walk,hash} from './common.mjs';import {browserIds} from './suites.mjs';import {scanArtifactFile} from './artifact.mjs';
export function copyDiagnosticArtifacts(out,destination){
 const manifest={};if(!fs.existsSync(out))return manifest;
 const copy=rel=>{const source=path.join(out,rel),bytes=fs.readFileSync(source),name='raw/'+rel;scanArtifactFile(name,bytes);const target=path.join(destination,name);fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,bytes,{flag:'wx'});manifest[name]=hash(bytes);};
 for(const entry of fs.readdirSync(out,{withFileTypes:true})){
  if(entry.isFile()&&/^[a-z0-9-]+\.(log|json|jsonl)$/.test(entry.name))copy(entry.name);
  else if(browserIds.includes(entry.name)){
   assert(entry.isDirectory()&&!entry.isSymbolicLink(),'Diagnostic suite must be a real directory');
   for(const n of walk(path.join(out,entry.name)))if(/\.(log|json|jsonl|png)$/.test(n)||n.split('/').some(p=>p.startsWith('.')))copy(entry.name+'/'+n);
  }
 }
 return manifest;
}
