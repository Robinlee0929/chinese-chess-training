// Automatic framing changes projection only. Explicit Fit resets zoom, never target/lock/game state.
// Fit the entire slab + piece-height envelope in a stable, unobstructed pixel rectangle.
export function createBoardFraming({THREE,camera,controls,container,bounds,safeRect,active,cancelCameraMotion,initialDistance}) {
  const reference=camera.clone(),corners=[];
  for(const x of [-bounds.x,bounds.x])for(const y of [bounds.bottom,bounds.top])for(const z of [-bounds.z,bounds.z])corners.push(new THREE.Vector3(x,y,z));
  let referenceDistance=initialDistance,lastKey='';
  function frame(force=false){
    const w=container.clientWidth,h=container.clientHeight;if(!w||!h)return;
    const direction=camera.position.clone().sub(controls.target).normalize();
    const enabled=active(),rect=safeRect(w,h);
    const key=JSON.stringify([w,h,enabled,rect,direction.toArray(),controls.target.toArray(),referenceDistance]);
    if(!force&&key===lastKey)return;lastKey=key;
    camera.aspect=w/h;
    if(!enabled){
      camera.fov=Math.max(38,THREE.MathUtils.radToDeg(2*Math.atan(Math.tan(THREE.MathUtils.degToRad(55/2))/camera.aspect)));
      camera.updateProjectionMatrix();return;
    }
    if(rect.right<=rect.left||rect.bottom<=rect.top)return;
    // Use a reference distance, not the current zoom: OrbitControls zoom remains effective.
    reference.position.copy(controls.target).addScaledVector(direction,referenceDistance);
    reference.up.copy(camera.up);reference.lookAt(controls.target);reference.updateMatrixWorld(true);
    const vertices=corners.map(p=>p.clone().applyMatrix4(reference.matrixWorldInverse));
    if(vertices.some(v=>!Number.isFinite(v.z)||-v.z<=camera.near))return;
    const slopes=vertices.map(v=>({x:v.x/-v.z,y:v.y/-v.z}));
    const minX=Math.min(...slopes.map(v=>v.x)),maxX=Math.max(...slopes.map(v=>v.x));
    const minY=Math.min(...slopes.map(v=>v.y)),maxY=Math.max(...slopes.map(v=>v.y));
    const x0=2*rect.left/w-1,x1=2*rect.right/w-1,y0=1-2*rect.bottom/h,y1=1-2*rect.top/h;
    const halfY=Math.max((maxY-minY)/(y1-y0),(maxX-minX)/((x1-x0)*camera.aspect));
    camera.fov=THREE.MathUtils.radToDeg(2*Math.atan(halfY));camera.updateProjectionMatrix();
    // Off-axis projection centers the actual projected board envelope, not the canvas element.
    camera.projectionMatrix.elements[8]=((minX+maxX)/2)/(halfY*camera.aspect)-(x0+x1)/2;
    camera.projectionMatrix.elements[9]=((minY+maxY)/2)/halfY-(y0+y1)/2;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  }
  return {frame,preset(distance){referenceDistance=distance;lastKey='';},
    fit(){
      cancelCameraMotion();
      const direction=camera.position.clone().sub(controls.target).normalize();
      // Keep this preset's safe distance (14.2 top / 14.8 others), also on reload.
      camera.position.copy(controls.target).addScaledVector(direction,referenceDistance);
      camera.updateMatrixWorld(true);frame(true);
    }};
}
