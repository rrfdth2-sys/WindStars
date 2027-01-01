// Only the stock and branch running faces at the fixed side of S43.
// The registration is by object, never by handle, name or player coordinate.
import type R from "@dimforge/rapier3d-compat";
import type { S43Observation } from "../cartography/m02-s43-scoped-route";

type Read = () => { turnout: S43Observation; cartM: number; v:number; arm:string; occupied:boolean } | undefined;
type Entry = { read: Read; center: R.Vector; rotation: R.Rotation; half: R.Vector };
const fixed = new WeakMap<R.Collider,Entry>();
export function bindRunningFaces(faces: R.Collider[], read: Read) {
  for (const c of faces) {
    if (c.isValid() && !c.parent() && !c.isSensor() && c.isEnabled())
      fixed.set(c,{ read, center:c.translation(), rotation:c.rotation(), half:c.halfExtents() });
  }
}
function same(a:R.Vector,b:R.Vector) {
  return a.x===b.x && a.y===b.y && a.z===b.z;
}
function valid(w:R.World,c:R.Collider,e:Entry) {
  if (!c.isValid() || w.colliders.get(c.handle)!==c || c.parent() || !c.isEnabled() ||
      c.isSensor() || c.contactSkin()!==0 || c.collisionGroups()!==0xffffffff ||
      c.solverGroups()!==0xffffffff || c.shapeType()!==1 /* Rapier Cuboid */) return false;
  const q=c.rotation();
  return same(c.translation(),e.center) && same(q,e.rotation) && q.w===e.rotation.w &&
    same(c.halfExtents(),e.half);
}

// A controller can exhaust its contact iterations against the low front corner
// of a sloping rail without progressing by even its own clearance. Take the
// supporting planes at the actual starting capsule, not subsequent projected
// velocities. Keep horizontal heading, bound the complete step by the original
// walking distance, then let the same unfiltered controller solve it.
export function railWalkRequest(w:R.World, c:R.Collider, k:R.KinematicCharacterController,
                                velocity:R.Vector, dt:number, prior:R.Vector) {
  const count=k.numComputedCollisions();
  if (!(count>=2 && Number.isSafeInteger(count)) || !(dt>0) || !Number.isFinite(dt) || !k.computedGrounded()) return;
  const first=k.computedCollision(0)?.collider;
  const origin=first && fixed.get(first);
  if (!origin || !c.isValid() || !c.isEnabled() || c.isSensor() || w.colliders.get(c.handle)!==c) return;
  if (![velocity.x,velocity.y,velocity.z,prior.x,prior.y,prior.z].every(Number.isFinite)) return;
  const x=velocity.x*dt, z=velocity.z*dt, travel=Math.hypot(x,z);
  const gap=k.offset(), maxStep=k.autostepMaxHeight(), nudge=k.normalNudgeFactor();
  const angle=k.maxSlopeClimbAngle(), floor=Math.cos(angle), width=k.autostepMinWidth();
  if (!(velocity.y<=0 && velocity.y*dt>=-gap && gap>0 && maxStep && maxStep>0 &&
        nudge>0 && nudge<gap && angle>0 && angle<Math.PI/2 && travel>gap &&
        width && travel<=width && Math.hypot(prior.x,prior.y,prior.z)<gap)) return;
  const up=k.up();
  if (up.x!==0 || up.y!==1 || up.z!==0) return;
  const seen=new Set<R.Collider>();
  const from=c.translation(), rot=c.rotation(), shape=c.shape;
  const sole=from.y-c.halfHeight()-c.radius();
  if (![from.x,from.y,from.z,rot.x,rot.y,rot.z,rot.w,sole].every(Number.isFinite)) return;
  let rise=0;
  for(let i=0;i<count;i++){
    const hit=k.computedCollision(i), rail=hit?.collider;
    if (!hit || !rail || !(hit.normal1.y>=floor && Math.abs(hit.witness1.y-sole)<maxStep)) return;
    if (seen.has(rail)) continue;
    const entry=fixed.get(rail);
    if (!entry || entry.read!==origin.read || !valid(w,rail,entry)) return;
    seen.add(rail);
    const start=rail.contactShape(shape,from,rot,2*gap);
    if (!start || !(start.distance>=0 && start.normal1.y>=floor)) return;
    const n=start.normal1;
    rise=Math.max(rise,(nudge-x*n.x-z*n.z)/n.y);
  }
  if (!(rise>0 && rise<=maxStep && rise<=travel*Math.tan(angle))) return;
  // The turnout's update counter stays at zero before the first ride.
  // Use the live service and physical occupancy even before a driver update.
  let live:ReturnType<Read>;
  try { live=origin.read(); } catch { return; }
  if (!live || !Number.isFinite(live.cartM) || live.v!==0 ||
      live.arm!=="brake" || live.occupied!==false) return;
  const state=live.turnout;
  if (!state || !Number.isFinite(state.cartM) || !Number.isSafeInteger(state.tick) || state.tick<0 ||
      state.locked!=="main" || state.seated!=="main" || state.moving!==false ||
      state.railProved!==true || state.occupied!==false || state.speedMps!==0 ||
      (state.tick>0 && state.brakeHeld!==true)) return;
  const scale=travel/Math.hypot(travel,rise);
  const request={x:x*scale,y:rise*scale,z:z*scale};
  const end={x:from.x+request.x,y:from.y+request.y,z:from.z+request.z};
  // Require support at the destination as well. A nearby ledge, a wall,
  // an overhang or a newly arrived body must not turn into a free step.
  let supported=false;
  for (const rail of seen) {
    const contact=rail.contactShape(shape,end,rot,2*gap);
    if (!contact) continue;
    if (!(contact.distance>=0 && contact.normal1.y>=floor)) return;
    supported=true;
  }
  if (!supported || w.castShape(from,rot,request,shape,0,1,true,undefined,undefined,c)) return;
  return request;
}
