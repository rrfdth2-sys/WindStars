// Reuse benchmark drivers only. Both application roots come from the verified ON tree of 69.
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
process.umask(0o077);
const [arm,lane,...args]=process.argv.slice(2);
const [checks,drivers,work,rec,seed,out]=args.map(s=>resolve(s));
const sha=b=>createHash('sha256').update(b).digest('hex');
const pin=(f,h)=>{const b=read(f);assert.equal(sha(b),h,f);return b.toString()};
const lib=join(checks,'inputs.mjs');pin(lib,'a2430837ec2f331132e46f5c5d8099816e08228e881c7d255349cad56bbb3262');
const {source,webInventory,sub,baseEnv}=await import(pathToFileURL(lib));
const web=join(work,'web-coach'),root=join(work,'coach'),src=source(root),manifest=webInventory(web).manifest.sha256;
const a=arm==='A';assert(a||arm==='B');
assert.equal(src.sha256,a?'87aa56313129457671257ca308a2fafa9a08ff3c3e49364aa21604533746c82f':'a55c115c8e6ac52acb87299bdbe30b0145c6a5838a547cbe60f3321b6bf1619a');
assert.equal(manifest,a?'809381dba46ef1643a5ef86352706da4e96d5b29323122f6156e4eb4979e592a':'ba6c4e6a1a4d994852d76faacaa1f4b32c944d1bada472ce795e64340bfb315c');
const lower=lane==='lower',dir=join(drivers,lower?'1-lower-A1':'1-grass-A1');
let code=pin(join(dir,'yard.mjs'),lower?'9dfe96a7a4529f6d720dd9b128cc058a2cbb94563e4e562195a15af3c4f953f5':'b98308cfd3b87a77a172413c79149aac95a9c785096a0d0afbbc6449664f01a2');
const host=pin(join(dir,'host.ts'),'ec3698a99b01d1c6524917e3342c70f653506d7b13c0cc9814f253b4599770ef');
const edit=(a,b)=>code=sub(code,a,b);
function block(a,b,to){const i=code.indexOf(a),j=code.indexOf(b,i+1);assert(i>0&&j>i);edit(code.slice(i,j),to)}
edit('e7e760101cc69290c3f646a91bc1e2a87b6508b70a48a72b2c2396f2835f9e3d',src.sha256);
edit('d310977ee054925ca7608f2a5bbb91c2ad0ceac30c3ae60be991dc331221b406',manifest);
edit('const flags = {','const flags = { PRIVATE_P0_COACH_67: "1",'+(a?'':'PRIVATE_P0_STATIC_74: "1",'));
edit("  meter.arm();","  meter.arm();assert(canvas.__p0Coach67);report.initialCount=phys.world.colliders.len();");
if(lane==='survey'){
 edit("      name: 'pinned-r8-world',",`      name: 'pinned-r8-world',
      transform(source,id){
       if(!id.endsWith('/world/solver-regions.ts'))return;
       const k='  stats.tiles=tiles.size;';assert.equal(source.split(k).length,2);
       return source.replace(k,k+' globalThis.m74={sealed,cold:new Map(cold)};');
      },`);
 edit('  phys = new Physics();',`  const R=(await v.ssrLoadModule(es)).default,owner=new WeakMap();
  const create74=R.World.prototype.createCollider;
  R.World.prototype.createCollider=function(...args){
   const c=create74.apply(this,args);
   owner.set(c,new Error().stack.split('\\n').slice(2,8).map(x=>x.split('/src/').at(-1).replaceAll(')','').trim()).filter(x=>x.includes('.ts:')).slice(0,4));
   return c;
  };
  phys = new Physics();`);
 block('  tick(30,6);mark(', '  report.dock62=',`  tick(1);
  const {sealed,cold}=globalThis.m74;report.geometry=[];
  const xyz=p=>[p.x,p.y,p.z];
  w.forEachCollider(c=>{
   const kind=R.ShapeType[c.shapeType()],par=c.parent(),p=c.translation(),q=c.rotation(),row={
    kind,forge:sealed.has(c.handle),indexed:cold.has(c.handle),owner:owner.get(c)||[],body:par?R.RigidBodyType[par.bodyType()]:'standalone',
    p:xyz(p),q:[...xyz(q),q.w],sensor:c.isSensor(),enabled:c.isEnabled(),flags:[c.activeEvents(),c.activeHooks(),c.contactSkin(),c.activeCollisionTypes(),c.collisionGroups(),c.solverGroups(),c.friction(),c.restitution()]};
   const box=new T.Box3(),pt=new V();
   if(kind==='Cuboid'){
    const h=c.halfExtents();row.h=xyz(h);
    for(const x of [-1,1])for(const y of [-1,1])for(const z of [-1,1])
     box.expandByPoint(pt.set(x*h.x,y*h.y,z*h.z).applyQuaternion(q).add(p));
   }else if(kind==='TriMesh'){
    const v=c.vertices();row.tri=c.indices().length/3;
    for(let i=0;i<v.length;i+=3)box.expandByPoint(pt.fromArray(v,i).applyQuaternion(q).add(p));
   }else if(kind==='Cylinder'||kind==='Capsule'||kind==='Ball'){
    const r=c.radius(),hh=kind==='Ball'?0:c.halfHeight();row.h=[r,hh,r];
    box.setFromCenterAndSize(p,new V(2*r,2*(kind==='Cylinder'?hh:hh+r),2*r));
   }
   if(!box.isEmpty())row.bounds=[...xyz(box.min),...xyz(box.max)];
   report.geometry.push(row);
  });
  assert.equal(report.geometry.filter(r=>r.forge).length,7784);
  assert.equal(report.geometry.length,w.colliders.len());
`);
}else assert(['grass','lower'].includes(lane));
mkdirSync(out);
for(const [name,content] of [['yard.mjs',code],['host.ts',host]])write(join(out,name),content,{flag:'wx'});
if(lower)write(join(out,'input.json'),pin(join(dir,'input.json'),'490c5db22ec7ac2588ca9def9423b325d71fcd6d05c278e2fe74b3f579d719a6'),{flag:'wx'});
const child=spawnSync(process.execPath,[join(out,'yard.mjs'),root,web,join(rec,'field-habitat-v1/districts.json'),join(rec,'flora.json'),seed],
 {cwd:out,env:baseEnv(),encoding:'utf8',maxBuffer:64*1024*1024,stdio:['ignore','pipe','inherit']});
const line=child.stdout?.split('\n').find(s=>s.startsWith('C03_REPORT '));assert(line,child.error);
const r=JSON.parse(line.slice(11));r.arm74=arm;r.lane74=lane;
write(join(out,'private.json'),JSON.stringify(r),{flag:'wx'});
assert.equal(child.status,0,r.error);assert.equal(r.source,src.sha256);assert.equal(r.test,sha(code+host));
assert.equal(r.main,src.files['src/main.ts']);assert(r.settlement&&r.path.noRescueWarp);
assert.equal(r.path.worldSteps,r.ticks);assert.equal(r.ticks,r.samples.length);assert.equal(r.ticks,r.solver.steps);
assert.deepEqual(source(root),src);
console.log(arm,lane,r.state,r.initialCount,r.ticks,r.motion,r.solver);
