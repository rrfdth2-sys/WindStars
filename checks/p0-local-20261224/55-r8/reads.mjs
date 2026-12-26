// Isolate query overhead in the original, unpatched R8 host. No timestamps
// are reported. Vite wraps existing reads only, each call forwards once.
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
assert.equal(process.argv.length,9,'node reads.mjs 53|54|55 C03 SOURCE CLEAN_WEB RECOVERY SEED NEW_WORK');
const version=process.argv[2];assert(['53','54','55'].includes(version));
const [c03,root,web,recovery,seed,work]=process.argv.slice(3).map(p=>resolve(p));
let runner=readFileSync(new URL('native.mjs',import.meta.url),'utf8').replace(/\r\n/g,'\n');
const digest=createHash('sha256').update(runner).digest('hex');
assert.equal(digest,'b31467a14ca140b94597e7740038e9ed8067385345b05a73000861537e82e972');
const sub=(a,b)=>{assert.equal(runner.split(a).length,2,a);runner=runner.replace(a,()=>b)};
const before='    "        if(!id.endsWith(\'/cartography/m02-forge-p054.local.ts\'))return null;",';
const plug='if(/\\/(?:p0-owner53|p0-dock55|sealed-cells)\\.ts$/.test(id))return ('+tag.toString()+')(code,id);';
sub(before,'    '+JSON.stringify(plug)+',\n'+before);
const anchor="for(const [k,s] of [['yard.mjs',runner],['host.ts',host]])";
sub(anchor,[observe.toString(),windowTest.toString(),modify.toString(),'runner=modify(runner);',anchor].join('\n'));
sub("mode.endsWith('-slope')?'PASS_R8_SLOPE':'PASS_NATIVE_YARD'","'PASS_DOCK_QUERY_WINDOW'");
mkdirSync(work,{mode:0o700});
const file=join(work,'count.mjs');
writeFileSync(file,runner,{flag:'wx',mode:0o600});
const runnerCase=spawnSync(process.execPath,[file,version,c03,root,web,recovery,seed,join(work,'case')],
  {encoding:'utf8',stdio:['ignore','pipe','inherit']});
assert.equal(runnerCase.status,0);
const r=JSON.parse(runnerCase.stdout),{state,inputs,main,test,ticks,readWindows,events,contacts}=r;
assert(!r.control&&!r.traversal&&!contacts.length);
assert.equal(state,'PASS_DOCK_QUERY_WINDOW');
assert.equal(readWindows.length,3);
assert.equal(events.at(-1).s,'ramp-open');
console.log(JSON.stringify({scope:'Separate unpatched R8 native query counts. No passenger commands, remote probes or timing.',
  harness:digest,version,state,inputs,main,test,ticks,events,readWindows},null,2));

function tag(code,id){
  const sub=(a,b)=>{assert.equal(code.split(a).length,2,a);code=code.replace(a,()=>b)};
  if(id.endsWith('/p0-owner53.ts')){
    sub('const ids=roster.proof[group]?.(),base=roster[group];',
      'const ids=reason55(w,"roster-"+group,()=>roster.proof[group]?.()),base=roster[group];');
    sub('const {at,next,r}=a.read();',
      'const {at,next,r}=reason55(w,(a.role==="lift"?"lift":roster.yard.includes(a.id)?"yard":"service")+"-"+roster.rows.indexOf(a),()=>a.read());');
  }else if(id.endsWith('/p0-dock55.ts')){
    sub('const atBerth=()=>owner.stopped()&&','const atBerth=()=>reason55(w,"berth",()=>owner.stopped())&&');
  }else{
    sub('      beforeStep();\n      const result=step.apply(this,args);',
      '      reason55(w,"beforeStep",()=>beforeStep());\n      const result=step.apply(this,args);');
  }
  return code+'\nfunction reason55<T>(w:any,key:string,read:()=>T):T{return w.__read55?w.__read55(key,read):read()}';
}

function modify(s){
  const cut=(a,b)=>{assert.equal(s.split(a).length,2,a);s=s.replace(a,()=>b)};
  cut('  await exercise({R,railFrame,canvas,phys,tick,report,status,snapshot,version});',
    [observe.toString(),windowTest.toString(),
     '  const sampleReads=observe(phys.world);report.readWindows=[];',
     '  const measureDock=label=>windowTest({sampleReads,canvas,phys,tick,report,status,snapshot,version,label});',
     '  measureDock("idle");'].join('\n'));
  const a='  const edge = new V(...dock.edge),',b="  report.state='PASS_NATIVE_YARD';";
  assert(s.split(a).length===2&&s.split(b).length===2&&s.indexOf(a)<s.indexOf(b));
  cut(s.slice(s.indexOf(a),s.indexOf(b)+b.length),[
    '  measureDock("open");',
    "  click('retract');tick(3);assert(!status().dock.open);",
    '  measureDock("closed");',
    '  for(const [k,v] of old)assert.equal(localStorage.getItem(k),v);',
    "  report.state='PASS_DOCK_QUERY_WINDOW';"
  ].join('\n'));
  return s;
}

function observe(w){
  const qp=w.queryPipeline;
  let active,context='outside',depth=0;
  Object.defineProperty(w,'__read55',{value:(tag,fn)=>{
    const prior=context;
    context=tag;
    try{return fn()}finally{context=prior}
  }});
  for(const k of ['castRay','castRayAndGetNormal','intersectionsWithRay','castShape','intersectionWithShape',
    'intersectionsWithShape','intersectionsWithPoint','projectPoint','projectPointAndGetFeature',
    'collidersWithAabbIntersectingAabb']){
    const native=qp[k];assert.equal(typeof native,'function');
    qp[k]=function(...a){
      if(!active||depth)return native.apply(this,a);
      const key=context+'/'+k;
      active[key]=(active[key]??0)+1;
      depth++;
      try{return native.apply(this,a)}finally{depth--}
    };
  }
  return fn=>{
    const calls={};
    assert(!active&&!depth&&context==='outside');
    active=calls;
    try{fn()}finally{active=undefined}
    return calls;
  };
}

function windowTest({sampleReads,canvas,phys,tick,report,status,snapshot,version,label}){
  const steps=144,start=report.ticks,first=canvas.__p0SealedRead();
  const calls=sampleReads(()=>tick(steps,6));
  const last=canvas.__p0SealedRead(),total=Object.values(calls).reduce((n,r)=>n+r,0);
  const tagged=Object.entries(calls).reduce((n,[k,r])=>n+(k.startsWith('outside/')?0:r),0);
  const dock=canvas.__p0Dock55?.();
  const opened=label==='open',fallback=label!=='idle'&&version!=='55';
  assert.equal(last.steps-first.steps,steps);assert.equal(report.ticks-start,steps);
  assert.equal(last.active,fallback?7784:106);
  assert.equal(last.fallback,fallback?'shape-change:setShape':'');
  assert.equal(!!status().dock?.open,opened);
  assert(phys.grounded&&phys.capsule.isEnabled()&&status().grounded);
  if(version==='55')assert(dock.epoch===['idle','open','closed'].indexOf(label)&&!dock.refusals);
  snapshot(label);
  report.readWindows.push({label,start,steps,active:last.active,fallback:last.fallback,epoch:dock?.epoch??null,
    grounded:phys.grounded,updates:last.fullIndexes-first.fullIndexes,total,tagged,calls});
}
