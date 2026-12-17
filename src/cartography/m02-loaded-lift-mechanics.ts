import * as T from "three";
import R from "@dimforge/rapier3d-compat";
import type { RailVec } from "./rail-line";
import {longShaftRise,type LongShaftPlan} from "../../studio/forge/m02-long-shaft";

type Side = "low" | "high";
type Specs = Readonly<{ center: RailVec; forward: RailVec; riseM: number; deckLengthM: number; deckWidthM: number; gaugeM: number }>;
type Commands = Readonly<{ gateCommand: Side | "closed"; berthLockCommand: Side | null; chockCommand: boolean; y: number }>;
const Box = new T.BoxGeometry(1, 1, 1);
const qaxis = new T.Vector3(0, 1, 0);
const approach = (x: number, to: number, d: number) => x + Math.sign(to - x) * Math.min(Math.abs(to - x), d);

/** Fixture adapter only: no physics step, cart teleport, or route permission.
 * The caller supplies a readback of the actual mounted platform's rail datum
 * (not the command). The caller also owns true cart presence/clearance. */
export function mountM02LoadedLiftMechanics(scene: T.Group, world: R.World, spec: Specs,
    platformDatumWorld: () => RailVec, start: Side = "low",lab?:LongShaftPlan) {
  const { center, forward, riseM, deckLengthM, deckWidthM, gaugeM } = spec;
  if (![...center, ...forward, riseM, deckLengthM, deckWidthM, gaugeM].every(Number.isFinite) ||
      Math.abs(forward[1]) > 1e-6 || Math.abs(Math.hypot(forward[0],forward[2])-1)>1e-6 ||
      riseM < 1.6 || riseM > longShaftRise(lab,riseM) || deckLengthM < 3.28 || deckWidthM < 1.88 || gaugeM < .6 || gaugeM > deckWidthM-.7)
    throw Error("invalid loaded lift fixture dimensions");
  const yaw = -Math.atan2(forward[2], forward[0]);
  const quaternion = new T.Quaternion().setFromAxisAngle(qaxis, yaw);
  const origin = new T.Vector3(...center);
  const group = new T.Group(); group.name = "M02 loaded lift landing fixtures"; scene.add(group);
  // The meshes and fixed colliders use identical world poses and extents.
  // A physics tick is not run by this adapter; the world remains host-owned.
  const materials = new Map<number,T.MeshLambertMaterial>(), own=new Set<number>();
  function fixture(id: string, local: RailVec, size: RailVec, color: number) {
    let mat = materials.get(color);
    if (!mat) { mat = new T.MeshLambertMaterial({ color }); materials.set(color, mat); }
    const m = new T.Mesh(Box, mat); m.name=id; m.quaternion.copy(quaternion); m.scale.set(...size); group.add(m);
    const c = world.createCollider(R.ColliderDesc.cuboid(size[0]/2,size[1]/2,size[2]/2).setRotation(quaternion));
    own.add(c.handle);
    const actualAt = () => {
      const p=c.translation();
      return new T.Vector3(p.x,p.y,p.z).sub(origin).applyAxisAngle(qaxis,-yaw);
    };
    const set = (y: number, z=local[2]) => {
      m.position.set(local[0],y,z).applyQuaternion(quaternion).add(origin);
      c.setTranslation(m.position);
    };
    set(local[1]);
    return {m,c, actualAt,set, y:local[1],z:local[2]};
  }
  const h=deckLengthM/2,w=deckWidthM/2;
  const decks=[0,riseM] as const;
  const sides=["low","high"] as const;
  // Each landing has its own barrier. They never ride the cage or become
  // falsely "open" at the opposite landing.
  const gateTravel=2.55;
  const panels=decks.map((base,i)=>{
    const x=(i===0?-1:1)*(h+.15);
    for(const sign of [-1,1])
      fixture("landing-guide",[x,base+1.85,sign*(w+.05)],[.18,3.82,.15],0x526166);
    return [.28,.68,1.08].map(v=>fixture("landing-bar",[x,base+v,0],[.11,.105,deckWidthM+.02],0xe5ac54));
  });
  const bolts=decks.map((base,i)=>{
    const x=(i===0?-1:1)*(h-.4);
    fixture("landing-lock-body",[x,base-.20,w+.41],[.18,.20,.35],0x53626b);
    return fixture("landing-lock-pin",[x,base-.20,w+.26],[.093,.10,.27],0xb88c56);
  });
  const retracted=w+.26,engaged=w+.06; // ~75mm overlap of moving sill face at lock plane
  const shoeY=.31,shoeDown=-.06;
  const chocks=[-.99,.99].flatMap(x=>[-gaugeM/2,gaugeM/2].map(z=>
    fixture("wheel-chock",[x,shoeDown,z],[.074,.12,.105],0xb6924a)));
  const gatePosition=[start==="low"?1:0,start==="high"?1:0];
  const lockPosition=[start==="low"?1:0,start==="high"?1:0];
  let shoe=0;
  const eps=.004;
  function render(y:number){
    panels.forEach((bars,i)=>bars.forEach(f=>f.set(f.y+gateTravel*gatePosition[i])));
    bolts.forEach((f,i)=>f.set(f.y,retracted+(engaged-retracted)*lockPosition[i]));
    chocks.forEach(f=>f.set(y+shoeDown+(shoeY-shoeDown)*shoe));
  }
  render(start==="low"?0:riseM);
  function read(){
    const p=platformDatumWorld();
    const deck = new T.Vector3(...p).sub(origin).applyAxisAngle(qaxis,-yaw);
    const pair = (test:(i:0|1)=>boolean):[boolean,boolean]=>[test(0),test(1)];
    const allBars=(i:0|1,open:boolean)=>panels[i].every(f=>
      Math.abs(f.actualAt().y-(f.y+(open?gateTravel:0)))<eps);
    const aligned=pair(i=>Math.hypot(deck.x,deck.y-decks[i],deck.z)<.012);
    return {
      aligned,
      gateClosed:pair(i=>allBars(i,false)),
      gateOpen:pair(i=>allBars(i,true)),
      berthLock:pair(i=>aligned[i]&&Math.abs(bolts[i].actualAt().z-engaged)<eps),
      boltExtensionM:bolts.map(f=>Math.max(0,retracted-f.actualAt().z)),
      allBoltsClear:bolts.every(f=>Math.abs(f.actualAt().z-retracted)<eps),
      chockLocked:chocks.every(f=>Math.abs(f.actualAt().y-(deck.y+shoeY))<eps),
      chockClear:chocks.every(f=>Math.abs(f.actualAt().y-(deck.y+shoeDown))<eps)
    };
  }
  function step(dt: number, command: Commands) {
    if (!(dt>0&&dt<=.05) || !Number.isFinite(command.y) || command.y<0 || command.y>riseM+1e-5)
      throw Error("invalid loaded lift fixture step");
    const actual=read();
    // Never expose an opening solely from a host request. The physical
    // centre must be aligned and the corresponding pin must be engaged.
    sides.forEach((side,i)=>{
      gatePosition[i]=approach(gatePosition[i],
        command.gateCommand===side&&actual.berthLock[i]?1:0,dt/.48);
      const selected=command.berthLockCommand===side&&actual.aligned[i];
      // In-place pin release is delayed until that barrier is visibly shut.
      if(selected||actual.gateClosed[i])
        lockPosition[i]=approach(lockPosition[i],selected?1:0,dt/.28);
    });
    shoe=approach(shoe,command.chockCommand?1:0,dt/.24);
    render(command.y);
    return read();
  }
  return {group,read,step,owns:(c:R.Collider)=>own.has(c.handle)};
}
