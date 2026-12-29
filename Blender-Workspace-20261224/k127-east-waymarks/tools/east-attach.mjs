// Adapter for an isolated Three.js study. No UI, routes, installation or maps.
const check=(v,message)=>{if(!v)throw Error(message);};
async function digest(bytes){
 const out=new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256',bytes));
 return [...out].map(x=>x.toString(16).padStart(2,'0')).join('');
}
export async function openWaymarks(T,{bytes,atlas,loadImage,proof,lod,reviewOnly=false}){
 check(reviewOnly===true,'Review-only group required');
 check(['near','far'].includes(lod),'Unsupported LOD');
 check(bytes instanceof Uint8Array&&bytes.length<1e6&&atlas instanceof Uint8Array&&atlas.length<1e6,'Invalid payload');
 check(await digest(bytes)===proof.geometrySHA256&&await digest(atlas)===proof.atlasSHA256,'Review asset changed');
 const m=JSON.parse(new TextDecoder().decode(bytes));
 check(m.schema==='windstars.east-walk.geometry.1'&&m.scope==='isolated-review-only'&&
   m.base==='63de75b59f15aaf1cebbc80daa60313360e010ab'&&m.approved===false&&m.collision===false&&m.lights===0,'Forbidden scope');
 check(m.surveySHA256===proof.surveySHA256&&m.atlasSHA256===proof.atlasSHA256,'Stale survey');
 const group=new T.Group();
 group.name='东坡 · 双路标 · '+lod;group.userData={reviewOnly:true,surveySHA256:proof.surveySHA256};
 const geos=new Map(),paints=new Map(),batches=new Map();
 const texture=new T.Texture(await loadImage(atlas));
 check(texture.image.width===1024&&texture.image.height===640,'Unexpected label atlas');
 texture.name='East walk / 两地共用';texture.colorSpace=T.SRGBColorSpace;texture.needsUpdate=true;
 let active=true;
 const release=()=>{
    if(!active)return;
    group.removeFromParent();for(const batch of group.children)batch.dispose();
    group.clear();for(const mesh of geos.values())mesh.dispose();for(const mat of paints.values())mat.dispose();
    texture.dispose();active=false;
 };
 try{
   const rows=m.items.filter(q=>q.lod===lod);
   check(rows.length>0&&rows.length<180&&new Set(rows.map(q=>q.site)).size===2,'Missing site');
   for(const r of rows){
     const key=r.mesh+'/'+r.paint;
     if(!batches.has(key))batches.set(key,[]);
     batches.get(key).push(r);
   }
   for(const [name,list] of batches){
     const {mesh,paint}=list[0];
     if(!geos.has(mesh)){
       const g=m.geometry[mesh],obj=new T.BufferGeometry();
       for(const [attr,arr,n] of [['position',g.positions,3],['normal',g.normals,3],['uv',g.uv,2]])
         obj.setAttribute(attr,new T.Float32BufferAttribute(arr,n));
       obj.setIndex(g.indices);obj.computeBoundingSphere();geos.set(mesh,obj);
     }
     if(!paints.has(paint)){
       const mat=m.materials[paint];
       const x=mat.atlas?new T.MeshBasicMaterial({map:texture}):new T.MeshLambertMaterial({color:mat.rgb});
       x.name=paint;paints.set(paint,x);
     }
     const inst=new T.InstancedMesh(geos.get(mesh),paints.get(paint),list.length);
     inst.name=name;inst.userData.ids=list.map(r=>r.site+'/'+r.id);
     list.forEach((r,i)=>inst.setMatrixAt(i,new T.Matrix4().fromArray(m.anchors[r.site]).multiply(new T.Matrix4().fromArray(r.local))));
     inst.instanceMatrix.needsUpdate=true;inst.computeBoundingBox();inst.computeBoundingSphere();
     group.add(inst);
   }
   group.updateMatrixWorld(true);
   return {group,release};
 }catch(e){release();throw e;}
}
