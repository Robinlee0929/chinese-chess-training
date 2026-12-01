import { createCoach } from './controller.mjs';
import { createBoardFraming } from './framing.mjs';

export function attachCoachPreview({read,THREE,scene,to3D,camera,controls,container,bounds,cancelCameraMotion,initialDistance}) {
  if(location.protocol!=='http:'||location.hostname!=='127.0.0.1'
    ||new URL(location.href).searchParams.getAll('aiCoach').join()!=='preview') throw Error('LOCAL_PREVIEW_ONLY');
  const style=document.createElement('style');
  style.textContent=`#coachPreview{flex:none;background:#202b28;border:1px solid #517f70;border-radius:10px;padding:8px;color:#f5f0dd}
#coachPreview[hidden]{display:none}#coachPreview .coach-actions{display:flex;gap:4px;align-items:center;flex-wrap:wrap}
#coachPreview button{min-height:36px;padding:6px 8px;font-size:12px}#btnCoach{background:#386651;color:#fff;font-weight:bold}
#coachPreview p{font-size:13px;line-height:1.5;margin:4px 0}#coachMessage{max-height:250px;overflow:auto;overscroll-behavior:contain}
#coachPreview button:focus-visible,#btnCoachFit:focus-visible{outline:3px solid #ffe69b;outline-offset:2px}
#btnCoachFit{position:absolute;top:12px;left:62px;z-index:6;min-height:36px;font-size:12px;padding:6px 10px}
@media(max-width:900px){#coachPreview{position:absolute;z-index:6;left:8px;right:8px;top:54px;height:116px;padding:6px;border-radius:8px}
#coachPreview .coach-actions{flex-wrap:nowrap}#coachMessage{max-height:64px}#coachPreview p{font-size:12px;margin:2px 0}#btnCoachFit{top:9px;left:54px}}
@media(max-width:480px){body.coach-local-preview header .brand{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}body.coach-local-preview #hud{width:100%;justify-content:center}body.coach-local-preview #hud .side-chooser{flex-basis:auto}}
@media(min-width:600px) and (max-width:900px) and (max-height:500px){#coachPreview{left:auto;right:8px;top:54px;width:220px;height:calc(100% - 120px)}#coachPreview .coach-actions{flex-wrap:wrap}#coachMessage{max-height:calc(100% - 82px)}}`;
  document.head.append(style);document.body.classList.add('coach-local-preview');
  const panel=document.createElement('section'); panel.id='coachPreview';panel.setAttribute('aria-label','AI 參考走法，本機預覽');
  panel.innerHTML='<div class="coach-actions"><button id="btnCoach" type="button" aria-controls="coachMessage">AI 幫我想一步</button><button id="btnCoachDetails" type="button" aria-controls="coachMessage" aria-expanded="false">說明</button><button id="btnCoachClose" type="button" hidden>收起參考</button></div><div id="coachMessage" role="status" aria-live="polite" aria-atomic="true" tabindex="0" hidden></div>';
  const button=panel.querySelector('#btnCoach'),close=panel.querySelector('#btnCoachClose'),message=panel.querySelector('#coachMessage'),details=panel.querySelector('#btnCoachDetails');
  const fitButton=document.createElement('button');fitButton.id='btnCoachFit';fitButton.type='button';fitButton.textContent='顯示整盤';fitButton.title='恢復完整棋盤距離，保留方向與固定視角設定';container.append(fitButton);
  const mobile=matchMedia('(max-width:900px)');
  const place=()=>{
    const focused=panel.contains(document.activeElement)?document.activeElement:null;
    (mobile.matches?container:document.querySelector('#right')).prepend(panel);
    if(focused&&!panel.hidden&&!document.querySelector('dialog[open]'))focused.focus({preventScroll:true});
  };place();mobile.addEventListener('change',place);
  const framing=createBoardFraming({THREE,camera,controls,container,bounds,cancelCameraMotion,initialDistance,active:()=>read().normalScreen,
    safeRect:(w,h)=>{
      const margin=12,top=54,bottom=mobile.matches?Math.max(64,innerHeight-document.querySelector('#left').getBoundingClientRect().top+8):16;
      if(mobile.matches&&innerWidth>=600&&innerHeight<=500)return{left:margin,right:w-240,top,bottom:h-bottom};
      return{left:margin,right:w-margin,top:mobile.matches?180:top,bottom:h-bottom};
    }});
  fitButton.onclick=()=>framing.fit();
  const expand=on=>{message.hidden=!on;details.setAttribute('aria-expanded',String(on));details.textContent=on?'收起說明':'說明';};
  details.onclick=()=>{if(!message.hidden&&document.activeElement===message)details.focus({preventScroll:true});expand(message.hidden);};
  const group=new THREE.Group();group.name='coach-reference-only';scene.add(group);
  let signature='', shown=null;
  function markers(move){
    if(JSON.stringify(shown)===JSON.stringify(move))return;shown=move;
    for(const mesh of [...group.children]){group.remove(mesh);mesh.geometry.dispose();mesh.material.dispose();}
    if(!move)return;
    for(const [kind,p] of Object.entries(move)){
      const mesh=new THREE.Mesh(new THREE.RingGeometry(kind==='from'?.54:.56,kind==='from'?.66:.70,48),
        new THREE.MeshBasicMaterial({color:kind==='from'?0x59e0e6:0xffd35c,side:THREE.DoubleSide,depthWrite:false}));
      mesh.rotation.x=-Math.PI/2;const v=to3D(p.r,p.c);mesh.position.set(v.x,.04,v.z);mesh.renderOrder=6;
      mesh.raycast=()=>{};mesh.userData.coachMarker={kind,...p};group.add(mesh);
    }
  }
  function render(v){
    const key=JSON.stringify([v,read().normalScreen]);if(signature===key)return;signature=key;
    button.disabled=!v.available;button.setAttribute('aria-disabled',String(!v.available||v.status==='loading'));close.hidden=v.status==='idle';
    panel.hidden=!read().normalScreen;fitButton.hidden=panel.hidden;document.body.classList.toggle('coach-local-preview',!panel.hidden);
    if(v.status==='idle'){
      if(document.activeElement===message&&!panel.hidden)(button.disabled?fitButton:button).focus({preventScroll:true});
      expand(false);
    }
    if(!panel.hidden&&close.hidden&&document.activeElement===close)button.focus({preventScroll:true});
    message.replaceChildren();markers(v.candidate?.move??null);
    const add=t=>{const p=document.createElement('p');p.textContent=t;message.append(p);};
    if(v.message)add(v.message);
    if(v.candidate){const c=v.candidate,f=c.facts;
      add(`參考：${c.notation}。點藍圈棋子，再點金圈位置；也可走別步。`);
      add(`符合棋規；${f.check?'會將軍':'不會將軍'}，${f.capture?'會吃子':'沒有吃子'}。${f.terminal?'走完即終局，沒有下一步回吃。':f.recapture?'對方下一步能吃回這枚棋子。':'對方不能立即吃回；不代表以後安全。'}`);
      add('有限搜尋，未證明最佳。'+c.question);
    } else if(v.status==='idle')add(v.available?'卡住時可以問電腦；棋子仍由你自己移動。':'等輪到你、關閉對話框且棋盤可操作時，才能使用。');
  }
  const coach=createCoach({read,render});
  button.onclick=()=>{if(coach.view().status!=='loading'){coach.request();expand(true);}};
  const dismiss=()=>{coach.clear();if(!button.disabled&&!panel.hidden)button.focus({preventScroll:true});};
  close.onclick=dismiss;
  const escape=e=>{if(!e.defaultPrevented&&e.key==='Escape'&&!document.querySelector('dialog[open]')&&coach.view().status!=='idle')dismiss();};
  document.addEventListener('keydown',escape);
  // Opening a modal invalidates immediately at the mutation checkpoint, even if closed before rAF.
  const observer=new MutationObserver(records=>{if(records.some(r=>r.target.tagName==='DIALOG'&&r.attributeName==='open'))coach.clear();});
  observer.observe(document.body,{subtree:true,attributes:true,attributeFilter:['open']});
  window.addEventListener('pagehide',()=>coach.clear());
  coach.sync();
  return {clear:coach.clear,sync:coach.sync,view:coach.view,frame:framing.frame,preset:framing.preset,
    markers:()=>group.children.map(m=>({ ...m.userData.coachMarker,position:{x:m.position.x,y:m.position.y,z:m.position.z},nonPicking:m.raycast.toString()==='()=>{}'}))};
}




