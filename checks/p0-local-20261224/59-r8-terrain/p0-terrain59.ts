// P0-59, R8-57.1 only. No scene-layout, camera, simulation or quality changes.
// Terrain is the exact uncut grid built in land.ts. Both LODs triangulate
// each 4 m square using only its vertices. Edges shared by tiles are 1 m.
// An unknown tile or any opening invalidates the whole 52 m square.
import * as T from "three";
import {returnBatches59} from "./p0-return59";

const identity = new T.Matrix4();
type Bounds = {x0:number;y0:number;z0:number;x1:number;y1:number;z1:number};
const empty = ():Bounds => ({x0:Infinity,y0:Infinity,z0:Infinity,x1:-Infinity,y1:-Infinity,z1:-Infinity});
const mix = (a:number,b:number,t:number) => a+(b-a)*t;
const cuts = [.01,.02,.04,.08,.12,.16,.20,.25,.30,.36,.42,.48,.55,.62,.68,.75];


// Check both actual index streams. A perforation, a rewound triangle or a
// cross-cell fan invalidates this tile even if the index count did not change.
function intact(near:T.BufferAttribute,far:T.BufferAttribute){
  if(near.count!==16224||far.count!==1770)return false;
  let i=0;
  function tri(g:T.BufferAttribute,a:number,b:number,c:number){
    return g.getX(i++)===a && g.getX(i++)===b && g.getX(i++)===c;
  }
  for(let z=0;z<52;z++)for(let x=0;x<52;x++){
    const a=z*53+x;
    if(!tri(near,a,a+53,a+1)||!tri(near,a+53,a+54,a+1))return false;
  }
  i=0;
  for(let z=0;z<52;z+=4)for(let x=0;x<52;x+=4){
    const a=z*53+x;
    if(x&&z&&x<48&&z<48){
      if(!tri(far,a,a+212,a+4)||!tri(far,a+4,a+212,a+216))return false;
    }else{
      const corners=[a,a+4,a+216,a+212,a],split=[!z,x===48,z===48,!x];
      for(let e=0;e<4;e++){
        const n=split[e]?4:1, step=(corners[e+1]-corners[e])/n;
        for(let j=0;j<n;j++)if(!tri(far,a+108,corners[e]+(j+1)*step,corners[e]+j*step))return false;
      }
    }
  }
  return i===far.count;
}

