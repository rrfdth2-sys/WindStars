// Same input timing in both worlds, 6 simulation steps per observation, no GPU or draw-time inference.
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
process.umask(0o077);
const [c57,original,work62,work65,rec,seed,out]=process.argv.slice(2).map(p=>resolve(p));
assert.equal(process.argv.length,9,'node return.mjs CHECKS57 PAIRED_NATIVE WORK62 WORK65 REC SEED NEW_DIR');
const sha=x=>createHash('sha256').update(x).digest('hex');
function pinned(p,h){const b=read(p);assert.equal(sha(b),h,p);return b.toString()}
pinned(join(c57,'inputs.mjs'),'a2430837ec2f331132e46f5c5d8099816e08228e881c7d255349cad56bbb3262');
const {source,webInventory,save,baseEnv,sub}=await import(pathToFileURL(join(c57,'inputs.mjs')));
mkdirSync(out);
const result={mode:'Actual fixed-step controls and world, no GPU. Two lunges with an on-foot return toward the starting mark. No relocation or reset.',traces:{}};
for(const [id,work,expected] of [['65',work65,'f1e44c58d69e83f19916cf6c062d9d88adb2e3949c27b4410591bb1217f49573'],
 ['62',work62,'bd88c1b4ea824608e47f0e6e872d23b3c9619658e8a1effa4c3351c5ebf45f0c']]){
 const src=join(original,id+'-dash'),dir=join(out,id),app=join(work,'coach'),web=join(work,'web-coach');
 const host=pinned(join(src,'host.ts'),'ec3698a99b01d1c6524917e3342c70f653506d7b13c0cc9814f253b4599770ef');
 let code=pinned(join(src,'yard.mjs'),expected);
 const i=code.indexOf("    const before=game.p.clone(),actions=[]"),j=code.indexOf("  }else if(lane==='fault'){",i);
 assert(i>0&&j>i);
 code=sub(code,'  tick(24,4);','  tick(90,6);');
 const motion=String.raw`
    const segments=report.motion=[];
    function capture(label,n,settle=false,goal=null){
      const from=game.p.clone(),at=report.ticks;
      let count=0;
      do{
        tick(6,6);count++;
        const s=p0();
        assert(!s.fallback&&s.active<7784);
        segments.push({label,frame:count,step:report.ticks,active:s.active,ground:phys.grounded,anim:game.anim,action:game.action,
          metres:round(horizontal(from,game.p)),rise:round(game.p.y-from.y)});
        assert(count<60,'not at rest '+label);
      }while(count<n||goal&&!goal()||settle&&(!phys.grounded||game.anim!=='idle'||p0().active!==106));
      console.error(label,count,report.ticks-at,segments.at(-1).metres,segments.at(-1).rise,segments.at(-1).active);
    }
    const origin=game.p.clone();
    for(const name of ['first','repeat']){
      if(name==='repeat'){
        key('KeyS',true);capture('back',1,false,()=>game.p.z>=origin.z+1.75);key('KeyS',false);
        key('KeyW',true);capture('align',1,false,()=>game.p.z<=origin.z+.25);key('KeyW',false);
        capture('rest',3,true);
        report.returnOffset=round(horizontal(origin,game.p));
        report.returnHeight=round(game.p.y-origin.y);
        report.heading=round(game.yaw);
        console.error('return',report.returnOffset,report.returnHeight,report.heading)
      }
      assert(phys.grounded&&p0().active===106&&!rail.busy());
      tapKey('KeyQ');assert.equal(game.queue[0]?.code,'drive');capture(name,8);
      assert(segments.some(x=>x.label===name&&x.action==='lunge'));
      capture(name==='first'?'recover':'settle',name==='first'?8:7,true);
    }
    key('KeyW',true);capture('walk',4);key('KeyW',false);capture('release',2);
    tapKey('KeyR');capture('toggle',1);key('Space',true);key('KeyW',true);capture('flight',4);
    key('KeyW',false);key('Space',false);capture('flightRelease',1);
    assert(game.fly&&!phys.grounded&&game.health===100);
`;
 code=sub(code,code.slice(i,j),motion);
 mkdirSync(dir);write(join(dir,'host.ts'),host,{flag:'wx'});write(join(dir,'yard.mjs'),code,{flag:'wx'});
 const text=execFileSync(process.execPath,[join(dir,'yard.mjs'),app,web,join(rec,'field-habitat-v1/districts.json'),join(rec,'flora.json'),seed],
  {cwd:dir,env:baseEnv(),encoding:'utf8',stdio:['ignore','pipe','inherit'],maxBuffer:8*1024*1024});
 const r=JSON.parse(text.split('\n').find(k=>k.startsWith('C03_REPORT ')).slice(11));
 assert.equal(r.state,'PASS_DASH');assert.equal(r.test,sha(code+host));assert.equal(r.source,source(app).sha256);
 assert.equal(r.inputs.manifest,webInventory(web).manifest.sha256);
 assert(r.path.noRescueWarp&&r.ticks===r.path.worldSteps&&!r.firstFallback&&r.samples.length===r.ticks);
 assert(r.samples.every(x=>x.solves===1&&x.outers===1&&x.health===100));
 const summary={offset:r.returnOffset,height:r.returnHeight,yaw:r.heading,trace:r.path.trace,ticks:r.ticks,guardedSteps:r.samples.length,noWarp:r.path.noRescueWarp,
  stepSHA:sha(JSON.stringify(r.samples.map(x=>[x.position,x.ground,x.action,x.animation,x.scans,x.reused,x.full,x.reads,x.active,x.masked,x.health]))),
  firstThree:r.motion.filter(x=>['first','repeat'].includes(x.label)&&x.frame<=3),
  last:Object.fromEntries([...new Set(r.motion.map(x=>x.label))].map(k=>[k,r.motion.filter(x=>x.label===k).at(-1)]))};
 assert(summary.last.walk.metres>.25&&summary.last.walk.ground);
 assert(summary.last.flight.metres>.6&&summary.last.flight.rise>.6&&summary.last.flight.anim==='flight');
 result.traces[id]=summary;
 save(join(dir,'summary.json'),summary);
}
assert.deepEqual(result.traces['62'],result.traces['65']);result.same=true;save(join(out,'return.json'),result);
console.log('PASS',result.traces['65'].ticks);
