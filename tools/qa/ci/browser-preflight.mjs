import fs from 'node:fs';import assert from 'node:assert/strict';import{chromium,firefox}from'../playwright.mjs';import{sourceIdentity,hash}from'../common.mjs';import{firefoxPolicy,probeWebGL2,assertWebGL2,webglUnavailableControl,verifyFirefoxProtocol}from'../firefox-policy.mjs';
const source=sourceIdentity();assert.equal(source.commit,process.env.QA_EXPECTED_SHA);assert.equal(source.dirty,false);
const policy=firefoxPolicy({headless:true}),proof={schema:2,commit:source.commit,sourceDigest:source.manifestDigest,platform:process.platform,browsers:[],firefoxPolicy:policy.configuration,firefoxPolicyDigest:policy.digest,status:'RUNNING'};let operatingSystemPolicy;
if(process.argv.includes('--verify')){const recorded=JSON.parse(fs.readFileSync(process.env.QA_CONTROL_OUTPUT+'-browser-preflight.json'));assert.equal(recorded.commit,source.commit);assert.equal(recorded.sourceDigest,source.manifestDigest);assert.equal(recorded.status,'PASS');assert.equal(recorded.firefoxPolicyDigest,policy.digest);assert.equal(recorded.browsers.length,2);for(const row of recorded.browsers){assert.equal(row.status,'PASS');assert.equal(row.negativeControl.status,'PASS');assertWebGL2(row.webgl);}const applied=verifyFirefoxProtocol(fs.readFileSync(process.env.QA_CONTROL_OUTPUT+'-browser-preflight.log','utf8'));console.log(JSON.stringify({preflightSettings:'VERIFIED_BEFORE_FULL',...applied}));process.exit(0);}
try{
 if(process.platform==='linux'){
  assert.equal(process.env.CHROME_PATH,'/opt/google/chrome/chrome');const profile=fs.readFileSync('/etc/apparmor.d/chrome','utf8');assert(profile.includes('/opt/google/chrome/chrome'));assert(profile.includes('userns'));
  operatingSystemPolicy=fs.readFileSync('/proc/sys/kernel/apparmor_restrict_unprivileged_userns','utf8');assert.equal(operatingSystemPolicy.trim(),'1');proof.existingAppArmor={profileSHA256:hash(profile),restrictedUserNamespaces:operatingSystemPolicy.trim(),browserPath:process.env.CHROME_PATH};
 }
 for(const[name,engine]of Object.entries({chromium,firefox})){
  const row={engine:name,status:'RUNNING'};proof.browsers.push(row);let browser;
  try{browser=await engine.launch({headless:true});row.version=browser.version();if(name==='firefox')assert.equal(row.version,'157.0');row.headless=!(name==='firefox'&&process.env.GITHUB_ACTIONS==='true');
   if(process.platform==='linux'&&name==='chromium'){const p=await browser.newPage();await p.goto('chrome://sandbox');const status=await p.locator('body').innerText();assert(/Layer 1 Sandbox\s+Namespace/.test(status),status);assert(/PID namespaces\s+Yes/.test(status),status);assert(/Network namespaces\s+Yes/.test(status),status);assert(/Seccomp-BPF sandbox\s+Yes/.test(status),status);row.sandboxStatus=status;await p.close();}
   row.negativeControl=await webglUnavailableControl(browser);const page=await browser.newPage();row.webgl=await probeWebGL2(page);assertWebGL2(row.webgl);await page.close();row.status='PASS';
  }catch(error){row.status='FAIL';row.error=error.message;if(error.firefoxEvidence)row.firefoxEvidence=error.firefoxEvidence;throw error;}
  finally{if(browser)await browser.close();console.log(JSON.stringify(row));}
 }
 if(operatingSystemPolicy!==undefined){proof.osPolicyAfter=fs.readFileSync('/proc/sys/kernel/apparmor_restrict_unprivileged_userns','utf8');assert.equal(proof.osPolicyAfter,operatingSystemPolicy);}
 proof.status='PASS';
}catch(error){proof.status='FAIL';proof.error=error.message;process.exitCode=1;}
finally{fs.writeFileSync(process.env.QA_CONTROL_OUTPUT+'-browser-preflight.json',JSON.stringify(proof,null,2)+'\n');console.log(JSON.stringify({preflight:proof.status,commit:source.commit}));}
