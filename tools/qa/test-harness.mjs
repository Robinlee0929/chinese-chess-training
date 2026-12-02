// Test-only browser-boundary fixtures. Rule and input policy implementations are real.
import * as THREE from 'three';
import { createPointerSafety } from '../../pointer-safety.js';
import { recoverPieceTopHit } from '../../piece-hit-recovery.js';
import { initialBoard } from '../../game.js';
import assert from 'node:assert/strict';
import vm from 'node:vm';
export function boardPickFixture(source) {
  const board = initialBoard(), scene = new THREE.Scene();
  const pawn = new THREE.Mesh(new THREE.CylinderGeometry(.4,.4,.36,24), [new THREE.MeshBasicMaterial(),new THREE.MeshBasicMaterial(),new THREE.MeshBasicMaterial()]);
  pawn.position.set(0,.18,-1.5);pawn.userData={r:6,c:4,piece:board[6][4]};scene.add(pawn);
  // Deliberate triangle miss, but a valid finite ray outside the analytic cap.
  const ray=new THREE.Raycaster(new THREE.Vector3(.3,2,-1.5),new THREE.Vector3(0,-1,0));
  let hits=[], recoveryCalls=0;
  ray.setFromCamera=()=>{};ray.intersectObjects=()=>hits;ray.intersectObject=()=>[{point:{x:0,z:-1.5}}];
  const context=vm.createContext({camera:{},scene,board,pieces:[pawn],boardMesh:{},ROWS:10,COLS:9,renderer:{domElement:{getBoundingClientRect:()=>({left:0,top:0,width:390,height:600})}},ndc:new THREE.Vector2(),ray,
    recoverPieceTopHit(...args){recoveryCalls++;return recoverPieceTopHit(...args);},to3D:(r,c)=>({x:c-4,z:4.5-r})});
  const one=re=>{const m=source.match(re);assert(m,'production declaration must exist: '+re);return m[0];};
  const declarations=[one(/^const tweens = \[\];/m),one(/^let over = false, winner = null, busy = false;/m),one(/^const APP_STATE = Object\.freeze\(\{[^]*?^\}\);/m),one(/^let appState = APP_STATE\.NORMAL_GAME;/m)];
  for(const n of ['authoringActive','recorderBoardActive','practiceActive'])declarations.push(one(new RegExp('^const '+n+' = [^]*?;','m')));
  for(const n of ['activePuzzleBoard','pieceAt','pick'])declarations.push(one(new RegExp('^function '+n+'\\([^]*?^}','m')));
  vm.runInContext(declarations.join('\n'),context);
  return {context,pawn,setHits:v=>{hits=v;},recoveryCalls:()=>recoveryCalls,transition:code=>vm.runInContext(code,context)};
}
export function pointerFixture(readContext) {
  const target=()=>({listeners:new Map(),addEventListener(t,f){this.listeners.set(t,f);},removeEventListener(t){this.listeners.delete(t);},emit(t,extra={}){const e={type:t,target:this,...extra};this.listeners.get(t)?.(e);return e;}});
  const document=target(),window=target(),surface=target();
  const safety=createPointerSafety({document,window,surface,readContext});
  const emit=(type,extra={})=>document.emit(type,{target:surface,pointerId:1,pointerType:'mouse',isPrimary:true,button:0,detail:1,clientX:10,clientY:10,...extra});
  return {safety,surface,document,window,emit,tap(){emit('pointerdown');emit('pointerup');return emit('click');}};
}
