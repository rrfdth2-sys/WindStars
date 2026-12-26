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
assert.equal(src.sha256,a?'87aa56313129457671257ca308a2fafa9a08ff3c3e49364aa21604533746c82f':'21362a884747949add083f5cfdc546f2a452ae2c4bbaadf8c1c2d27e87637f87');
assert.equal(manifest,a?'809381dba46ef1643a5ef86352706da4e96d5b29323122f6156e4eb4979e592a':'010a4929e17f4b3ad6fb1a9ce699ce72ad00242496290ee6b6a3f0b830c03fac');
assert(['survey','run'].includes(lane));
const dir=join(drivers,'1-grass-A1');
let code=pin(join(dir,'yard.mjs'),'b98308cfd3b87a77a172413c79149aac95a9c785096a0d0afbbc6449664f01a2');
const host=pin(join(dir,'host.ts'),'ec3698a99b01d1c6524917e3342c70f653506d7b13c0cc9814f253b4599770ef');
const edit=(a,b)=>code=sub(code,a,b);
function block(a,b,to){const i=code.indexOf(a),j=code.indexOf(b,i+1);assert(i>0&&j>i);edit(code.slice(i,j),to)}
edit('e7e760101cc69290c3f646a91bc1e2a87b6508b70a48a72b2c2396f2835f9e3d',src.sha256);
edit('d310977ee054925ca7608f2a5bbb91c2ad0ceac30c3ae60be991dc331221b406',manifest);
edit('const flags = {','const flags = { PRIVATE_P0_COACH_67: "1",'+(a?'':'PRIVATE_P0_S43_75: "1",'));
edit("  meter.arm();","  meter.arm();assert(canvas.__p0Coach67);report.initialCount=phys.world.colliders.len();");
edit("      name: 'pinned-r8-world',",`      name: 'pinned-r8-world',
      transform(source,id){
       if(id.endsWith('/cartography/m02-unified-yard.local.ts')){
         const k="  if(useForge52){";assert.equal(source.split(k).length,2);
         return source.replace(k,"  host.canvas.__yard75=rig;"+k);
       }
       if(id.endsWith('/cartography/m02-s43-carrier.ts')){
         const k=" function observe():S43Observation{";assert.equal(source.split(k).length,2);
         return source.replace(k," (globalThis.__groups75??=[]).push({id:o.id,n,at,beam,sleeve,rows,visualBatches,pin:pinMesh.c,obs:observe,t:()=>t,frame:(i,s)=>railFrame(paths[i].at(starts[i]+s))});"+k);
       }
      },`);
if(!a){code=code.replaceAll('===1182','===394').replaceAll('g.bodies===1414','g.bodies===626');}
if(lane==="survey")edit('  (await mod("world/sealed-cells")).armSealedCells(phys,canvas);',
 '  globalThis.__built75=[];phys.world.forEachCollider(c=>globalThis.__built75.push(c));\n  (await mod("world/sealed-cells")).armSealedCells(phys,canvas);');
const exercise=read(new URL('./exercise.mjs',import.meta.url),'utf8');
block('  tick(30,6);mark(', '  report.dock62=',exercise+'\n  check75({arm:"'+arm+'",detail:'+(lane==='survey')+',R:(await v.ssrLoadModule(es)).default,T,w,canvas,tick,game,phys,report,mark,verifyInitial,key,tapKey,horizontal,keysOK,assert,sha});\n');
if(lane==="run")edit("  report.dock62=",`  {
   // Same 101 m native reach as 62, now targeting an actual head. Outside timing.
   const R=(await v.ssrLoadModule(es)).default;
   const target=canvas.__yard75.points.east.rows.filter(r=>Math.abs(r.mesh.scale.y-.032)<1e-8)[35].c;
   const p=target.translation(),o={x:p.x,y:p.y+100,z:p.z},d={x:0,y:-1,z:0};
   const hit=w.castRayAndGetNormal(new R.Ray(o,d),101,true,undefined,undefined,undefined,undefined,x=>x===target&&x.isEnabled());
   assert(hit&&hit.collider===target&&hit.timeOfImpact>99&&hit.timeOfImpact<100.1&&hit.normal.y>.92&&!p0().fallback);
   report.far75={originY:o.y,timeOfImpact:hit.timeOfImpact,normal:[hit.normal.x,hit.normal.y,hit.normal.z],surfaceY:o.y-hit.timeOfImpact};
   report.peakRSSKiB=process.resourceUsage().maxRSS;
  }
  report.dock62=`);
mkdirSync(out);
for(const [name,content] of [['yard.mjs',code],['host.ts',host]])write(join(out,name),content,{flag:'wx'});
const child=spawnSync(process.execPath,[join(out,'yard.mjs'),root,web,join(rec,'field-habitat-v1/districts.json'),join(rec,'flora.json'),seed],
 {cwd:out,env:baseEnv(),encoding:'utf8',maxBuffer:64*1024*1024,stdio:['ignore','pipe','inherit']});
const line=child.stdout?.split('\n').find(s=>s.startsWith('C03_REPORT '));assert(line,child.error);
const r=JSON.parse(line.slice(11));r.arm75=arm;r.lane75=lane;
write(join(out,'private.json'),JSON.stringify(r),{flag:'wx'});
if(child.status!==0)console.error(r.error);assert.equal(child.status,0,r.error);assert.equal(r.source,src.sha256);assert.equal(r.test,sha(code+host));
assert.equal(r.main,src.files['src/main.ts']);assert(r.settlement&&r.path.noRescueWarp);
assert.equal(r.path.worldSteps,r.ticks);assert.equal(r.ticks,r.samples.length);assert.equal(r.ticks,r.solver.steps);
assert.deepEqual(source(root),src);
console.log(arm,lane,r.state,r.initialCount,r.ticks,r.motion,r.solver);
