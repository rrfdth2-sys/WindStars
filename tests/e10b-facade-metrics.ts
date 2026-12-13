// Assurance from exact local world geometry, not from a disconnected mock panel.
import * as T from "three";
export function facadeContact(
  scene:T.Scene,substrate:T.Object3D,assets:T.Object3D,id:string,anchorX:number,y:number,z:number,side:number
) {
 const model:T.InstancedMesh[]=[];
 assets.traverse(m=>{if(m instanceof T.InstancedMesh&&m.name.includes(id+"/"))model.push(m)});
 const from=new T.Vector3(anchorX+side*2.6,y,z), direction=new T.Vector3(-side,0,0);
 const ray=new T.Raycaster(from,direction,0,3.1);
 // The game merges the inn's opaque construction into spatial Lambert
 // batches; the subtree retains window glass, lights and dynamic doors.
 // Measure the very triangles actually drawn, restricted to the known
 // weather-side facade strip and existing timber house's baked RGBs.
 const wallMeshes:T.Mesh[]=[];
 const [hx,hy,hz]=substrate.getWorldPosition(new T.Vector3()).toArray();
 for(const m of scene.children)if(m instanceof T.Mesh&&!(m instanceof T.InstancedMesh)&&m.visible&&
    m.material instanceof T.MeshLambertMaterial&&m.material.vertexColors&&m.geometry.attributes.color)wallMeshes.push(m);
 const palette=[0x764137,0x502f36,0xc57645,0xffdfaf,0xe2ae59,0x999895].map(x=>new T.Color(x));
 const tint=new T.Color(),normal=new T.Vector3();
 const wallHits=ray.intersectObjects(wallMeshes,false).filter(hit=>{
  if(!(hit.object instanceof T.Mesh)||!hit.face)return false;
  const face=(hit.point.x-hx)*side;
  if(face<5.82||face>6.29||Math.abs(hit.point.z-hz)>5.35||hit.point.y<hy||hit.point.y>hy+7.15)return false;
  normal.copy(hit.face.normal).transformDirection(hit.object.matrixWorld);
  if(Math.abs(normal.x)<.96)return false;
  tint.fromBufferAttribute(hit.object.geometry.attributes.color,hit.face.a);
  return palette.some(c=>Math.abs(c.r-tint.r)+Math.abs(c.g-tint.g)+Math.abs(c.b-tint.b)<.0001);
 });
 const mats=[...new Set(model.flatMap(m=>Array.isArray(m.material)?m.material:[m.material]))];
 const sides=mats.map(m=>m.side);
 let rear:number|null=null;
 try{
  for(const m of mats)m.side=T.DoubleSide; // ray only; restored before any renderer pass
  const hits=ray.intersectObjects(model,false);
  rear=hits.at(-1)?.point.x??null;
 }finally{mats.forEach((m,i)=>{m.side=sides[i]});}
 const support=wallHits[0]?.point.x??null;
 return {
  opaqueSupport:wallHits.length>0,artistMesh:model.length,
  rear,support,anchorGap:support===null?null:(anchorX-support)*side,
  rearGap:rear===null||support===null?null:(rear-support)*side,
  wallSamples:wallHits.length,backingGeometry:"rendered opaque timber-house batch, house palette and local facade strip",y,z
 };
}
