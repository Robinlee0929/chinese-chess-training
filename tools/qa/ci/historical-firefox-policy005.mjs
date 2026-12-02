// Historical task005 policy fixture. Never imported by a production QA entry.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
export const WARP_PREFS=Object.freeze({'webgl.angle.force-warp':true,'webgl.force-enabled':false,'extensions.blocklist.enabled':true});
export function firefoxPolicy(options={},platform=process.platform,env=process.env){
 const scoped=platform==='win32'&&env.GITHUB_ACTIONS==='true'&&env.RUNNER_OS==='Windows'&&env.GITHUB_REPOSITORY==='Robinlee0929/chinese-chess-training'&&env.GITHUB_EVENT_NAME==='pull_request'&&env.GITHUB_REF==='refs/pull/29/merge'&&env.GITHUB_HEAD_REF==='qa/ai-independent-release-gate'&&env.QA_FIREFOX_WARP==='1';
 const opts=env.GITHUB_ACTIONS==='true'?{...options,headless:false}:{...options};
 if(scoped){
  for(const name of ['firefoxUserPrefs','env','executablePath','ignoreDefaultArgs','proxy','ignoreHTTPSErrors'])assert(options[name]===undefined,'Unapproved Firefox option: '+name);
  assert(!options.args?.length,'Unapproved Firefox launch arguments');
  opts.firefoxUserPrefs={...WARP_PREFS};
 }
 const configuration={scope:scoped?'PR29_WINDOWS_HOSTED_EPHEMERAL':'UNCHANGED_DEFAULT',headless:opts.headless??true,preferences:scoped?{...WARP_PREFS}:{},graphicsBlocklistOverrideRequested:opts.firefoxUserPrefs?.['webgl.force-enabled']===true};
 const digest=createHash('sha256').update(JSON.stringify(configuration)).digest('hex');
 return{scoped,options:opts,configuration,digest};
}
export function assertWebGL2(result,requireWARP=false){
 assert.equal(result.available,true,'Required WebGL2 context unavailable: '+JSON.stringify(result.creationErrors||[]));
 assert.equal(result.contextLost,false,'WebGL2 context lost');assert.equal(result.glError,0,'WebGL2 operation error');assert(/^WebGL 2/.test(result.version),'Not WebGL2');
 assert(result.pixel?.length===4&&result.pixel.every((x,i)=>Math.abs(x-[64,128,191,255][i])<=1),'WebGL2 pixel readback failed');
 if(requireWARP)assert(/Microsoft Basic Render Driver|WARP/i.test(result.unmaskedRenderer||result.renderer||''),'WARP renderer was not observed');
}
export async function probeWebGL2(page){return page.evaluate(()=>{
 const canvas=document.createElement('canvas'),creationErrors=[];canvas.width=canvas.height=1;canvas.addEventListener('webglcontextcreationerror',e=>creationErrors.push(e.statusMessage));
 const gl=canvas.getContext('webgl2');if(!gl)return{available:false,creationErrors};
 gl.viewport(0,0,1,1);gl.clearColor(.25,.5,.75,1);gl.clear(gl.COLOR_BUFFER_BIT);const pixel=new Uint8Array(4);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);const ext=gl.getExtension('WEBGL_debug_renderer_info');
 const result={available:true,creationErrors,contextLost:gl.isContextLost(),glError:gl.getError(),pixel:[...pixel],version:gl.getParameter(gl.VERSION),renderer:gl.getParameter(gl.RENDERER),unmaskedRenderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):null};gl.getExtension('WEBGL_lose_context')?.loseContext();return result;
});}
export async function webglUnavailableControl(browser){
 const context=await browser.newContext();try{await context.addInitScript(()=>{const original=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...rest){return type==='webgl2'?null:original.call(this,type,...rest);};});const page=await context.newPage();const result=await probeWebGL2(page);assert.equal(result.available,false);assert.throws(()=>assertWebGL2(result),/Required WebGL2 context unavailable/);return{status:'PASS',control:'injected-null-WebGL2-context',result,rejectedBy:'same assertWebGL2 as positive preflight'};}finally{await context.close();}
}
