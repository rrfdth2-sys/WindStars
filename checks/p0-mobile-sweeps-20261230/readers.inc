// Private diagnostic only. Mirror 0.17.3's public getters in this single
// synchronous visitor. Never carry a value over to a later visit or step.
const enableScratch=import.meta.env.VITE_WS_PRIVATE_P0_SWEEP_VECTORS==="1";
const stockRead=enableScratch?{
 p:R.RigidBody.prototype.translation,n:R.RigidBody.prototype.nextTranslation,v:R.RigidBody.prototype.linvel,
 from:R.VectorOps.fromRaw,make:R.VectorOps.new
}:undefined;
type SweepPoint={x:number;y:number;z:number};
type RawSet=R.World["bodies"]["raw"];
function copyPoint(a:ReturnType<RawSet["rbLinvel"]>,out:SweepPoint){
 try{out.x=a.x;out.y=a.y;out.z=a.z;return out}
 finally{a.free()}
}
export function sweepReaders(w:R.World){
 const ref=stockRead;
 if(!ref||R.version()!=="0.17.3")return;
 const raw=w.bodies.raw,p={x:0,y:0,z:0},n={...p},v={...p};
 const current=(b:R.RigidBody)=>
  w.bodies.raw===raw&&(b as unknown as {rawSet?:RawSet}).rawSet===raw&&
  R.VectorOps.fromRaw===ref.from&&R.VectorOps.new===ref.make;
 return {
  position(b:R.RigidBody){
   const f=b.translation;
   return f===ref.p&&current(b)?copyPoint(raw.rbTranslation(b.handle),p):f.call(b);
  },
  target(b:R.RigidBody){
   const f=b.nextTranslation;
   return f===ref.n&&current(b)?copyPoint(raw.rbNextTranslation(b.handle),n):f.call(b);
  },
  velocity(b:R.RigidBody){
   const f=b.linvel;
   return f===ref.v&&current(b)?copyPoint(raw.rbLinvel(b.handle),v):f.call(b);
  }
 };
}
