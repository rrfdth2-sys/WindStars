// Inventory is a test-only transform at registration in a pinned, real 58.1 world.
import assert from 'node:assert/strict';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const [profile,overlay,checks,work,rec,seed,out]=process.argv.slice(2).map(x=>resolve(x));
const {load,sub,save}=await import(pathToFileURL(join(profile,'host.mjs')));
const {useOverlay}=await import(pathToFileURL(join(profile,'overlay.mjs')));
const env=await load(checks,work,rec,seed);
const h=env.stage('dash',out);
let code=useOverlay(h.code,env,'on',overlay);
function record(){
  const origin=new WeakMap(),R=globalThis.__inventory60.R;
  const wp=R.World.prototype,create=wp.createCollider;
  wp.createCollider=function(...a){
    const c=create.apply(this,a);
    const frames=(new Error()).stack.split('\n').flatMap(s=>{
      const x=s.match(/\/(?:src|studio)\/([-a-zA-Z./0-9_]+\.ts:\d+):\d+/);
      return x?[x[1]]:[];
    });
    origin.set(c,frames.slice(0,3).join('>')||'unresolved');return c;
  };
  const entries=new Map(),refs=[];
  globalThis.__inventory60.mark=(c,kind)=>{
    const k=kind==='sealed'?'Forge':(origin.get(c)??'unknown');
    const shape=R.ShapeType[c.shapeType()];
    const id=[kind,shape,k].join(' ');
    if(kind==='outside'||kind==='indexed')refs.push({id,kind,c});
    entries.set(id,(entries.get(id)??0)+1);
  };
  globalThis.__inventory60.distance=(cold,sweeps)=>{
    if(globalThis.__inventory60.grouped)return;
    const grouped=new Map();
    for(const {id,kind,c} of refs) {
      const p=c.translation(),center=[p.x,p.y,p.z];
      let lo,hi;
      if(c.shapeType()===R.ShapeType.Cuboid){
        const h=c.halfExtents(),r=Math.hypot(h.x,h.y,h.z)+.1;lo=center.map(x=>x-r);hi=center.map(x=>x+r);
      }else if(c.shapeType()===R.ShapeType.Cylinder){
        const r=Math.hypot(c.halfHeight(),c.radius())+.1;lo=center.map(x=>x-r);hi=center.map(x=>x+r);
      }else if(c.shapeType()===R.ShapeType.TriMesh){
        const v=c.vertices();lo=[Infinity,Infinity,Infinity];hi=[-Infinity,-Infinity,-Infinity];
        for(let i=0;i<v.length;i++){const j=i%3;lo[j]=Math.min(lo[j],center[j]+v[i]-.1);hi[j]=Math.max(hi[j],center[j]+v[i]+.1)}
      }else continue;
      const counts=grouped.get(id)??{count:0,cold:0,far:0,far6:0,new6:0};
      const near=r=>sweeps.some(b=>lo.every((v,i)=>b.max[i]+r>=v&&b.min[i]-r<=hi[i]));
      counts.count++;if(cold.has(c.handle))counts.cold++;if(!near(0))counts.far++;if(!near(6)){counts.far6++;if(!cold.has(c.handle))counts.new6++}
      grouped.set(id,counts);
    }
    globalThis.__inventory60.grouped=[...grouped].sort((a,b)=>b[1].new6-a[1].new6||a[0].localeCompare(b[0]));
  };
  globalThis.__inventory60.fasteners=()=>{
    const list=globalThis.__inventory60.fixed;
    let plate, count=0,plates=0,inside=0,minY=Infinity,all=Infinity,nonTie=0;
    for(const {p,c} of list){
      if(p.kind!=="tie"){nonTie++;continue}
      if(p.color===0x3e5155){plates++;plate={p,c}}
      if(p.color!==0x948b70)continue;
      count++;assert(plate&&plate.p.id===p.id);
      const a=plate.c,h=a.halfExtents(),q=a.rotation(),s=c.rotation(),r=c.halfExtents();
      const rot=new T.Quaternion(q.x,q.y,q.z,q.w).normalize().invert();
      let m=Infinity;
      for(const x of [-r.x,r.x])for(const y of [-r.y,r.y])for(const z of [-r.z,r.z]){
        const loc=new T.Vector3(x,y,z).applyQuaternion(new T.Quaternion(s.x,s.y,s.z,s.w).normalize())
         .add(c.translation()).sub(a.translation()).applyQuaternion(rot);
        m=Math.min(m,h.x-Math.abs(loc.x),h.y-Math.abs(loc.y),h.z-Math.abs(loc.z));
        minY=Math.min(minY,h.y-Math.abs(loc.y));
      }
      all=Math.min(all,m);if(m>0)inside++;
    }
    return {count,plates,inside,minY,all,nonTie,total:list.length};
  };
  globalThis.__inventory60.result=()=>[...entries].sort(([a,x],[b,y])=>y-x||a.localeCompare(b));
}
code=sub(code,'  phys = new Physics();',
  '  globalThis.__inventory60={R:(await v.ssrLoadModule(es)).default};\n  ('+record.toString()+')();\n  phys = new Physics();');
