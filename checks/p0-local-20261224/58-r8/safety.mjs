// Inherit the independent Rapier / real sealed chain adversarial suite.
// No test replacement. Add four fresh unsafe player cases and an exhaustive
// geometry oracle. No actual routing or access to the sealed survey.
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {sha,sub,read,json,pinned,save,load} from './host.mjs';
import {view,files} from './overlay.mjs';
assert.equal(process.argv.length,9,'node safety.mjs CHECKS57 WORK57 RECOVERY SEED CHECKS_P0_56 OVERLAY NEW_DIR');
const [checks,work,rec,seed,p0,overlay,out]=process.argv.slice(2).map(x=>resolve(x));
const env=await load(checks,work,rec,seed),candidate=view(env,overlay);
assert.equal(candidate,json(join(overlay,'overlay.json')).candidate);
const old=join(p0,'54-retirement','retirement.mjs');
pinned(old,'085ac86584cabf887d3928cd49f9d65d43d568273ac2d2335ed2d95b2b975849');
let script=pinned(join(p0,'56-r8','safety.mjs'),'6b73bf8214db2f7251cf9a61fad08f88fff99a55e47212ac89eeca38b1a38329');
script=sub(script,"new URL('../54-retirement/retirement.mjs',import.meta.url)",'new URL('+JSON.stringify(pathToFileURL(old).href)+')');
const edit=(a,b)=>'sub('+JSON.stringify(a)+','+JSON.stringify(b)+');';
const token='const selected=process.argv.slice(4);';
script=sub(script,token,[
  edit('src = readFileSync(k,','src = readFileSync(Object.hasOwn('+JSON.stringify(files)+',rel)?resolve('+JSON.stringify(overlay)+',rel):k,'),
  edit('  progress("run", mode);','  env.VITE_WS_PRIVATE_P0_FORGE_58="1";\n  progress("run", mode);'),
  edit('  domain: "out-of-domain-or-motion",',
    ['domain','fastPlayer','domainPlayer','changedRate','lostPath'].map(k=>'  '+k+': "out-of-domain-or-motion",').join('\n')),
  edit('        domain: () => (actors[0].next = [32768, 0, 0]),',[
    '        domain: () => (actors[0].next = [32768, 0, 0]),',
    '        fastPlayer: () => body.setNextKinematicTranslation(new V(.801,98,115)),',
    '        domainPlayer: () => {const v=new V(32760,98,115);body.setTranslation(v,true);body.setNextKinematicTranslation(v)},',
    '        changedRate: () => {body.setNextKinematicTranslation(new V(.5,98,115));step();w.timestep=1/59},',
    '        lostPath: () => {body.setNextKinematicTranslation(new V(.5,98,115));step();',
    '          const x=new V(2,98,115);body.setTranslation(x,true);body.setNextKinematicTranslation(x);',
    '          assert(body.linvel().x>29);},'
  ].join('\n')),
  edit('  else if (mode === "motion") actorRun();',[
    '  else if (mode === "motion") {actorRun();',
    '    rec.oracle=('+proof.toString()+')(w,B,req,sha);',
    '  }'
  ].join('\n')),
  token
].join('\n'));
mkdirSync(out,{mode:0o700});
const entry=join(out,'safety56.mjs');
writeFileSync(entry,script,{flag:'wx'});
const summary={candidate,driver:sha(script),scope:'Rapier 0.17.3, real closed geometry, test actors and mine registration. No public route.',
  runs:[],faults:[]};
for(const [g,modes] of [['motion',['motion','fastPlayer','domainPlayer','changedRate','lostPath']],
  ['regression',['gates','queries','retire','lift','coarse','visits','dock','proof']],
  ['basic',['faults']]]){
  const run=spawnSync(process.execPath,[entry,env.root,join(out,g),...modes],{
    encoding:'utf8',stdio:['ignore','pipe','inherit'],env:env.baseEnv(),maxBuffer:20*1024*1024});
  assert(run.stdout,run.signal);
  const res=JSON.parse(run.stdout);save(join(out,g+'.json'),res);
  assert.equal(run.status,0,res.error);
  assert.equal(res.status,'PASS');
  for(const [k,hashes] of Object.entries(files))assert.equal(res.sources[k],hashes[1]);
  if(g==='regression')summary.gates=res.gates;
  if(g==='motion')summary.oracle=res.runs[0].oracle;
  for(const r of res.runs){
    if(r.mode.startsWith('dock/'))summary.runs.push({mode:r.mode,active:r.active,builds:r.builds,hit:r.hit,checks:r.trace?.length,dockEpoch:r.dock?.epoch});
    else summary.runs.push({mode:r.mode,registered:r.registered,pins:r.pins,steps:r.sealed.steps,
      active:r.sealed.active,fallbacks:r.guard.fallbacks,visuals:r.visuals});
  }
  if(g!=='motion')summary.faults.push(...res.faults);
}
assert.equal(new Set(summary.faults.map(x=>x.mode)).size,summary.faults.length);
assert(summary.faults.length>=61);
for(const f of summary.faults)assert(f.initial===7784&&f.after110===7784&&f.reason,f.mode);
save(join(out,'safety.json'),summary);
console.log(JSON.stringify({candidate,runs:summary.runs.length,faults:summary.faults.length,oracle:summary.oracle}));

