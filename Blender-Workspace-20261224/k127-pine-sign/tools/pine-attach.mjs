// Reopen only an explicitly requested, fingerprinted review attachment.
// The source sign remains unmodified. Place the overlay in a new group.
const check=(value,msg)=>{if(!value)throw Error(msg);};
export async function openPineStudy(T,sign,bytes,{key,lod,sha256,reviewOnly=false}={}){
 check(reviewOnly===true,'Explicit isolated preview required');
 check(bytes instanceof Uint8Array&&bytes.length>0&&bytes.length<1500000,'Invalid bundle size');
 const raw=new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256',bytes));
 const hash=Array.from(raw,v=>v.toString(16).padStart(2,'0')).join('');
 check(sha256===hash,'Bundle hash mismatch');
 const input=JSON.parse(new TextDecoder().decode(bytes));
 check(input.schema==='windstars.pine.geometry.1'&&input.base==='63de75b59f15aaf1cebbc80daa60313360e010ab'&&
   input.scope==='isolated-visual-only'&&!input.approved&&!input.collision&&input.pointLights===0,'Invalid scope');
 check(input.anchor.id==='m02.silver-ridge.a.station-sign'&&sign.name===input.anchor.id,'Wrong sign');
 sign.updateWorldMatrix(true,false);
 check(sign.matrixWorld.elements.every((x,i)=>Math.abs(x-input.anchor.matrix[i])<1e-6),'Station moved');
 const [post,plate,text]=sign.children;
 check(sign.children.length===3&&post?.isMesh&&plate?.isMesh&&text?.isMesh&&text.material.map?.isTexture&&
   post.scale.equals(new T.Vector3(.12,1.2,.10))&&plate.scale.equals(new T.Vector3(1.16,.35,.07))&&
   text.position.equals(new T.Vector3(0,1.15,-.036)),'Missing original support');
 const study=input.studies.find(s=>s.key===key&&s.lod===lod);
 check(study&&['near','far'].includes(lod),'Unknown study or distance');
 const group=new T.Group();
 group.name='Pine / review only / '+key+' / '+lod;
 group.userData={reviewOnly:true,base:input.base,anchor:input.anchor.id,bundle:hash};
 group.matrixAutoUpdate=false;group.matrix.copy(sign.matrixWorld);
 const geo=new Map(),paint=new Map(),draws=new Map();
 for(const r of study.items){
   const id=r.geo+'/'+r.paint;
   if(!draws.has(id))draws.set(id,[]);
   draws.get(id).push(r);
 }
 for(const rows of draws.values()){
   const {geo:g,paint:p}=rows[0];
   if(!geo.has(g)){
     const def=input.geometry[g],buf=new T.BufferGeometry();
     buf.setAttribute('position',new T.Float32BufferAttribute(def.positions,3));
     if(def.uv)buf.setAttribute('uv',new T.Float32BufferAttribute(def.uv,2));
     buf.setIndex(def.indices);
     if(def.normals)buf.setAttribute('normal',new T.Float32BufferAttribute(def.normals,3));else buf.computeVertexNormals();
     buf.computeBoundingBox();buf.computeBoundingSphere();geo.set(g,buf);
   }
   if(!paint.has(p)){
      const prior=input.materials[p],config={color:prior.rgb,side:T.DoubleSide};
      paint.set(p,prior.basic?new T.MeshBasicMaterial(config):new T.MeshLambertMaterial(config));
   }
   const batch=new T.InstancedMesh(geo.get(g),paint.get(p),rows.length);
   batch.name=g+'/'+p;
   batch.userData.parts=rows.map(r=>r.name);
   rows.forEach((r,i)=>batch.setMatrixAt(i,new T.Matrix4().fromArray(r.matrix)));
   batch.instanceMatrix.needsUpdate=true;batch.computeBoundingBox();batch.computeBoundingSphere();group.add(batch);
 }
 group.updateMatrixWorld(true);
 let live=true;
 return {group,draws:draws.size,meshes:geo.size,paints:paint.size,release(){
   if(!live)return;
   live=false;group.removeFromParent();
   for(const obj of group.children)obj.dispose();
   group.clear();for(const g of geo.values())g.dispose();for(const p of paint.values())p.dispose();
 }};
}

// A separate, inspectable visual clone. In Four the post's front at -50 mm
// covers the text at -36 mm. Only relieve the hidden upper joint in the
// clone. Keep the base, back, plate, label and the actual host untouched.
export function makeReviewBackdrop(T,sign){
 check(sign.name==='m02.silver-ridge.a.station-sign'&&sign.children.length===3,'Unexpected sign');
 const [post,board,text]=sign.children;
 check(post.scale.equals(new T.Vector3(.12,1.2,.1))&&board.scale.equals(new T.Vector3(1.16,.35,.07))&&
    text.position.equals(new T.Vector3(0,1.15,-.036))&&post.position.y===.60,'Changed sign dimensions');
 sign.updateWorldMatrix(true,false);
 const copy=sign.clone(true),child=copy.children[0];
 copy.name='Review only / Pine sign joint';
 copy.matrixAutoUpdate=false;copy.matrix.copy(sign.matrixWorld);
 const low=board.position.y-board.scale.y/2;
 const half=post.scale.z/2,top=post.scale.y;
 const front=-board.scale.z/2+.006;
 const profile=new T.Shape();
 profile.moveTo(-half,0);profile.lineTo(half,0);profile.lineTo(half,top);
 profile.lineTo(front,top);profile.lineTo(front,low);profile.lineTo(-half,low);profile.closePath();
 const geo=new T.ExtrudeGeometry(profile,{depth:post.scale.x,bevelEnabled:false,steps:1});
 geo.rotateY(-Math.PI/2);geo.translate(post.scale.x*.5,0,0);
 child.geometry=geo;child.position.set(0,0,0);child.scale.set(1,1,1);
 child.userData={reviewOnly:true,joinery:true};
 copy.updateMatrixWorld(true);
 return {copy,release(){copy.removeFromParent();geo.dispose();}};
}
