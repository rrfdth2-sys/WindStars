// Assembly and actual Rapier shell contacts. No synthetic rock surface.
import {m,T,V,R,sha} from '../../source/tests/m03-vault-host-on.mjs';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import assert from 'node:assert/strict';
const out=process.argv[2];assert(/^\.\.\/private\/[a-z0-9-]+\.json$/.test(out));
const scene=new T.Scene(),phys=new m.Physics();let shell;
try {
 m.atmosphere(scene);
 phys.fitNextMineShell(()=>({...m.patchMineRock(scene.getObjectByName('network/rock')),bound:c=>{m.recordMineRock(c);shell=c}}));
 m.excavation(scene,phys);assert(scene.getObjectByName(m.vaultVeinName)?.isLOD,'V2 mount missing before galleries');
 m.galleries(scene,phys);scene.updateMatrixWorld(true);phys.world.updateSceneQueries();
 const root=scene.getObjectByName(m.vaultVeinName),geoRoot=scene.getObjectByName('network/geology'),rock=scene.getObjectByName('network/rock');
 assert(root?.isLOD&&root.levels.length===2&&root.levels[1].object.children.length===0);
 const mesh=root.levels[0].object,g=mesh.geometry,xyz=g.attributes.position;
 assert(mesh.matrixWorld.equals(new T.Matrix4())&&mesh.material===geoRoot.material);
 assert.equal(m.mountVaultVein(scene),undefined);
 const counts=()=>{
   let point=0,anyLight=0,mesh=0;const materials=new Set();
   scene.traverse(o=>{if(o.isLight)anyLight++;if(o.isPointLight)point++;if(o.isMesh){mesh++;materials.add(o.material)}});
   return {colliders:phys.world.colliders.len(),bodies:phys.world.bodies.len(),point,anyLight,mesh,materials:materials.size};
 };
 const record=counts();
 const hashG=g=>sha(Buffer.concat([g.index,...Object.values(g.attributes)].map(a=>Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength))));
 const shape=hashG(g),host=hashG(rock.geometry);
 root.removeFromParent();const before=counts();
 // Remove one host input at a time. No content is added if host geometry is displaced or the original lamp is lost.
 rock.position.z+=.5;assert.equal(m.mountVaultVein(scene),undefined);rock.position.z-=.5;
 const post=scene.children.find(o=>o.isGroup&&Math.abs(o.position.x+120.5)<.002&&Math.abs(o.position.z+202.88)<.002);
 assert(post);post.position.x+=1;assert.equal(m.mountVaultVein(scene),undefined);post.position.x-=1;
 const lamps=scene.children.filter(o=>o.name.startsWith('mine-lanterns/'));
 for(const lamp of lamps)lamp.position.x+=1;
 assert.equal(m.mountVaultVein(scene),undefined);
 for(const lamp of lamps)lamp.position.x-=1;
 const t=performance.now(),again=m.mountVaultVein(scene),remountMs=performance.now()-t;
 assert(again?.isLOD);assert.deepEqual(counts(),record);
 assert.equal(hashG(again.levels[0].object.geometry),shape);assert.equal(hashG(rock.geometry),host);
 assert.deepEqual({...before,mesh:before.mesh+1},record);
 assert.equal(scene.children.filter(o=>o.name===m.vaultVeinName).length,1);
 const cam=new T.PerspectiveCamera(56,16/9,.07,950),lod=[];
 for(const d of [5,43,45,43,40,5]){
   cam.position.copy(again.position);cam.position.z+=d;cam.updateMatrixWorld(true);again.updateMatrixWorld(true);again.update(cam);
   lod.push([d,again.getCurrentLevel(),again.levels[0].object.visible]);
 }
 assert.deepEqual(lod.map(x=>x[1]),[0,0,1,1,0,0]);
 const size=Object.values(g.attributes).reduce((n,a)=>n+a.array.byteLength,g.index.array.byteLength);
 for(const a of Object.values(g.attributes)){assert.equal(a.count,xyz.count);assert(a.array.every(Number.isFinite))}
 const v=i=>new V().fromBufferAttribute(xyz,i),tri=new T.Triangle(),areas=[],separation=[];
 const wall=(x,y)=>{
   const ray=new R.Ray(new V(x,y,-200),new V(0,0,-1)),hit=shell.castRay(ray,5,false);
   assert(hit>2&&hit<3.4);return -200-hit;
 };
 for(let j=0;j<g.index.count;j+=3){
   const [a,b,c]=[0,1,2].map(i=>v(g.index.getX(j+i)));tri.set(a,b,c);areas.push(tri.getArea());
   separation.push(tri.closestPointToPoint(new V(-120.5,-24.1,-202.65),new V()).distanceTo(new V(-120.5,-24.1,-202.65)));
 }
 const roots=new Map(),crystals=[],body=2*(10*7+2*3)*4;
 const shoeStart=body+13*20;
 assert.equal(xyz.count,shoeStart+11*4);
 const shoeRoots=new Map(),shoeFront=new Map();
 for(let i=shoeStart;i<xyz.count;i++){
   const {x,y,z}=v(i),d=wall(x,y)-z,at=[x,y,z,d];
   if(d>.09)shoeRoots.set(x+','+y,at);else if(d<-.10)shoeFront.set(x+','+y,at);
 }
 assert.equal(shoeRoots.size,8);assert.equal(shoeFront.size,8);
 for(let i=0;i<body;i++){
   const {x,y,z}=v(i),d=wall(x,y)-z;if(d>.07)roots.set(x+','+y,[x,y,z,d]);
 }
 for(let i=body;i<shoeStart;i+=20){
   const vertices=Array.from({length:20},(_,j)=>v(i+j)),base=vertices.slice(0,5),tip=vertices.slice(-5);
   const average=pts=>pts.reduce((p,q)=>p.add(q),new V()).divideScalar(pts.length);
   const a=average(base),b=average(tip),depth=base.map(p=>wall(p.x,p.y)-p.z),exposed=tip.map(p=>p.z-wall(p.x,p.y));
   crystals.push({root:a.toArray(),maxEmbed:Math.max(...depth),tip:b.toArray(),minExposed:Math.min(...exposed)});
 }
 const box=new T.Box3().setFromBufferAttribute(xyz);
 const result={scope:'Native R20 ON attachment, direct rays on fitted Rapier shell. Before/after counts below use isolated removal and remount, not a second load.',source:sha(read('src/cartography/m03-vault-vein.local.ts')),rockFinish:sha(read('src/cartography/rock-finish.ts')),galleries:sha(read('src/cartography/galleries.ts')),
   originalShell:host,shape,material:mesh.material.name,reusesMaterial:true,receiveShadow:mesh.receiveShadow,castShadow:mesh.castShadow,before,after:record,lod,remountMs,
   box:[box.min.toArray(),box.max.toArray()],belowM:box.min.y+26,walkingBandM:2.23,marginM:box.min.y+26-2.23,lanternCentreM:Math.min(...separation),
   vertices:xyz.count,triangles:areas.length,minArea:Math.min(...areas),bufferBytes:size,embeddedEdges:[...roots.values()],collar:[...shoeRoots.values(),...shoeFront.values()],crystals};
 write(out,JSON.stringify(result,null,2)+'\n',{flag:'wx'});
 console.log(JSON.stringify({...result,embeddedEdges:roots.size,collar:shoeRoots.size,crystals:crystals.map(v=>[v.maxEmbed,v.minExposed].map(x=>+x.toFixed(4)))}));
 assert(areas.every(a=>a>1e-10)&&areas.length<=850&&size<56000);
 assert(roots.size===44&&crystals.every(c=>c.maxEmbed>.02&&c.minExposed>.02));
 assert(result.marginM>.08&&result.lanternCentreM>.75);
}finally{phys.world.free()}
