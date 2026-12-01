import fs from 'node:fs';import assert from 'node:assert/strict';import{chromium,firefox}from'../playwright.mjs';import{sourceIdentity,hash}from'../common.mjs';
const source=sourceIdentity();assert.equal(source.commit,process.env.QA_EXPECTED_SHA);assert.equal(source.dirty,false);
const proof={commit:source.commit,sourceDigest:source.manifestDigest,platform:process.platform,browsers:[],securitySettingsChanged:false};
let policy;
if(process.platform==='linux'){
 assert.equal(process.env.CHROME_PATH,'/opt/google/chrome/chrome');const profile=fs.readFileSync('/etc/apparmor.d/chrome','utf8');assert(profile.includes('/opt/google/chrome/chrome'));assert(profile.includes('userns'));
 policy=fs.readFileSync('/proc/sys/kernel/apparmor_restrict_unprivileged_userns','utf8');assert.equal(policy.trim(),'1');proof.existingAppArmor={profileSHA256:hash(profile),restrictedUserNamespaces:policy.trim(),browserPath:process.env.CHROME_PATH};
}
for(const[name,engine]of Object.entries({chromium,firefox})){
 const b=await engine.launch({headless:true});try{const row={engine:name,version:b.version(),status:'PASS',headless:!(name==='firefox'&&process.env.GITHUB_ACTIONS==='true')};
  if(process.platform==='linux'&&name==='chromium'){const p=await b.newPage();await p.goto('chrome://sandbox');const status=await p.locator('body').innerText();assert(/Layer 1 Sandbox\s+Namespace/.test(status),status);assert(/PID namespaces\s+Yes/.test(status),status);assert(/Network namespaces\s+Yes/.test(status),status);assert(/Seccomp-BPF sandbox\s+Yes/.test(status),status);row.sandboxStatus=status;await p.close();}
  const renderPage=await b.newPage();row.webgl=await renderPage.evaluate(()=>{const gl=document.createElement('canvas').getContext('webgl2');if(!gl)return{available:false};const ext=gl.getExtension('WEBGL_debug_renderer_info');return{available:true,version:gl.getParameter(gl.VERSION),renderer:gl.getParameter(gl.RENDERER),unmaskedRenderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):null};});assert.equal(row.webgl.available,true,name+' requires WebGL2 for the existing product tests');await renderPage.close();
  proof.browsers.push(row);console.log(JSON.stringify(row));
 }finally{await b.close();}
}
if(policy!==undefined)assert.equal(fs.readFileSync('/proc/sys/kernel/apparmor_restrict_unprivileged_userns','utf8'),policy);
fs.writeFileSync(process.env.QA_CONTROL_OUTPUT+'-browser-preflight.json',JSON.stringify(proof,null,2)+'\n');
