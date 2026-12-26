// Countercheck differing native winners. Keep input and original return
// values untouched. The comparison pipeline has no world step or solver.
// Only the two audited support methods need a local tape, never published.
import assert from 'node:assert/strict';
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
const [version,...args]=process.argv.slice(2);
assert(['55','56'].includes(version)&&args.length===7,
  'node ties.mjs 55|56 C03 CANDIDATE CLEAN_WEB RECOVERY SEED AUDIT_RECEIPT PRIVATE_PAIR_WORK');
const [c03,root,web,rec,seed,ref,work]=args.map(k=>resolve(k)),prior=JSON.parse(readFileSync(ref));
assert.equal(prior.version,version);assert.equal(prior.route,'audit');assert.equal(prior.ticks,3542);
assert(readFileSync(join(root,'src/cartography/rail-volume.ts'),'utf8').includes('railHeadTopM=.206,'));
const sha=s=>createHash('sha256').update(s).digest('hex');
let code=readFileSync(new URL('./native.mjs',import.meta.url),'utf8').replace(/\r\n/g,'\n');
const driver=sha(code);
assert.equal(driver,'6c57d6647163447a860f55486c29a7f4076a4519f4e2e8ec342770f0842d822a');
const sub=(a,b)=>{assert.equal(code.split(a).length,2,a);code=code.replace(a,()=>b)};
sub("new URL('../55-r8/native.mjs',import.meta.url)","new URL("+JSON.stringify(new URL('../55-r8/native.mjs',import.meta.url).href)+")");
sub("  if(stopTest){","  if(stopTest||audit){");
sub("    const a='  await exercise", "    if(!stopTest)return s;\n    const a='  await exercise");
sub('  const qp=phys.world.queryPipeline;',countercheck.toString()+'\n  const tape=countercheck(phys,canvas,report);\n  const qp=phys.world.queryPipeline;');
sub('      const r=fn.apply(this,a);',String.raw`
      if(k==="intersectionsWithShape"){
        const original=a[5],p=a[2],q=a[3],s=a[4],entry={tick:report.ticks,position:xyz(p),rotation:[...xyz(q),q.w],
          shape:[s.type,xyz(s.halfExtents),s.halfHeight,s.radius],seen:[]};
        (report.multi??=[]).push(entry);
        a[5]=function(h){const r=original.call(this,h);entry.seen.push([h,r]);return r};
      }
      const r=fn.apply(this,a);`);
sub('          add(k,[report.ticks,head,h(r),','          tape.record(k,a,head,r);\n          add(k,[report.ticks,head,h(r),');
sub('      const result={steps,notGrounded:', '      tape.close();\n      const result={steps,notGrounded:');
if(version==='55')mkdirSync(work,{mode:0o700});
const driverFile=join(work,'compare'+version+'.mjs');
writeFileSync(driverFile,code,{flag:'wx',mode:0o600});
const proc=spawnSync(process.execPath,[driverFile,version+'-audit',c03,root,web,rec,seed,join(work,version)],
  {encoding:'utf8',stdio:['ignore','pipe','inherit'],maxBuffer:4*1024*1024});
assert.equal(proc.status,0);
const run=JSON.parse(proc.stdout);
for(const k of ['version','route','state','inputs','events','contacts','ownership','main','roster','ticks','control','retraction','secondTrip']){
  assert.deepEqual(run[k],prior[k],k);
}
assert.equal(run.paired?.length,run.ownership.length);
const windows=run.paired.map((b,i)=>{
  const q=run.ownership[i],count=q.trace.count;
  assert.equal(b.calls,(count.castRayAndGetNormal?.calls??0)+(count.castShape?.calls??0));
  return {label:q.label,...b};
});
assert.equal(run.multi.length,6);
const multi={calls:run.multi.length,seen:run.multi.map(r=>r.seen.length),ordered:sha(JSON.stringify(run.multi))};
console.log(JSON.stringify({version,driver,ticks:run.ticks,replayMatchesAudit:true,multi,windows},null,2));

