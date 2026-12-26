// Add measurements in a fresh copy of the test driver. Never touch a production file.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
process.umask(0o077);
const args=process.argv.slice(2),mode=args[1],out=resolve(args.at(-1));
assert(['deck','wall','recover'].includes(mode));
const adapter=readFileSync(new URL('replay.mjs',import.meta.url),'utf8');
assert.equal(createHash('sha256').update(adapter).digest('hex'),'2371f4131b303d7117e4a913eb5efe213978bd7dccbd1dc6dc36ff3269a80a5a');
mkdirSync(out);
// This block runs inside the original fully mounted source host before restoration.
async function survey(){
 const {measured,p,objects,routeTrack,readbacks,witnessReturningWheels,railFrame}=globalThis.live74;
 const R=(await v.ssrLoadModule(es)).default,w=phys.world;
 const tag=JSON.parse(read(join(web,'v01f/return-closed.json'),'utf8'));
 const parts=tag.sections.flatMap(s=>s.partGroups.flat()),roles=new Map(parts.map(k=>[k.id,k.role]));
 assert.equal(roles.size,6439);assert.equal(objects.size,6439);
 const byC=new Map();
 for(const [id,c] of objects){
   assert(c.isEnabled()&&c.isValid()&&!c.parent()&&!c.isSensor()&&c.shapeType()===R.ShapeType.TriMesh);
   const group=byC.get(c)??[];group.push(id);byC.set(c,group);
 }
 const geom=[],heads=[],caps=[],counts={},raw=[],nativeBounds=[];
 const down=new V(0,-1,0),up=new V(0,1,0);
 let maxSpan=0,duplicates=0,shared=0,old=0;
 for(const [c,ids] of byC){
   const kind=roles.get(ids[0]);assert(ids.every(id=>roles.get(id)===kind));
   const row=counts[kind]??={authored:0,native:0,shared:0,tri:0};
   row.authored+=ids.length;row.native++;row.shared+=Number(ids.length>1);
   if(ids.length>1){shared++;old+=ids.length;assert(ids.length<=32&&!routeTrack.has(c)&&!ids.some(id=>p.caps.includes(id)));}
   const v=c.vertices(),i=c.indices(),t=c.translation(),o=[t.x,t.y,t.z],a=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];
   row.tri+=i.length/3;
   const positions=Array.from(v,(x,j)=>Math.fround(x+o[j%3]));
   for(let j=0;j<v.length;j++){const k=j%3;a[k]=Math.min(a[k],positions[j]);a[k+3]=Math.max(a[k+3],positions[j]);}
   if(ids.length>1){const span=Math.max(...a.slice(3).map((hi,j)=>hi-a[j]));maxSpan=Math.max(maxSpan,span);assert(span<12);}
   nativeBounds.push([kind,...a]);
   const holder=routeTrack.has(c)?heads:p.caps.includes(ids[0])?caps:geom;
   for(let j=0;j<i.length;j+=3){
     const tri=[i[j],i[j+1],i[j+2]].flatMap(k=>positions.slice(3*k,3*k+3));
     holder.push(kind+'|'+tri.join(','));
   }
 }
 const digest=q=>sha(q.sort().join('\n'));
 for(const set of [geom,heads,caps])duplicates+=set.length-new Set(set).size;
 const faces={other:digest(geom),heads:digest(heads),caps:digest(caps),triangles:geom.length+heads.length+caps.length,
   duplicates,steel:routeTrack.size,capsHeld:p.caps.length,physical:byC.size,shared,old,maxSpan,counts,boundsSHA:sha(JSON.stringify(nativeBounds))};
 assert.equal(readbacks.length,29);assert(readbacks.every(r=>r.proved&&r.negativeWhenMissingMate&&!r.filledFlange));
 const seams=readbacks.map(r=>[r.checks,r.missing,r.filledFlange,r.errorM]);
 const at=s=>railFrame(measured.at(s));
 const sample=[];
 const filters=[c=>byC.has(c),c=>byC.has(c)&&!routeTrack.has(c)&&!p.caps.includes(byC.get(c)[0])];
 const cart=new R.Cuboid(.28,.79,.68),capsule=new R.Capsule(.56,.3);
 const orient={x:0,y:0,z:0,w:1};
 for(let s=.125;s<p.metres;s+=.50){
   const f=at(s),origin=f.p.clone().addScaledVector(up,.59),centre=f.p.clone().addScaledVector(f.u,1.19);
   const wheel=witnessReturningWheels(p.metres-s);
   const hits=[+wheel.ready,wheel.samples,wheel.maxM];
   const blocker=w.intersectionWithShape(centre,f.q,cart,undefined,undefined,undefined,undefined,filters[1]);
   hits.push(+!!blocker);
   for(const z of [-1,0,1]){
     const x=origin.clone().addScaledVector(f.right,z);
     const hit=w.castRayAndGetNormal(new R.Ray(x,down),2,true,undefined,undefined,undefined,undefined,filters[1]);
     hits.push(hit?.timeOfImpact??null);
   }
   for(const z of [-1,1]){
     const h=w.castRay(new R.Ray(centre,f.right.clone().multiplyScalar(z)),3,true,undefined,undefined,undefined,undefined,filters[1]);
     hits.push(h?.timeOfImpact??null);
   }
   const fall=w.castShape(f.p.clone().addScaledVector(up,1.80),orient,down,capsule,.012,2,true,undefined,undefined,undefined,undefined,filters[0]);
   hits.push(fall?.time_of_impact??null);
   sample.push(hits);
 }
 report.probe={faces,seams,sample};
 const target=probeMode!=='deck'?'north-first-batch-2':'deep-hollow';
 const section=p.compiled.findIndex(k=>k.owner===target);
 assert(section>0);
 const start=p.fits.slice(0,section).reduce((u,r)=>u+r.before.lengthM,0),len=p.fits[section].before.lengthM;
 for(const frac of [.35,.5,.65,.25,.75,.15,.45,.55]){
   const s=start+len*frac,f=at(s),q=f.p.clone();
   phys.stream(q);q.y=phys.surface(q.x,q.y,q.z);
   const hit=w.castRay(new R.Ray(q.clone().addScaledVector(up,.3),down),.44,true,undefined,undefined,phys.capsule);
   if(!hit||!byC.has(hit.collider)||routeTrack.has(hit.collider))continue;
   const position=world.locate(q,0),ready=world.restore(position);
   if(ready&&ready.distanceTo(q)<.08&&phys.canStand(q)){
     report.probe.start={section,frac,kind:roles.get(byC.get(hit.collider)[0]),combined:byC.get(hit.collider).length};
     globalThis.test74={at,s,len,frac,start,f,roles,byC,R,down};
     console.error('restorable site',report.probe.start);return q;
   }
 }
 throw Error('No restored contact inside selected section');
}
function motion(){
 const {at,s,f,roles,byC,R,down}=globalThis.test74,base=game.p.clone(),events=[];
 const record=()=>{
   const foot=game.p.clone();foot.y+=.38;
   const hit=w.castRay(new R.Ray(foot,down),.8,true,undefined,undefined,phys.capsule);
   const ids=hit&&byC.get(hit.collider);
   events.push([report.ticks,phys.grounded,game.climb,game.p.y-base.y,game.p.clone().sub(base).dot(f.right),
     game.p.clone().sub(base).dot(f.f),ids?roles.get(ids[0]):null,ids?.length??0,phys.wall]);
 };
 tick(30,6);record();assert(phys.grounded);
 if(probeMode!=='deck'){
   const hit=w.castRay(new R.Ray(base.clone().add(new V(0,1,0)),f.right),4,true,undefined,undefined,phys.capsule);
   assert(hit);report.probe.wall={distance:hit.timeOfImpact,role:roles.get(byC.get(hit.collider)?.[0])};
   console.error('wall',report.probe.wall);
   push(f.right,.7);for(let i=0;i<90;i++){tick(1,6);record()}released();tick(12,6);record();
   if(probeMode==='recover'){
     for(let i=0;i<60;i++){tick(1,6);record()}
     push(f.right.clone().negate(),.75);
     for(let i=0;i<36;i++){tick(1,6);record()}
     released();for(let i=0;i<60;i++){tick(1,6);record()}
   }
 }else{
   for(let i=0;i<90;i++){
     const target=at(s+Math.min(5.5,.7+i*.059)).p;
     push(target.clone().sub(game.p).setY(0).normalize(),.78);tick(1,6);record();
   }
   released();tick(18,6);record();
   tapKey('Space');
   for(let i=0;i<115;i++){tick(1,6);record()}
 }
 const restored=world.restore(world.locate(game.p,0));
 report.motion={legacy:keysOK(),grounded:phys.grounded,health:game.health,restored:!!restored&&restored.distanceTo(game.p)<.10,
   distance:horizontal(base,game.p),vertical:game.p.y-base.y,events};
 console.error('motion',JSON.stringify({...report.motion,events:[events[0],events.at(-1)]}));
}
const patch=`
edit("      name: 'pinned-r8-world',", "      name: 'pinned-r8-world',\\n      transform(source,id){if(!id.endsWith('/cartography/m02-return-unified-closed.ts'))return;const marker=' return {sha:p.sha,metres:p.metres,physicalObjects:';assert.equal(source.split(marker).length,2);return source.replace(marker,' globalThis.live74={measured,p,objects,routeTrack,readbacks,witnessReturningWheels,railFrame};'+marker);},");
edit("    const at=new V(-106,-25.9879,-156.14079);Object.assign(initial,world.locate(at,0));",
  ${JSON.stringify("    const at=await ("+survey.toString()+")();Object.assign(initial,world.locate(at,0));")});
edit('const lane="brake";','const lane="brake",probeMode="${mode}";');
block("  tick(30,6);assert(phys.grounded&&!game.air&&world.layer","  report.dock62=",${JSON.stringify("  ("+motion.toString()+")();\n")});
`;
const f=join(out,'instrument.mjs');
writeFileSync(f,adapter.replace('mkdirSync(out);',()=>patch+'\nmkdirSync(out);'),{flag:'wx'});
args[1]='lower';args[args.length-1]=join(out,'run');
const run=spawnSync(process.execPath,[f,...args],{stdio:'inherit'});assert.equal(run.status,0);
