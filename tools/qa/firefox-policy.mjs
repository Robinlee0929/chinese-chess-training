import assert from 'node:assert/strict';import{createHash}from'node:crypto';
export const STANDARD_PREFS=Object.freeze({'webgl.angle.force-warp':false,'webgl.force-enabled':false,'extensions.blocklist.enabled':true});
export function firefoxPolicy(options={},platform=process.platform,env=process.env){
 for(const name of ['firefoxUserPrefs','env','executablePath','ignoreDefaultArgs','proxy','ignoreHTTPSErrors'])assert(options[name]===undefined,'Unapproved Firefox option: '+name);assert(!options.args?.length,'Unapproved Firefox launch arguments');
 const opts={...options,headless:env.GITHUB_ACTIONS==='true'?false:options.headless??true,firefoxUserPrefs:{...STANDARD_PREFS}};
 const configuration={scope:'STANDARD_NO_OVERRIDE',headless:opts.headless,preferences:{...STANDARD_PREFS},graphicsBlocklistOverrideRequested:false};
 return{scoped:true,options:opts,configuration,digest:createHash('sha256').update(JSON.stringify(configuration)).digest('hex')};
}
export function verifyFirefoxProtocol(raw,preferences=STANDARD_PREFS){
 const rows=raw.split(/\r?\n/).flatMap(line=>{const i=line.indexOf('{');if(i<0)return[];try{return[{line,json:JSON.parse(line.slice(i))}];}catch{return[];}});
 const i=rows.findIndex(r=>r.json.method==='Browser.enable'&&JSON.stringify(Object.fromEntries((r.json.params?.userPrefs||[]).map(x=>[x.name,x.value])))===JSON.stringify(preferences));assert(i>=0,'Exact Firefox preference request missing');const sent=rows[i].json;assert(rows.slice(i+1).some(r=>r.line.includes('RECV')&&r.json.id===sent.id&&!r.json.error),'Firefox preference acknowledgement missing');return{preferences,request:sent,acknowledged:true,mechanism:'Browser.enable request plus matched Firefox acknowledgement'};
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