function ground(scene:T.Scene) {
  const low=new Float32Array(130*130).fill(-Infinity), high=new Float32Array(130*130).fill(Infinity);
  const valid:Array<(camera:T.Camera)=>boolean>=[];
  for (const lod of scene.children) {
    if (!(lod instanceof T.LOD) || lod.levels.length!==2) continue;
    const [a,b]=lod.levels.map(l=>l.object);
    if (!(a instanceof T.Mesh) || !(b instanceof T.Mesh) || a.material!==b.material ||
        !(a.material instanceof T.MeshLambertMaterial) || a.material.name!=="valley-floor") continue;
    const m=a.material,p=a.geometry.attributes.position as T.BufferAttribute;
    const near=a.geometry.index,far=b.geometry.index;
    if (!near || !far || !intact(near,far) || p.count!==2809 ||
        b.geometry.attributes.position!==p) continue;
    const x0=p.getX(0),z0=p.getZ(0);
    if (x0%52 || z0%52 || x0< -260 || x0>=260 || z0< -260 || z0>=260) continue;
    const v=p.version, nv=near.version,fv=far.version, shader=m.onBeforeCompile;
    for(let i=0;i<2809;i++) {
      if (p.getX(i)!==x0+i%53 || Math.abs(p.getZ(i)-(z0+Math.floor(i/53)))>1e-5 ||
          !Number.isFinite(p.getY(i))) return null;
    }
    for(let z=0;z<52;z+=4)for(let x=0;x<52;x+=4){
      const i=(x0+x+260)/4+130*((z0+z+260)/4);
      let l=Infinity,h=-Infinity;
      for(let j=0;j<=4;j++)for(let k=0;k<=4;k++){
        const y=p.getY((z+j)*53+x+k);
        l=Math.min(l,y); h=Math.max(h,y);
      }
      low[i]=l; high[i]=h;
    }
    valid.push(c=>lod.parent===scene && lod.visible && lod.autoUpdate && lod.layers.test(c.layers) &&
      lod.levels.length===2 && lod.levels[0].object===a && lod.levels[1].object===b &&
      a.parent===lod && b.parent===lod && a.layers.test(c.layers) && b.layers.test(c.layers) &&
      a.matrixWorld.equals(identity) && b.matrixWorld.equals(identity) &&
      a.material===m && b.material===m && m.visible && m.side===T.FrontSide && m.opacity===1 &&
      !m.transparent && !m.wireframe && !m.alphaTest && m.depthWrite && m.depthTest && m.colorWrite &&
      m.depthFunc===T.LessEqualDepth && !m.polygonOffset && !m.displacementMap && m.onBeforeCompile===shader &&
      a.geometry.index===near && b.geometry.index===far && a.geometry.attributes.position===p &&
      b.geometry.attributes.position===p && p.version===v && near.version===nv && far.version===fv &&
      !a.geometry.drawRange.start && !b.geometry.drawRange.start &&
      a.geometry.drawRange.count>=near.count && b.geometry.drawRange.count>=far.count);
  }
  if (!valid.length) return null;
  function range(x0:number,z0:number,x1:number,z1:number){
    const l=Math.floor((x0+259.75)/4),r=Math.floor((x1+260.25)/4);
    const u=Math.floor((z0+259.75)/4),d=Math.floor((z1+260.25)/4);
    if (l<0 || r>=130 || u<0 || d>=130) return false;
    floor=Infinity; ceiling=-Infinity;
    for(let z=u;z<=d;z++)for(let x=l;x<=r;x++){
      const i=z*130+x;
      if(low[i]===-Infinity)return false;
      floor=Math.min(floor,low[i]); ceiling=Math.max(ceiling,high[i]);
    }
    return true;
  }
  let floor=0,ceiling=0;
  // For every ray to the padded box, certify a point above the *highest*
  // terrain and a later point below the *lowest*. Require continuous cover
  // over their entire swept rectangle, not just the two end sections.
  function hidden(c:T.Camera,b:Bounds){
    const e=c.matrixWorldInverse.elements,eye=c.matrixWorld.elements;
    const x=eye[12],y=eye[13],z=eye[14];
    const depth=-e[14]-Math.max(e[2]*b.x0,e[2]*b.x1)-Math.max(e[6]*b.y0,e[6]*b.y1)-Math.max(e[10]*b.z0,e[10]*b.z1);
    if (!(depth>=64))return false;
    let start=0;
    for(const t of cuts){
      const a=mix(x,b.x0,t),d=mix(z,b.z0,t),f=mix(x,b.x1,t),g=mix(z,b.z1,t);
      if(!range(a,d,f,g)){start=0;continue;}
      if(mix(y,b.y0,t)>ceiling+.35){start=t;continue;}
      if(start && mix(y,b.y1,t)<floor-.35 && range(
         Math.min(a,mix(x,b.x0,start)), Math.min(d,mix(z,b.z0,start)),
         Math.max(f,mix(x,b.x1,start)), Math.max(g,mix(z,b.z1,start)))) return true;
    }
    return false;
  }
  return {hidden,ready:(c:T.Camera)=>valid.every(test=>test(c))};
}

