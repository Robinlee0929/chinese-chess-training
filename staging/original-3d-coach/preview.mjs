import { createCoach } from './controller.mjs';

export function attachCoachPreview({read,THREE,scene,to3D}) {
  if(location.protocol!=='http:'||location.hostname!=='127.0.0.1'
    ||new URL(location.href).searchParams.getAll('aiCoach').join()!=='preview') throw Error('LOCAL_PREVIEW_ONLY');
  const style=document.createElement('style');
  style.textContent=`#coachPreview{flex:none;background:#202b28;border-bottom:1px solid #517f70;padding:8px 18px;color:#f5f0dd;max-height:180px;overflow:auto}
#coachPreview[hidden]{display:none}#coachPreview .coach-actions{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
#coachPreview button{min-height:40px}#btnCoach{background:#386651;color:#fff;font-weight:bold}
#coachPreview p{font-size:14px;line-height:1.55;margin:4px 0}#coachPreview .coach-label{color:#aee2cd;font-size:12px}
#coachPreview button:focus-visible{outline:3px solid #ffe69b;outline-offset:2px}
@media(max-width:900px){#coachPreview{padding:6px 10px;max-height:160px}#coachPreview p{font-size:13px}#coachPreview .coach-label{display:none}}
@media(max-height:450px){#coachPreview{max-height:104px}#coachPreview .coach-actions{float:left;margin-right:12px}}`;
  document.head.append(style);
  const panel=document.createElement('section'); panel.id='coachPreview';panel.setAttribute('aria-label','AI 參考走法，本機預覽');
  panel.innerHTML='<div class="coach-actions"><button id="btnCoach" type="button" aria-controls="coachMessage">AI 幫我想一步</button><button id="btnCoachClose" type="button" hidden>收起參考</button><span class="coach-label">本機預覽 · 參考走法，不代表最佳著</span></div><div id="coachMessage" role="status" aria-live="polite" aria-atomic="true"></div>';
  document.querySelector('main').before(panel);
  const button=panel.querySelector('#btnCoach'),close=panel.querySelector('#btnCoachClose'),message=panel.querySelector('#coachMessage');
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
    panel.hidden=!read().normalScreen;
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
  button.onclick=()=>{if(coach.view().status!=='loading')coach.request();};
  const dismiss=()=>{coach.clear();if(!button.disabled&&!panel.hidden)button.focus({preventScroll:true});};
  close.onclick=dismiss;
  const escape=e=>{if(!e.defaultPrevented&&e.key==='Escape'&&!document.querySelector('dialog[open]')&&coach.view().status!=='idle')dismiss();};
  document.addEventListener('keydown',escape);
  // Opening a modal invalidates immediately at the mutation checkpoint, even if closed before rAF.
  const observer=new MutationObserver(records=>{if(records.some(r=>r.target.tagName==='DIALOG'&&r.attributeName==='open'))coach.clear();});
  observer.observe(document.body,{subtree:true,attributes:true,attributeFilter:['open']});
  window.addEventListener('pagehide',()=>coach.clear());
  coach.sync();
  return {clear:coach.clear,sync:coach.sync,view:coach.view,
    markers:()=>group.children.map(m=>({ ...m.userData.coachMarker,position:{x:m.position.x,y:m.position.y,z:m.position.z},nonPicking:m.raycast.toString()==='()=>{}'}))};
}




