// Offline fixed-step rehearsal. The pointer offsets come from our future
// Edge driver. Evaluate the real input and heading math without a browser.
// Only the local physical survey is present. Same-cart results stay separate.
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {transformSync} from 'esbuild';
import {V,m,open,bank,sha} from './m03-jade-link-host.local.mjs';
import {targets,labels} from './m03-jade-link-route.local.mjs';
const file=n=>'tests/m03-jade-link-'+n+'.local.mjs';
const source=read('src/main.ts','utf8'),driver=read(file('touch'),'utf8');
const radial=source.includes('const k=gain(x,y,.12)');
const decoder=source.match(/function moveStick\(e: PointerEvent\) \{[\s\S]*?\n  \}/)?.[0];
const command=driver.match(/function stick\(box,p,goal\)\{[\s\S]*?\n\}/)?.[0];
const direction=source.match(/dir\s*\.set\(x\s*\*\s*cos\((?:heading|yaw)\)[^;]*\.clampLength\(0,\s*1\);/)?.[0];
const gain=radial?read('src/controls.ts','utf8').match(/function gain\(x: number,[\s\S]*?\n\}/)?.[0]:'';
assert(decoder&&command&&direction&&(!radial||gain));
assert(driver.includes('gap<.85?70:120')&&driver.includes('goal[1]>199 ? .145 : .26')&&driver.includes('waitForTimeout(240)'));
const moduleOf=(text,external=()=>assert.fail('unexpected import'))=>{
  const code=transformSync(text,{format:'cjs',target:'es2022',loader:'ts'}).code;
  const mod={exports:{}};new Function('module','exports','require',code)(mod,mod.exports,external);return mod.exports;
};
const {map}=moduleOf(`const radial=${radial};const {hypot,cos,sin}=Math;
const assert=ok=>{if(!ok)throw Error("zero displacement")};
${gain}
${command}
const offset=stick;
export function map(rect,p,goal,dir){
  let stickX=0,stickY=0;
  const stickId=1,stick={firstChild:{style:{}},hasPointerCapture:id=>id===stickId,getBoundingClientRect:()=>rect};
  ${decoder}
  moveStick({...offset(rect,p,goal),pointerId:stickId});
  const x=stickX,z=stickY,yaw=0,heading=0;
  ${direction}
  return dir;
}`);
const {createJadeLink}=moduleOf(read('src/cartography/m03-jade-link.local.ts','utf8'),k=>{
  assert(['./active','./layout'].includes(k));return m;
});
const f=await open({surveyOnly:true}),{phys,world,game}=f;
const status=Object.freeze({m02Station:bank.id,m02Speed:'0.00000',m02Cart:'141.03000,8.62000,203.62000'});
const q=m.layout.features.find(a=>a.id==='jade-pines-j');
function simulate(close,far,settle){
  const dir=new V(),p=game.p,guide=createJadeLink(world.markers,status);
  const rect={x:14,left:14,y:310,top:310,width:110,height:110};
  game.warp(...bank.platform.center,0);
  for(let i=0;i<8;i++)game.tick(dir,false,false,0);
  const origin=p.clone(),stops=[],trace=[],lost=[],problems=[];
  let travel=0,maxMove=0,updates=0,minPine=Infinity,minPost=Infinity,minMark=Infinity,hints=0;
  function step(){
    const old=p.clone();
    game.tick(dir,false,false,0);
    const delta=old.distanceTo(p),tick=trace.length;
    const layer=world.layer(p),caption=guide(p,layer,phys.grounded&&!game.air);
    if(caption)hints++;
    if(!phys.grounded){lost.push({tick,xyz:p.toArray()});assert(!caption)}
    maxMove=Math.max(maxMove,delta);travel+=delta;
    if(tick>=9800)throw Error('time budget exhausted at '+p.toArray());
    if(phys.wall||game.fly||game.swim||game.climb||!phys.capsule.isEnabled()||delta>=.12||
       [10.35,21.25].some(h=>m.waters.sample(p,h,.025)))problems.push({tick,xyz:p.toArray(),delta});
    minPine=Math.min(minPine,Math.hypot(p.x-q.points[0][0],p.z-q.points[0][2])-.35*q.scale-.3);
    minPost=Math.min(minPost,Math.hypot(Math.max(0,Math.abs(p.x-142.56)-.07),Math.max(0,Math.abs(p.z-201.11)-.07))-.3);
    minMark=Math.min(minMark,Math.hypot(p.x-176,p.z-194)-.633-.3);
    trace.push([...p.toArray(),layer,!!phys.grounded,caption??null]);
  }
  for(const [i,goal] of targets.entries()){
    const name=labels[i],gap=()=>Math.hypot(p.x-goal[0],p.z-goal[1]);
    const tol=goal[1]>199 ? .145 : .26;
    let steps=0;
    while(gap()>=tol||!phys.grounded){
      if(++steps>160)throw Error('stalled at '+name+' '+p.toArray());
      const d=gap(),n=d<.04?3:d<.85?close:far;
      if(d>=.04)map(rect,p.toArray(),goal,dir); // a held stick stays held
      updates++;for(let k=0;k<n;k++)step();
    }
    dir.setScalar(0);for(let k=0;k<settle;k++)step();
    const caption=trace.at(-1).at(-1);
    stops.push({name,tick:trace.length,xyz:p.toArray(),offM:gap(),grounded:phys.grounded,caption});
  }
  const photo=stops.find(s=>s.name==='photo');
  const failed=stops.filter(s=>!s.grounded||s.offM>=.50||
    (['crest','back-crest'].includes(s.name)&&!s.caption?.includes('栖月桥'))||
    (s.name==='photo'&&!s.caption?.includes('听水洞摄影点')));
  return {close,far,settle,ticks:trace.length,updates,travel,maxMove,minPine,minPost,minMark,hints,lost,problems,
    photo,failed,returnM:p.distanceTo(origin),stops,trajectory:sha(JSON.stringify(trace))};
}
const cases=[[4,7,14],[5,8,15],[7,11,16]].map(a=>simulate(...a));
phys.world.free();
const tests=cases.map(c=>({cadence:[c.close,c.far,c.settle],ticks:c.ticks,lost:c.lost.length,problems:c.problems.length,
  failed:c.failed.map(s=>s.name),returnM:c.returnM,minPine:c.minPine,minPost:c.minPost,minMark:c.minMark,photo:c.photo.xyz}));
console.log(JSON.stringify(tests));
const pass=cases.every(c=>!c.problems.length&&!c.failed.length&&c.returnM<.20&&Math.min(c.minPine,c.minMark,c.minPost)>.8);
const result={status:pass?'PASS_NATIVE_STICK_REHEARSAL':'HOLD_NATIVE_STICK_REHEARSAL',radial,tests,cases,
  hashes:Object.fromEntries([file('host'),file('stick'),file('touch'),file('route'),'src/main.ts','src/cartography/m03-jade-link.local.ts',
    ...(radial?['src/controls.ts']:[])].map(p=>[p,sha(read(p))])),
  scope:'110 px input rectangle, yaw 0, three assumed cadences at 60 Hz. Physical road and shell only. Sign, original mark and tree bounds analytical. No real rail controller, browser events, rendering or time claims.',
  browser:'NOT RUN',touch:'NOT RUN',android:'NOT RUN'};
write(process.argv[2],JSON.stringify(result,null,2)+'\n',{flag:'wx'});
assert(pass,'retain rehearsal receipt');