function countercheck(phys,canvas,report){
  const isNew=!!canvas.__p0Query56,w=phys.world;
  const {readFileSync,writeFileSync}=req('node:fs'),{gzipSync,gunzipSync}=req('node:zlib');
  const file=()=>new URL('../../55/run/rail-'+report.paired.length+'.gz',import.meta.url);
  const xyz=p=>p?[p.x,p.y,p.z]:null;
  const result=r=>r?[r.collider?.handle??r.colliderHandle,r.timeOfImpact??r.time_of_impact,
    xyz(r.normal),xyz(r.normal1),xyz(r.normal2)]:null;
  const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  const material=h=>canvas.__testYard56.rig.physical.get(h)?.group;
  report.paired=[];
  let rows,metrics,mirror,lastTick,reconciled;
  function init(){
    if(rows)return;
    rows=isNew?JSON.parse(gunzipSync(readFileSync(file()))):[];
    metrics={calls:0,changed:0,keys:{},steel:0,changedInput:0,changedPresence:0,changedHandle:0,
      changedImpact:0,changedNormal:0,eligible:0,witnesses:0,raisedMisses:0,
      heightLimit:.024,normalLimit:.92,maxImpactDelta:0,maxNormalDelta:0,maxError:0,minNormal:1,
      accepted:0,sameDecision:0,examples:[]};
    reconciled=createHash('sha256');
  }
  function record(k,a,head,hit){
    if(k!=='castRayAndGetNormal'&&k!=='castShape')return;
    init();
    const now=[report.ticks,k,head,result(hit)],index=metrics.calls++;
    if(!isNew){rows.push(now);return}
    const row=rows[index];assert(row);
    if(same(row,now))return;
    const m=metrics,sweep=k==='castShape',u=row[3],v=now[3];
    m.changed++;m.keys[k]=(m.keys[k]??0)+1;
    const example={tick:report.ticks,index,k};
    if(m.examples.length<3)m.examples.push(example);
    if(!same(row.slice(0,3),now.slice(0,3))){m.changedInput++;return}
    if(!u||!v){m.changedPresence++;return}
    if(u[0]!==v[0])m.changedHandle++;
    if(u[1]!==v[1])m.changedImpact++;
    if(!same(u.slice(2),v.slice(2)))m.changedNormal++;
    const z=sweep?3:2,dir=sweep?a[4]:a[2].dir,which=sweep?13:9,max=a[sweep?7:3];
    const error=p=>Math.abs(p[1]+(sweep?.005:0)-.39+.206);
    const normal=p=>{
      const [x,y,z1]=p[z],n=-(x*dir.x+y*dir.y+z1*dir.z);return sweep?Math.abs(n):n;
    };
    const good=p=>error(p)<=.024&&normal(p)>=.92;
    const dt=Math.abs(u[1]-v[1]),dn=Math.hypot(...u[z].map((s,i)=>s-v[z][i]));
    m.maxImpactDelta=Math.max(m.maxImpactDelta,dt);m.maxNormalDelta=Math.max(m.maxNormalDelta,dn);
    m.minNormal=Math.min(m.minNormal,normal(u),normal(v));m.maxError=Math.max(m.maxError,error(u),error(v));
    m.sameDecision+=Number(good(u)===good(v));m.accepted+=Number(good(u)&&good(v));
    Object.assign(example,{support:[material(u[0]),material(v[0])],dt,dn,t:[u[1],v[1]],normal:[normal(u),normal(v)]});
    if(material(u[0])!=='steel'||material(v[0])!=='steel')return;
    m.steel++;
    const filter=a[which];
    if(max!==.51||typeof filter!=='function'||!filter(u[0])||!filter(v[0]))return;
    m.eligible++;
    if(!mirror){
      mirror=new w.queryPipeline.constructor();
    }
    if(lastTick!==report.ticks){mirror.update(w.colliders);lastTick=report.ticks}
    for(const p of [u,v]){
      const c=w.colliders.get(p[0]);
      assert(c&&c.isValid()&&c.isEnabled()&&!c.isSensor());
      const b=a.slice();b[which]=h=>h===p[0]&&filter(h);
      const check=result(mirror[k](...b));
      if(same(p,check))m.witnesses++;
      const origin=sweep?a[2]:a[2].origin,up={x:origin.x,y:origin.y+8,z:origin.z};
      b[2]=sweep?up:new a[2].constructor(up,dir);
      const negative=mirror[k](...b);
      if(negative==null)m.raisedMisses++;
      reconciled.update(JSON.stringify([index,k,p,check,!!negative])+'\n');
    }
  }
  function close(){
    init();
    if(!isNew)writeFileSync(file(),gzipSync(JSON.stringify(rows),{level:1}),{flag:'wx',mode:0o600});
    assert.equal(rows.length,metrics.calls);
    if(mirror){mirror.free();mirror=undefined;lastTick=undefined}
    report.paired.push(!isNew?{calls:metrics.calls}:metrics.changed?
      {...metrics,reconciled:reconciled.digest('hex')}:{calls:metrics.calls,changed:0});
    rows=undefined;
  }
  return {record,close};
}