function proof(w,B,req,sha){
  const {createGuardedForgePlanner}=req('studio/forge/p0-playable-guarded.ts');
  const domain=req('src/world/solver-regions.ts').solverDomain53;
  const {byHandle,pins,pinHalos,cells}=B.registry,owned=B.owned;
  assert.equal(cells.size,932);assert.equal(owned.length,7784);
  const policy={enabled:true,domain,geometryEpoch:41,playerPath58:()=>true};
  const create=(o=policy,registry=B.registry)=>createGuardedForgePlanner(w,registry,owned,o);
  const plan=create(),legacy=create({...policy,playerPath58:undefined});
  const frame=(p,r,extra={})=>({complete:true,geometryEpoch:41,expected:[{id:"player",role:"player"}],
    actors:[{id:"player",role:"player",at:p,next:p,radiusM:r,...extra}]});
  const denial=(f,why,owner=plan)=>{
    const r=owner.planFrame(f);assert(r.fallback);assert.equal(r.reason,why);assert.deepEqual(r.handles,owned);
  };
  const reason='out-of-domain-or-motion';
  const large=frame([0,18,115],79);
  denial(large,reason,legacy);
  denial(frame([0,18,115],79,{next:[0,18,115]}),reason);
  denial(frame([0,18,115],79,{itinerary:[]}),reason);
  denial(frame([32710,0,0],79),reason);
  denial({...large,geometryEpoch:40},'geometry-epoch');
  denial({...large,complete:false},'incomplete-roster');
  denial(frame([NaN,0,0],79),'invalid-actor');
  const many={...large,actors:[...large.actors,{id:'cart',role:'vehicle',at:[0,0,0],next:[0,0,0],radiusM:79}],
    expected:[...large.expected,{id:'cart',role:'vehicle'}]};
  denial(many,reason);
  const itinerary=Array(2048).fill({from:[0,0,0],to:[0,0,0],radiusM:1.15});
  denial(frame([0,0,0],1.15,{itinerary}),'itinerary');
  const enlarged=new Map(cells);
  while(enlarged.size<=8192)enlarged.set((enlarged.size+5000)+',0,0',[]);
  denial(large,reason,create(policy,{...B.registry,cells:enlarged}));
  const shape=owned.map(h=>byHandle.get(h)),result=[];
  let seed=581226;
  const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const counts={cases:0,wide:0,empty:0,hit:0,halos:[0,0],both:0,compared:0,equal:0,
    maxEffectiveCells:0,maxVolume:0,maxSelected:0,negative:10};
  const indexed=[...cells.keys()].map(k=>k.split(',').map(Number));
  const check=(p,r)=>{
    const min=p.map(x=>x-r),max=p.map(x=>x+r);
    const overlap=(a,b)=>a.min[0]<=b.max[0]&&a.max[0]>=b.min[0]&&
      a.min[1]<=b.max[1]&&a.max[1]>=b.min[1]&&a.min[2]<=b.max[2]&&a.max[2]>=b.min[2];
    const bounds={min,max},halos=pinHalos.map(x=>overlap(x,bounds));
    const need=owned.filter((h,i)=>pins.includes(h)||overlap(shape[i],bounds)||
      halos[0]&&overlap(shape[i],pinHalos[0])||halos[1]&&overlap(shape[i],pinHalos[1]));
    const got=plan.planFrame(frame(p,r));
    assert(!got.fallback);assert.deepEqual(got.halos,halos);assert.deepEqual(got.handles,need);
    const lo=min.map(v=>Math.floor(v/6)),hi=max.map(v=>Math.floor(v/6));
    const n=lo.reduce((v,x,i)=>v*(hi[i]-x+1),1);
    const count=indexed.filter(x=>x.every((v,i)=>lo[i]<=v&&v<=hi[i])).length;
    if(n<=8192){assert.deepEqual(legacy.planFrame(frame(p,r)),got);counts.equal++}
    else counts.wide++;
    if(need.length===2)counts.empty++;else counts.hit++;
    for(let j=0;j<2;j++)if(halos[j])counts.halos[j]++;
    if(halos.every(Boolean))counts.both++;
    counts.maxEffectiveCells=Math.max(counts.maxEffectiveCells,count);
    counts.maxVolume=Math.max(counts.maxVolume,n);
    counts.maxSelected=Math.max(counts.maxSelected,need.length);
    counts.cases++;counts.compared+=owned.length;
    result.push([p,r,need.length,count,halos]);
  };
  for(const p of [[0,18,115],[-84,10,-81],[-49,25,-199],[-106,-26,-156],[30000,-30000,0],
    ...pins.map(h=>byHandle.get(h).min)]){
    for(const r of [13.86,54,57,58.16943543572651,60,78.97745407076172,133,158])check(p,r);
  }
  // Exact grid seams, negative coordinates, endpoint touches and offsets in all three axes.
  for(let i=0;i<384;i++){
    const c=shape[Math.floor(rng()*shape.length)],r=13.86+rng()*144;
    const p=c.min.map((v,j)=>i%4===0&&j===i%3?Math.floor(v/6)*6+r:
      i%4===1&&j===i%3?v-r:v+(rng()-.5)*2.5*r);
    check(p,r);
  }
  assert(counts.halos.every(x=>x>0)&&counts.wide>100&&counts.empty>0&&counts.hit>0);
  return {...counts,registry:cells.size,sha256:sha(JSON.stringify(result))};
}
