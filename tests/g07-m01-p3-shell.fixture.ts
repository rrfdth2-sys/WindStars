import * as T from "three";
import R from "@dimforge/rapier3d-compat";
import { initPhysics, Physics } from "../src/physics";
import { compileContinuousTrialColumns } from "../studio/forge/volume-continuous";
// @ts-expect-error Exact JS metadata-only fixture, checked in its dedicated tests.
import { readM01IdentityLab } from "./g07-m01-identity.fixture.mjs";

export async function replay(columnRaw:string, cornerRaw:string, identityRaw?:string){
  await initPhysics();
  const q=await compileContinuousTrialColumns(columnRaw,cornerRaw);
  const g=new T.BufferGeometry();
  g.setAttribute("position",new T.Float32BufferAttribute(q.positions,3));
  g.setIndex(q.indices);
  g.computeVertexNormals();
  const stone=new T.Mesh(g,new T.MeshBasicMaterial({side:T.DoubleSide}));
  const phys=new Physics();
  const old=new Set<number>();
  phys.world.forEachCollider(c=>old.add(c.handle));
  phys.shell(q.positions,q.indices,0);
  const handles:number[]=[];
  phys.world.forEachCollider(c=>{if(!old.has(c.handle))handles.push(c.handle);});
  phys.world.updateSceneQueries();
  const cast=(x:number,y:number,z:number,n:number)=>{
    const d={x:0,y:n,z:0};
    const hit=phys.world.castRay(new R.Ray({x,y,z},d),12,true,undefined,undefined,undefined,undefined,c=>handles.includes(c.handle));
    const vis=new T.Raycaster(new T.Vector3(x,y,z),new T.Vector3(0,n,0),0,12).intersectObject(stone)[0];
    return {physics:hit?y+n*hit.timeOfImpact:null,mesh:vis?.point.y??null};
  };
  const rayGaps=[];
  const names=identityRaw===undefined?null:readM01IdentityLab(identityRaw);
  const ids:{probe:string;fixturePointMm:number[];sourcePointMm:number[];sourceId:string;sourceLayer:string;fixtureId:string;fixtureLayer:string;slot:string;scratchKey:string}[]=[];
  const named=(probe:string,x:number,y:number,z:number,key:string)=>{
    if(!names)return;
    const p=[x,y,z].map(n=>Math.round(n*1000));
    const source=names.toSource(p), f=names.toFixture(source);
    if(f.some((n:number,i:number)=>n!==p[i]))throw Error("G07_HOST_TRANSLATION_NOT_REVERSIBLE");
    const row=q.lookup(f[0]/1000,f[1]/1000,f[2]/1000);
    if(!row)throw Error("G07_HOST_MISSING_HIT_SLOT");
    const id=names.fromFixture(row.id,row.layer);
    if(names.fromSource(id.sourcePassageId,id.sourceLayer)!==id||id.slot!==key)
      throw Error("G07_HOST_SLOT_ALIAS");
    ids.push({probe,fixturePointMm:p,sourcePointMm:source,sourceId:id.sourcePassageId,sourceLayer:id.sourceLayer,
      fixtureId:id.fixtureRegionId,fixtureLayer:id.fixtureLayer,slot:id.slot,scratchKey:id.scratchKey});
  };
  // The stepped spacing includes near-edge samples on all four sides; exact
  // minimum across linear planes is independently derived from all shared corners.
  for(const x of [112.002,112.5,113.5,114.5,115.5,116.5,117.5,117.998])
    for(const z of [153.002,153.5,154.5,155.5,156.5,156.998]){
      const upper=cast(x,-4,z,-1), lower=cast(x,-15,z,1);
      rayGaps.push({x,z,upper,lower});
      if(names){
        if(upper.physics===null||lower.physics===null)throw Error("G07_HOST_PHYSICAL_SURFACE_MISSING");
        // Use the actual winning shell hit, offset 60mm into its own void.
        named("upper-floor-body",x,upper.physics+.06,z,"upper");
        named("lower-roof-body",x,lower.physics-.06,z,"lower");
      }
    }
  const walks=[];
  for(const opt of [{x:115,z:153.65,d:[0,2.1],key:"upper", goal:156.34},{x:112.65,z:155,d:[2.1,0],key:"lower",goal:117.34}]){
    const y=opt.key==="upper"?-4:-15;
    const row=q.lookup(opt.x,y,opt.z)!;
    const p=new T.Vector3(opt.x,row.floor+.02,opt.z);
    phys.warp(p);
    let ticks=0,lostSupport=0,escaped=0;
    for(;ticks<180&&(opt.key==="upper"?p.z:p.x)<opt.goal;ticks++){
       phys.move(p,new T.Vector3(opt.d[0],-.2,opt.d[1]),ticks/60);
       if(!phys.grounded)lostSupport++;
       if(q.lookup(p.x,p.y,p.z)?.id!==row.id)escaped++;
    }
    named("capsule-end",p.x,p.y+.05,p.z,opt.key);
    walks.push({key:opt.key,ticks,lostSupport,escaped,final:p.toArray(),ground:phys.grounded});
  }
  const browserRefusals:string[]=[];
  if(names)for(const fn of [
    ()=>names.fromSource("windstars.base.selenite","L-1"),
    ()=>names.fromSource("windstars.base.network.ore-line","L-1"),
    ()=>names.fromSource("windstars.save.2","L-1"),
    ()=>names.fromFixture("p3-generated-g07test-lower","L-1")]){
    try{fn();}catch(e){browserRefusals.push((e as Error).message);continue;}
    throw Error("G07_HOST_LEGACY_ALIAS_ACCEPTED");
  }
  return {rayGaps,walks,shellColliderCount:handles.length,triangles:q.indices.length/3,
    ...(names?{identity:{ids,browserRefusals,scope:"test-only; no storage, game label, native ID or route changes"}}:{})};
}
