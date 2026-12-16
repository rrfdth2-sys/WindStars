import * as T from "three";
import R from "@dimforge/rapier3d-compat";

export type ReturnMesh={id:string;positions:readonly number[];indices:readonly number[];color:number};

/** One transformed-to-Float32 vertex stream for rendering and queries. Mount
 * only after validating the entire batch so a late bad mesh cannot leave a
 * partial traversable structure. */
export function prepareReturnMeshes(data:readonly ReturnMesh[]){
  if(!data.length||data.length>512)throw Error("M02 empty/oversized structural mesh batch");
  const keys=new Set<string>();
  let vertices=0,faces=0;
  return data.map(({id,positions,indices,color})=>{
    if(!/^[a-z0-9_.-]{1,96}$/.test(id)||keys.has(id)||!Number.isSafeInteger(color)||color<0||color>0xffffff||
      positions.length<9||positions.length%3||indices.length<3||indices.length%3)
      throw Error("M02 invalid structural mesh "+id);
    keys.add(id);
    const count=positions.length/3;
    if((vertices+=count)>100000||(faces+=indices.length/3)>150000||
      positions.some(x=>!Number.isFinite(x)||Math.abs(x)>1600)||
      indices.some(x=>!Number.isSafeInteger(x)||x<0||x>=count))
      throw Error("M02 out-of-range structural mesh "+id);
    const p=new Float32Array(positions),i=new Uint32Array(indices);
    for(let k=0;k<i.length;k+=3){
      const a=i[k]*3,b=i[k+1]*3,c=i[k+2]*3;
      const x=p[b]-p[a],y=p[b+1]-p[a+1],z=p[b+2]-p[a+2];
      const u=p[c]-p[a],v=p[c+1]-p[a+1],w=p[c+2]-p[a+2];
      if(Math.hypot(y*w-z*v,z*u-x*w,x*v-y*u)<1e-7)
        throw Error("M02 degenerate physical face "+id+"/"+k/3);
    }
    return {id,positions:p,indices:i,color};
  });
}

export type ReturnSharedOrigins=ReadonlyMap<string,readonly [number,number,number]>;
export function mountReturnMeshes(scene:T.Scene,world:R.World,batch:ReturnType<typeof prepareReturnMeshes>,
 rebase=false,sharedOrigins?:ReturnSharedOrigins,verifiedSteelFrame=false){
  // The upstream Forge contract may name the same integer reference for
  // different owned steel bodies meeting at a face. Do not move either world
  // mesh; only perform its native Float32 subtraction in the shared frame.
  // Reject before creating anything, not after a partial installation.
  for(const {id,positions} of batch){
    const ref=sharedOrigins?.get(id);
    if(ref&&(ref.length!==3||ref.some(x=>!Number.isSafeInteger(x)||Math.abs(x)>1600)||
      positions.some((x,n)=>Math.abs(x-ref[n%3])>64&&!(verifiedSteelFrame&&ref.join(",")==="192,16,192"&&Math.fround(x-ref[n%3])+ref[n%3]===x))))throw Error("M02 invalid prescribed native reference "+id);
  }
  const root=new T.Group();
  root.name="m02.return-heavy-sample";
  const colliders=new Map<string,R.Collider>();
  const mats=new Map<number,T.MeshLambertMaterial>();
  for(const {id,positions,indices,color} of batch){
    if(!mats.has(color))mats.set(color,new T.MeshLambertMaterial({color,side:T.DoubleSide}));
    const geom=new T.BufferGeometry();
    geom.setAttribute("position",new T.BufferAttribute(positions,3));
    geom.setIndex(new T.BufferAttribute(indices,1));
    geom.computeVertexNormals();
    const mesh=new T.Mesh(geom,mats.get(color));mesh.name=id;mesh.receiveShadow=true;root.add(mesh);
    const prescribed=sharedOrigins?.get(id),o=prescribed?[...prescribed]:[0,0,0];
    if(!prescribed&&rebase)for(let n=0;n<positions.length;n++)o[n%3]+=positions[n]/(positions.length/3);
    const local=rebase||prescribed?positions.map((x,n)=>x-o[n%3]):positions;
    const c=world.createCollider(R.ColliderDesc.trimesh(local,indices,R.TriMeshFlags.FIX_INTERNAL_EDGES).setTranslation(o[0],o[1],o[2]));
    colliders.set(id,c);
  }
  scene.add(root);
  world.updateSceneQueries();
  return {root,colliders};
}