code=sub(code,"      name: 'pinned-r8-world',",String.raw`      name: 'pinned-r8-world',
      transform(code,id){
        if(id.endsWith('/world/sealed-cells.ts'))return code.replace('if(plan)protect(plan.handles,guard.coverage());','if(plan)protect(plan.handles,guard.coverage());globalThis.__inventory60.distance(globalThis.__inventory60.cold,guard.coverage());');
        if(id.endsWith('/cartography/m02-transfer-native-fixture.ts'))return code.replace('staticTrack?.push(placed.mesh);','staticTrack?.push(placed.mesh);(globalThis.__inventory60.fixed??=[]).push({p,c:placed.c});');
        if(!id.endsWith('/world/solver-regions.ts'))return null;
        return code.replace('stats.tiles=tiles.size;', 'globalThis.__inventory60.cold=cold;stats.tiles=tiles.size;').replace('if(sealed.has(c.handle))return;', 'if(sealed.has(c.handle)){globalThis.__inventory60.mark(c,"sealed");return;}')
          .replace('if(!b || !valid(b))return;', 'globalThis.__inventory60.mark(c,(b&&valid(b))?"indexed":c.parent()?"attached":"outside");if(!b || !valid(b))return;');
      },`);
code=sub(code,'  tick(24,4);','  report.census={total:w.colliders.len(),rows:globalThis.__inventory60.result(),buckets:globalThis.__inventory60.grouped,bolts:globalThis.__inventory60.fasteners(),initial:canvas.__p0SolverRead()};\n  tick(24,4);report.census.settled=canvas.__p0SolverRead();');
const r=h.run(code), {rows,total,initial}=r.census;
assert.equal(r.source,'bc7a57f7d739273a75e8987e0f77e56352bf1e166947f25d6e364172efaad3c8');
const sum=prefix=>rows.reduce((n,[k,c])=>n+(k.startsWith(prefix)?c:0),0);
assert.equal(total,sum(''));assert.equal(sum('sealed'),7784);assert.equal(sum('indexed'),initial.indexed);
const byKind=Object.fromEntries(['sealed','indexed','outside','attached'].map(k=>[k,sum(k)]));
const {buckets,bolts,settled}=r.census;
assert.deepEqual(byKind,{sealed:7784,indexed:9580,outside:2999,attached:1429});
assert(bolts.count===428&&bolts.inside===428&&bolts.plates===214&&bolts.all>.00098);
assert.equal(settled.masked,6193);
assert.deepEqual(r.path,h.original.path);
const biggest=buckets.filter(([name])=>name.startsWith('outside ')).sort((a,b)=>b[1].count-a[1].count||a[0].localeCompare(b[0]));
assert.equal(biggest[0][1].count,669);assert.equal(biggest[0][1].far,0);
const result={source:r.source,total,byKind,initial,settled,bolts,
    groups:rows.length,largest:rows.slice(0,12),outside:biggest.slice(0,12),dashSteps:r.ticks,path:r.path.trace};
save(join(out,'census.json'),result);
console.log(JSON.stringify(result));
