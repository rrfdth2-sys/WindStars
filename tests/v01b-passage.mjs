// Test-only observer. Native animate() drives both simulation and rendering.
// A fixed-rate RAF input makes adjacent view samples comparable; it is not an FPS measurement.
import { Vector2, Vector3, Raycaster } from 'three';
import R from '@dimforge/rapier3d-compat';

export async function passage(id, direction, hz = 30) {
  const { probe } = lots.select(id);
  const { p, camera, game, renderer, hero, phys } = debug;
  const leaf = probe.leafCollider || probe.colliders.at(-1);
  const through = direction==="in" || direction==="out";
  const rows = [], dir = direction==="in" || direction==="approach" ? -1 : 1;
  const start = performance.now(), ray = new Raycaster();
  const target = direction==="in" ? -2.12 : direction==="leave" ? 3.55 : lots.select(id).stopM;
  const eye = new Vector3(), vec = new Vector3();
  const table = 'simStep,renderFrame,relativeZ,avatarInside,boomM,cameraStepM,angleDeg,leafDistanceM,leafContainsLens,nearClips,centralHit,grounded,avatarLayer';
  const stats = {id,direction,hz,table,rows,transitions:0,maxMoveM:0,maxBoomChangeM:0,maxAngleDeg:0,minDoorGapM:1e9,intersections:0,nearHits:0,centralHits:0};
  function sample() {
    const local=probe.toLocal(p);
    const relative=local.z-probe.entry.z;
    const inside=probe.inside(p);
    const past=rows.at(-1);
    if(past && Boolean(past[3])!==inside)stats.transitions++;
    const boom=camera.position.distanceTo(eye.copy(hero.root.position).add(new Vector3(0,1.46,0)));
    const d=prev?camera.position.distanceTo(prev.pos):0;
    const a=prev?camera.quaternion.angleTo(prev.q)*180/Math.PI:0;
    const hit=leaf.projectPoint(camera.position,true);
    const prism=camera.position.distanceTo(vec.copy(hit.point));
    let clips=0,centre=0;
    for(let i=0;i<11;i++)for(let j=0;j<7;j++){
      ray.setFromCamera(new Vector2(i*.2-1,j/3-1),camera);
      const ro=ray.ray.origin,rd=ray.ray.direction;
      const depth=camera.near / -vec.copy(rd).applyQuaternion(camera.quaternion.clone().invert()).z;
      const t=leaf.castRay(new R.Ray(ro,rd),boom,true);
      if(t>=0&&t<=depth)clips++;
      if(i===5&&j===3&&t>=0)centre++;
    }
    if(![boom,d,a,prism,relative].every(Number.isFinite)||probe.state().phase!==+through || !phys.grounded)throw Error('invalid or interrupted door pass');
    if(past && !(renderer.info.render.frame>past[1])) throw Error('missing host frame');
    stats.maxMoveM=Math.max(stats.maxMoveM,d);
    stats.maxBoomChangeM=Math.max(stats.maxBoomChangeM,past?Math.abs(boom-past[4]):0);
    stats.maxAngleDeg=Math.max(stats.maxAngleDeg,a);
    stats.minDoorGapM=Math.min(stats.minDoorGapM,prism);
    stats.intersections+=+hit.isInside;stats.nearHits+=clips;stats.centralHits+=centre;
    rows.push([lots.trace.steps,renderer.info.render.frame,relative,+inside,boom,d,a,prism,+hit.isInside,clips,centre,+phys.grounded,+camera.layers.isEnabled(1)].map(n=>+n.toFixed(6)));
    prev={pos:camera.position.clone(),q:camera.quaternion.clone()};
    return relative;
  }
  let prev;
  pilot.drive(0);
  window.tick(start);
  let z=sample(),i=0,held=0;
  try{
    for(i=1;i<=140;i++){
      const first=dir*(target-z);
      const speed=Math.hypot(game.v.x,game.v.z);
      const pressed=first>.036+speed*.070;
      pilot.drive(0,pressed ? [dir<0?'KeyW':'KeyS']:[]);
      window.tick(start+1000*i/hz);
      z=sample();
      if(stats.transitions===1 && !stats.picture && window.__passageFrame){
        stats.picture=await window.__passageFrame(id+"-"+direction);
      }
      held=pressed?0:held+1;
      if(held>=5 && Math.abs(target-z)<.2)break;
    }
  }finally{pilot.drive(0);}
  stats.peakDegPerSec=stats.maxAngleDeg*hz;
  stats.ended=z;
  stats.simulatedSeconds=(rows.length-1)/hz;
  if (i>140 || stats.transitions!==+through || rows.at(-1)[3] !== +(direction==="in"))throw Error('incomplete crossing '+JSON.stringify([id,direction,z,i,stats.transitions,rows.at(-1)]));
  return stats;
}
