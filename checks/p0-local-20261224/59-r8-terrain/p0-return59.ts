// R8's fixed return structures already have world-space Float32 positions
// and smooth normals. Keep their exact material objects and per-mesh culling.
// Concatenate attributes once. Only the camera-specific index order can vary.
import * as T from "three";

const identity=new T.Matrix4();
type Piece={
  mesh:T.Mesh; p:T.BufferAttribute; n:T.BufferAttribute; index:T.BufferAttribute;
  valid:()=>boolean; offset:number; z:number;
};

function collect(scene:T.Scene){
  const bins=new Map<T.MeshLambertMaterial,Piece[]|null>();
  for(const root of scene.children){
    if(root.name!=="m02.return-heavy-sample")continue;
    for(const mesh of root.children){
      if(!(mesh instanceof T.Mesh)||!(mesh.material instanceof T.MeshLambertMaterial))continue;
      const m=mesh.material,geo=mesh.geometry;
      if(bins.get(m)===null)continue;
      const p=geo.attributes.position as T.BufferAttribute,n=geo.attributes.normal as T.BufferAttribute;
      const index=geo.index as T.BufferAttribute;
      if(mesh.type!=="Mesh"||!index||!p||!n||p.count!==n.count||p.itemSize!==3||n.itemSize!==3||
        p.normalized||n.normalized||!(p.array instanceof Float32Array)||!(n.array instanceof Float32Array)||
        !(index.array instanceof Uint32Array)||index.itemSize!==1||index.count%3||
        Object.keys(geo.attributes).length!==2||Object.keys(geo.morphAttributes).length||geo.groups.length||
        !mesh.receiveShadow||mesh.castShadow||mesh.children.length||mesh.renderOrder||mesh.layers.mask!==1||
        m.side!==T.DoubleSide||m.transparent||!m.depthWrite||!m.depthTest||m.wireframe){
        bins.set(m,null);continue;
      }
      if(!geo.boundingSphere)geo.computeBoundingSphere();
      const pos=p.version,norm=n.version,iv=index.version;
      const valid=()=>root.parent===scene&&root.visible&&!root.renderOrder&&mesh.parent===root&&
        mesh.material===m&&mesh.geometry===geo&&mesh.matrixWorld.equals(identity)&&
        mesh.receiveShadow&&!mesh.castShadow&&mesh.frustumCulled&&!mesh.children.length&&
        !mesh.renderOrder&&mesh.layers.mask===1&&mesh.onBeforeRender===T.Mesh.prototype.onBeforeRender&&
        mesh.onAfterRender===T.Mesh.prototype.onAfterRender&&geo.attributes.position===p&&
        geo.attributes.normal===n&&geo.index===index&&p.version===pos&&n.version===norm&&index.version===iv&&
        geo.drawRange.start===0&&geo.drawRange.count>=index.count;
      const a=bins.get(m)??[];
      a.push({mesh,p,n,index,valid,offset:0,z:0});bins.set(m,a);
    }
  }
  return bins;
}

function batch(scene:T.Scene,m:T.MeshLambertMaterial,rows:Piece[]){
  let vertices=0,indices=0;
  const bound=rows[0].mesh.geometry.boundingSphere!.clone();
  for(const row of rows){
    row.offset=vertices;vertices+=row.p.count;indices+=row.index.count;
    bound.union(row.mesh.geometry.boundingSphere!);
  }
  const pos=new T.BufferAttribute(new Float32Array(vertices*3),3);
  const normal=new T.BufferAttribute(new Float32Array(vertices*3),3);
  for(const row of rows){
    pos.array.set(row.p.array,3*row.offset);normal.array.set(row.n.array,3*row.offset);
  }
  function lane(){
    const geo=new T.BufferGeometry();
    geo.setAttribute("position",pos);geo.setAttribute("normal",normal);
    const index=new T.BufferAttribute(new Uint32Array(indices),1).setUsage(T.DynamicDrawUsage);
    index.onUpload(()=>index.clearUpdateRanges());
    geo.setIndex(index);geo.boundingSphere=bound;
    const pool=new T.Mesh(geo,m);
    pool.name="p0-59/return/"+rows[0].mesh.id;pool.visible=false;pool.frustumCulled=false;
    pool.receiveShadow=true;scene.add(pool);
    const prior:Piece[]=[];
    function write(selected:Piece[]){
      let offset=0,dirty=-1;
      for(let i=0;i<selected.length;i++){
        const row=selected[i],src=row.index.array;
        if(row!==prior[i]&&dirty<0)dirty=offset;
        if(dirty>=0)for(let j=0;j<src.length;j++)index.array[offset+j]=src[j]+row.offset;
        prior[i]=row;offset+=src.length;
      }
      prior.length=selected.length;
      if(dirty>=0){
        index.addUpdateRange(dirty,offset-dirty);index.needsUpdate=true;
      }
      geo.setDrawRange(0,offset);pool.visible=offset!==0;
    }
    return {pool,write};
  }
  const lanes=[lane(),lane()],visible:Piece[]=[],v=new T.Vector4();
  function select(f:T.Frustum,p:T.Matrix4,i:number,masked:T.Mesh[]){
    if(!m.visible||m.transparent||m.wireframe||!m.depthTest||!m.depthWrite||m.side!==T.DoubleSide||
       !f.intersectsSphere(bound)||!rows.every(row=>row.valid()))return;
    visible.length=0;
    for(const row of rows){
      if(!row.mesh.visible||!f.intersectsObject(row.mesh))continue;
      const center=row.mesh.geometry.boundingSphere!.center;
      row.z=v.set(center.x,center.y,center.z,1).applyMatrix4(p).z;
      visible.push(row);
    }
    if(visible.length<2)return;
    visible.sort((a,b)=>a.z-b.z||a.mesh.id-b.mesh.id);
    lanes[i].write(visible);
    for(const row of visible){masked.push(row.mesh);row.mesh.visible=false;}
  }
  return {lanes,select};
}

export function returnBatches59(scene:T.Scene){
  const batches:ReturnType<typeof batch>[]=[];
  for(const [m,rows] of collect(scene))if(rows&&rows.length>=4)batches.push(batch(scene,m,rows));
  return batches;
}
