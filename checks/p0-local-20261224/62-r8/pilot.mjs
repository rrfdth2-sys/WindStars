import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {spawnSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
const [checks,native,root,web,rec,seed,out]=process.argv.slice(2).map(x=>resolve(x));
const {text,sha,sub,baseEnv,save,source,webInventory}=await import(pathToFileURL(join(checks,'inputs.mjs')));
assert.equal(source(root).sha256,'7c966296ece92e10d10aa9848f03febe1f2df0dbaa57f54c7e8a9d9c3c777d21');
assert.equal(webInventory(web).manifest.sha256,'8f3adf48df6422f40712a63c67a6c534116b2094d343194d0ff261708391c78e');
let driver=text(join(native,'dash/yard.mjs')),host=text(join(native,'dash/host.ts'));
assert.equal(sha(driver),'4cb6b5d1f7b913409044b96af060707c0fd7dbedec65f3ae17da6394d93ca826');
assert.equal(sha(host),'ec3698a99b01d1c6524917e3342c70f653506d7b13c0cc9814f253b4599770ef');
mkdirSync(out);
function transform(code,id){
  if(!id.endsWith('/world/solver-regions.ts'))return;
  const a='for(;i<handles.length;i++)set(handles[i],false);',b='while(i>0)set(handles[--i],true);';
  assert(code.includes(a)&&code.includes(b));
  const c=globalThis.untouched;
  return code.replace(a,'const t0=performance.now();'+(c?'':a)+'globalThis.m62.maskMs=performance.now()-t0;')
    .replace(b,'const t1=performance.now();'+(c?'':b)+'globalThis.m62.unmaskMs=performance.now()-t1;');
}
function meter(phys){
 const w=phys.world,pp=w.physicsPipeline,qp=w.queryPipeline;
 const m=globalThis.m62={};
 const time=(obj,k,key)=>{
   const orig=obj[k];assert.equal(typeof orig,'function');
   obj[k]=function(...args){const t=performance.now();try{return orig.apply(this,args)}
   finally{m[key]=(m[key]??0)+(performance.now()-t)}};
 };
 time(pp,'step','nativeMs');time(qp,'update','treeMs');
 return ()=>{
   time(w,'step','worldMs');time(qp,'update','indexMs');time(phys.controller,'computeColliderMovement','controllerMs');
   for(const k of ['castRay','castRayAndGetNormal','intersectionsWithRay','castShape','intersectionWithShape','intersectionsWithShape','intersectionsWithPoint','collidersWithAabbIntersectingAabb','projectPoint','projectPointAndGetFeature'])time(qp,k,'readMs');
   for(const k in m)delete m[k];
 };
}
for(const variant of ['flip','untouched']){
 const dir=join(out,variant);mkdirSync(dir);
 let s=driver;
 const edit=(a,b)=>s=sub(s,a,b);
 edit("const v = await createServer({","globalThis.untouched="+String(variant==='untouched')+";const v = await createServer({");
 edit("      name: 'pinned-r8-world',","      name: 'pinned-r8-world',transform:"+transform.toString()+",");
 const arm='  (await mod("world/sealed-cells")).armSealedCells(phys,canvas);';
 edit(arm,"  const meter=("+meter.toString()+")(phys);\n"+arm+"\n  meter();");
 edit("      io.simulate(step);","      const start62=performance.now();io.simulate(step);");
 edit("      report.ticks++;","      m62.simMs=performance.now()-start62;report.ticks++;");
 edit('report.samples.push({tick:report.ticks,active:s.active,masked:z.masked,bypass:z.bypass,buffers:s.buffers,full:s.fullIndexes});',
 'report.samples.push({tick:report.ticks,nonforge:z.masked,full:s.fullIndexes,...m62});for(const k in m62)delete m62[k];');
 edit("  tick(24,4);","  tick(120,4);");
 edit("  report.guards={proof:","  tick(90,6);report.guards={proof:");
 for(const [p,data] of [['yard.mjs',s],['host.ts',host]])write(join(dir,p),data,{flag:'wx'});
 const q=spawnSync(process.execPath,[join(dir,'yard.mjs'),root,web,join(rec,'field-habitat-v1/districts.json'),join(rec,'flora.json'),seed],{cwd:dir,env:baseEnv(),encoding:'utf8',maxBuffer:1<<23,stdio:['ignore','pipe','inherit']});
 assert.equal(q.status,0);
 const r=JSON.parse(q.stdout.split('\n').find(x=>x.startsWith('C03_REPORT ')).slice(11));
 console.log(variant,r.state,r.path,r.samples.at(-1));
 for(const [stage,rows] of [['stationary',r.samples.slice(24,120)],['dash',r.samples.slice(120,195)],['after',r.samples.slice(195)]]){
  const times={};for(const k of ['simMs','worldMs','nativeMs','maskMs','unmaskMs','readMs','controllerMs','indexMs','treeMs']){
   const xs=rows.map(x=>x[k]??0).sort((a,b)=>a-b);
   times[k]=[xs[Math.floor(xs.length*.5)],xs[Math.floor(xs.length*.95)],xs.reduce((a,b)=>a+b,0)/xs.length].map(x=>+x.toFixed(3));
  }console.log(stage,JSON.stringify(times));
 }
 save(join(dir,'profile.json'),{mode:variant,trace:r.path.trace,samples:r.samples});
}