// Adapted from P0-02's 48 m tile pool. One independent buffer per pass,
// ordered by Three r180's opaque material/z/id ordering. No camera mask is
// shared. Only pre-existing, shadowless, immutable box batches qualify.
type Cell={bounds:Bounds;hidden:boolean};
type Row={mesh:T.InstancedMesh;cell:Cell;z:number;valid:()=>boolean};
function expand(b:Bounds,m:Float32Array) {
  for(let i=0;i<m.length;i+=16){
    const dx=.5*(Math.abs(m[i])+Math.abs(m[i+4])+Math.abs(m[i+8]))+.25;
    const dy=.5*(Math.abs(m[i+1])+Math.abs(m[i+5])+Math.abs(m[i+9]))+.25;
    const dz=.5*(Math.abs(m[i+2])+Math.abs(m[i+6])+Math.abs(m[i+10]))+.25;
    b.x0=Math.min(b.x0,m[i+12]-dx); b.x1=Math.max(b.x1,m[i+12]+dx);
    b.y0=Math.min(b.y0,m[i+13]-dy); b.y1=Math.max(b.y1,m[i+13]+dy);
    b.z0=Math.min(b.z0,m[i+14]-dz); b.z1=Math.max(b.z1,m[i+14]+dz);
  }
}
function lane(rows:Row[],root:T.Object3D){
  const first=rows[0].mesh, cap=rows.reduce((n,r)=>n+r.mesh.count,0);
  const pool=new T.InstancedMesh(first.geometry,first.material,cap);
  pool.name="p0-59/"+first.name; pool.visible=false; pool.frustumCulled=false;
  pool.instanceMatrix.setUsage(T.DynamicDrawUsage);
  pool.boundingSphere=first.boundingSphere!.clone();
  for(const r of rows)pool.boundingSphere.union(r.mesh.boundingSphere!);
  pool.instanceMatrix.onUpload(()=>pool.instanceMatrix.clearUpdateRanges());
  root.add(pool);
  const selected:Row[]=[],prev:Row[]=[],v=new T.Vector4();
  function submit(f:T.Frustum,p:T.Matrix4){
    selected.length=0;
    for(const row of rows){
      const m=row.mesh;
      if(!m.visible||row.cell.hidden||!f.intersectsObject(m))continue;
      const center=m.boundingSphere!.center;
      row.z=v.set(center.x,center.y,center.z,1).applyMatrix4(p).z;
      selected.push(row);
    }
    if(!selected.length)return;
    selected.sort((a,b)=>a.z-b.z||a.mesh.id-b.mesh.id);
    let offset=0,dirty=-1;
    for(let i=0;i<selected.length;i++){
      const row=selected[i];
      if(row!==prev[i]&&dirty<0)dirty=offset;
      if(dirty>=0)pool.instanceMatrix.array.set(row.mesh.instanceMatrix.array,16*offset);
      prev[i]=row;offset+=row.mesh.count;
    }
    prev.length=selected.length;
    if(dirty>=0){
      pool.instanceMatrix.addUpdateRange(16*dirty,16*(offset-dirty));
      pool.instanceMatrix.needsUpdate=true;
    }
    pool.count=offset;pool.visible=true;
  }
  return {pool,submit};
}
export function installTerrain59(renderer:T.WebGLRenderer,scene:T.Scene,main:T.PerspectiveCamera) {
  const root=scene.children.find(o=>o.name==="m02.forge.recovered.closed-survey");
  if(!root || !root.children.length || renderer.getRenderTarget()!==null)return;
  const g0=(root.children[0] as T.InstancedMesh).geometry;
  if(!g0||g0.type!=="BoxGeometry")return;
  const unit=g0.getAttribute("position") as T.BufferAttribute,version=unit.version;
  if(unit.count!==24 || !unit.array.every(n=>Math.abs(n)===.5))return;
  const cells=new Map<string,Cell>(),rows:Row[]=[],bins=new Map<T.Material,Row[]>();
  let total=0;
  for(const mesh of root.children){
    const key=/^m02\.forge\.visual\.[a-f0-9]+\.(-?\d+,-?\d+,-?\d+)$/.exec(mesh.name)?.[1];
    if(!key || !(mesh instanceof T.InstancedMesh) || !(mesh.material instanceof T.MeshLambertMaterial) ||
       mesh.geometry.type!=="BoxGeometry" || !mesh.boundingSphere || !(mesh.instanceMatrix.array instanceof Float32Array) ||
       mesh.instanceMatrix.array.length!==16*mesh.count || mesh.count<=0)return;
    const g=mesh.geometry,m=mesh.material,im=mesh.instanceMatrix,n=mesh.count,v=im.version;
    if(g!==g0)return;
    const cell=cells.get(key)??{bounds:empty(),hidden:false};
    expand(cell.bounds,im.array as Float32Array);cells.set(key,cell);total+=n;
    const row={mesh,cell,z:0,valid:()=>mesh.parent===root && !mesh.children.length &&
      mesh.geometry===g && mesh.material===m && mesh.count===n && mesh.instanceMatrix===im && im.version===v &&
      !mesh.instanceColor && !mesh.morphTexture && mesh.layers.mask===1 && !mesh.renderOrder &&
      mesh.frustumCulled && mesh.matrixWorld.equals(identity) && !mesh.castShadow && !mesh.receiveShadow &&
      !m.transparent && m.opacity===1 && !m.wireframe && !m.displacementMap};
    const bin=bins.get(m)??[];bin.push(row);bins.set(m,bin);rows.push(row);
  }
  if(total!==52211)return;
  const gl=renderer.getContext();
  const screen=gl.getParameter(gl.DEPTH_BITS)>=24?ground(scene):null, f=new T.Frustum(),p=new T.Matrix4();
  const pools=[...bins.values()].map(bin=>[lane(bin,root),lane(bin,root)]);
  const masked:T.Mesh[]=[],structures=returnBatches59(scene);
  const original=renderer.render;
  let busy=false;
  function wrapped(this:T.WebGLRenderer,s:T.Object3D,c:T.Camera){
    const target=renderer.getRenderTarget(),isMain=c===main&&target===null;
    if(busy||s!==scene||!renderer.sortObjects||renderer.xr.enabled||scene.overrideMaterial||
       !(c instanceof T.PerspectiveCamera)||"isArrayCamera" in c||c.parent||c.reversedDepth||!c.layers.isEnabled(0)||
       (!isMain&&(!target||c===main||renderer.shadowMap.autoUpdate||c.layers.mask!==1)))
      return original.call(this,s,c);
    const before=scene.onBeforeRender;
    busy=true;
    scene.onBeforeRender=function(...args){
      before.apply(this,args);
      if(g0.getAttribute("position")!==unit || unit.version!==version || !root!.visible || root!.parent!==scene || root!.children.length!==rows.length+2*pools.length ||
         !scene.matrixWorld.equals(identity)||!root!.matrixWorld.equals(identity)||!rows.every(r=>r.valid()))return;
      f.setFromProjectionMatrix(p.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse));
      const canHide=isMain&&screen&&c.near>=.06&&c.near<=.2&&c.far<=1000&&c.projectionMatrix.elements[11]===-1&&
        !renderer.capabilities.logarithmicDepthBuffer&&!renderer.clippingPlanes.length&&
        !renderer.localClippingEnabled&&screen.ready(c);
      for(const cell of cells.values())cell.hidden=!!canHide&&screen!.hidden(c,cell.bounds);
      for(const pair of pools)pair[isMain?0:1].submit(f,p);
      if(renderer.shadowMap.type!==T.VSMShadowMap)
        for(const group of structures)group.select(f,p,isMain?0:1,masked);
      for(const {mesh} of rows)if(mesh.visible){masked.push(mesh);mesh.visible=false;}
    };
    try { original.call(this,s,c); }
    finally {
      scene.onBeforeRender=before;
      for(const mesh of masked)mesh.visible=true;
      masked.length=0;
      for(const pair of pools)pair[isMain?0:1].pool.visible=false;
      for(const group of structures)group.lanes[isMain?0:1].pool.visible=false;
      busy=false;
    }
  }
  renderer.render=wrapped;
  return ()=>{
    if(renderer.render===wrapped)renderer.render=original;
    for(const group of structures)for(const {pool} of group.lanes){
      pool.removeFromParent();pool.geometry.dispose();
    }
    for(const pair of pools)for(const {pool} of pair){pool.removeFromParent();pool.dispose();}
  };
}
