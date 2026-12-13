import * as T from "three";
type ProbeArt = { id:string; center:[number,number,number]; height:number; width:number; depth:number };
export function artwork(root:T.Group, camera:T.PerspectiveCamera, renderer:T.WebGLRenderer, scene:T.Scene, art:ProbeArt) {
 const mesh=sortParts(root,art.id);
 if(!mesh.length)throw Error("Chosen asset not present in actual scene: "+art.id);
 root.updateMatrixWorld(true);
 const bounds=new T.Box3();
 for(const m of mesh) bounds.expandByObject(m);
 const actual=bounds.getSize(new T.Vector3());
 const opacity=mesh.every(m => (Array.isArray(m.material)?m.material:[m.material]).every(mat=>!mat.transparent&&mat.opacity===1));
 const pigment=mesh.every(m => (Array.isArray(m.material)?m.material:[m.material]).every(mat=>mat.customProgramCacheKey().includes("pigment")));
 const t=Math.max(art.height,art.width,art.depth);
 const center=new T.Vector3(...art.center);
 center.y+=art.height*.45;
 const orbit=[[-.65,.78,1.5],[.82,.84,-1.3]];
 const sides=[];
 for(const p of orbit){
  camera.position.copy(center).addScaledVector(new T.Vector3(...p),Math.max(.85,t*1.85));
  camera.lookAt(center);camera.updateMatrixWorld(true);
  let hits=0;
  for (const dy of [-.3,-.12,.05,.17,.3]) for (const dx of [-.3,-.15,.0,.15,.3]) {
    const point=center.clone().add(new T.Vector3(dx*t,dy*t,0));
    const ray=new T.Raycaster(camera.position,point.sub(camera.position).normalize(),0,8);
    if(ray.intersectObjects(mesh).length)hits++;
  }
  renderer.info.reset();
  renderer.render(scene,camera);
  renderer.getContext().finish();
  sides.push({hits,frameCalls:renderer.info.render.calls,valid:!renderer.getContext().isContextLost()});
 }
 let triangles=0;
 for(const m of mesh)triangles+=(m.geometry.index?.count??m.geometry.attributes.position.count)/3;
 return {triangles,draws:mesh.length,dimensions:actual.toArray(),bottom:bounds.min.y,opaque:opacity,pigment,sides};
}
function sortParts(root:T.Group,id:string){
 const arr:T.InstancedMesh[]=[];
 root.traverse(o=>{if(o instanceof T.InstancedMesh&&o.name.includes(id+"/"))arr.push(o);});
 return arr;
}
