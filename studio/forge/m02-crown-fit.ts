import * as T from "three";

// Opt-in post-placement edit for original stock tree batches. No new draw,
// material, texture, proxy, geometry or LOD. Compile all writes before the
// first store; an absent slot / stale transform invalidates the entire lot.
export type CrownPose={yawDeg:number; foliageXYZ:readonly number[]};
export type CrownRecipe={
  schema:"windstars.m02.stock-crown.v1";
  source:{terrain:string;stock:string;owner:string;plots:string};
  rows:readonly {plot:number;original:readonly number[];rootM:readonly number[];
    kind:string;near:CrownPose;far?:CrownPose}[];
};
const ensure=(ok:unknown,reason:string)=>{if(!ok)throw Error("M02 foliage fit: "+reason)};
const frame=(item:CrownRecipe["rows"][number],p:CrownPose,leaf:boolean)=>{
  const [,,,angle]=item.original;
  const m=new T.Matrix4().makeRotationY(angle+p.yawDeg*Math.PI/180);
  const s=1.24*item.original[2];
  m.scale(new T.Vector3(s,s,s));
  if(leaf)m.scale(new T.Vector3().fromArray(p.foliageXYZ));
  return m.setPosition(new T.Vector3().fromArray(item.rootM));
};
const rootKey=(x:number,z:number)=>Math.fround(x)+":"+Math.fround(z);
const matches=(a:T.Matrix4,b:T.Matrix4)=>
  a.elements.every((v,i)=>Math.abs(v-Math.fround(b.elements[i]))<.000001);
const normal:CrownPose={yawDeg:0,foliageXYZ:[1,1,1]};
type Row=CrownRecipe["rows"][number];
type Change={part:T.InstancedMesh;i:number;prior:T.Matrix4;next:T.Matrix4};

export function fitStockCrowns(scene:T.Scene,recipe:CrownRecipe,actual:CrownRecipe["source"],
  survey:readonly (readonly number[])[]){
  ensure(recipe.schema==="windstars.m02.stock-crown.v1"&&recipe.rows.length>0,"invalid recipe");
  for(const k of ["terrain","stock","owner","plots"] as const)
    ensure(/^[a-f0-9]{64}$/.test(actual[k])&&recipe.source[k]===actual[k],"fingerprint "+k);
  const sites=new Map<string,Row>(),seen=new Set<string>(),jobs:Change[]=[];
  for(const r of recipe.rows){
    const row=survey[r.plot];
    ensure(Number.isInteger(r.plot)&&row&&row.length===5&&r.original.length===row.length&&
      row.every((n,i)=>Number.isFinite(n)&&r.original[i]===n),"stale plot");
    ensure(r.rootM.length===3&&r.rootM.every(Number.isFinite)&&r.rootM[0]===row[0]&&r.rootM[2]===row[1],"moved root");
    const key=rootKey(row[0],row[1]);ensure(!sites.has(key)&&["CommonTree_1","Pine_2"].includes(r.kind),"duplicate or missing kind");
    for(const p of [r.near,r.far??r.near]){
      const [x,y,z]=p.foliageXYZ;
      ensure(Number.isFinite(p.yawDeg)&&Math.abs(p.yawDeg)<=180&&p.foliageXYZ.length===3&&
        p.foliageXYZ.every(Number.isFinite)&&x>=.6&&z>=.6&&y>=.97&&x<=1&&y<=1&&z<=1,"invalid shape");
    }
    sites.set(key,r);
  }
  for(const part of scene.children){
    if(!(part instanceof T.InstancedMesh)||!/^cc0\/(CommonTree|Pine)/.test(part.name))continue;
    const [,variant,kind]=part.name.split("/");
    for(let i=0;i<part.count;i++){
      const prior=new T.Matrix4();part.getMatrixAt(i,prior);
      const r=sites.get(rootKey(prior.elements[12],prior.elements[14]));if(!r)continue;
      const far=variant!==kind;
      ensure(kind===r.kind&&(!far||variant===(r.kind==="Pine_2"?"Pine_5":"CommonTree_5")),"wrong LOD");
      const name=Array.isArray(part.material)?"":part.material.name;
      const leaf=name===(r.kind==="Pine_2"?"Leaves_Pine":"Leaves_NormalTree");
      ensure(leaf||name==="Bark_NormalTree","material mismatch");
      const identity=[r.plot,variant,name].join(":");
      ensure(!seen.has(identity)&&matches(prior,frame(r,normal,false)),"unexpected transform or duplicate");
      seen.add(identity);
      const next=frame(r,far?r.far??r.near:r.near,leaf);
      jobs.push({part,i,prior,next});
    }
  }
  ensure(jobs.length===recipe.rows.length*4,"incomplete tree");
  function apply(revert:boolean){
    const checked=new T.Matrix4();
    for(const {part,i,prior,next} of jobs){
      part.getMatrixAt(i,checked);ensure(matches(checked,revert?next:prior),"concurrent edit");
    }
    for(const {part,i,prior,next} of jobs)part.setMatrixAt(i,revert?prior:next);
    for(const batch of new Set(jobs.map(q=>q.part))){
      batch.instanceMatrix.needsUpdate=true;
      batch.computeBoundingSphere();if(batch.boundingBox)batch.computeBoundingBox();
    }
  }
  apply(false);
  return {matrices:jobs.length,restore:()=>apply(true)};
}
