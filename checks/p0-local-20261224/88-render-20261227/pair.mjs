// One short SERIAL pair. Development instrumentation, never installed into the game.
// Keep compressed A pixels in memory and drop them immediately after comparison.
import assert from 'node:assert/strict';
import {mkdirSync,appendFileSync,readFileSync as read} from 'node:fs';
import {join} from 'node:path';
import {inflateSync} from 'node:zlib';
import {boot,menu,sha,save} from './app.mjs';
import {prepare,install,compressed} from './probe.mjs';

const [baseline,onDir,out]=process.argv.slice(2);
const on=JSON.parse(read(new URL('./on.json',import.meta.url)));
process.umask(0o077);
assert.equal(process.platform,'linux');
mkdirSync(out);
const kept=new Map(),diffs=[];
function compare(a,b,width){
 assert.equal(a.length,b.length);
 let pixels=0,channels=0,max=0,sum=0,alpha=0;
 let left=width,right=-1,bottom=Infinity,top=-1;
 if(!a.equals(b))for(let i=0;i<a.length;i+=4){
   let different=false;
   for(let j=0;j<4;j++){
     const d=Math.abs(a[i+j]-b[i+j]);
     if(d){different=true;channels++;alpha+=+(j===3);sum+=d;max=Math.max(max,d)}
   }
   if(!different)continue;
   pixels++;const x=(i/4)%width,y=Math.floor(i/4/width);
   left=Math.min(left,x);right=Math.max(right,x);top=Math.max(top,y);bottom=Math.min(bottom,y);
 }
 return {bytes:a.length,pixels,channels,alpha,sum,max,box:pixels?[left,bottom,right,top]:null};
}
async function images(page,arm,frame){
 for(const [pass,{width,height,sha:digest}] of Object.entries(frame.images)){
   const id=frame.tag+'/'+pass;
   const data=Buffer.from(await page.evaluate(compressed,pass),'base64'),bytes=inflateSync(data);
   assert.equal(sha(bytes),digest);assert.equal(bytes.length,width*height*4);
   if(arm==='A'){assert(!kept.has(id));kept.set(id,data);continue}
   assert(kept.has(id),id);
   const diff={id,...compare(inflateSync(kept.get(id)),bytes,width)};
   kept.delete(id);diffs.push(diff);
   if(diff.pixels)console.log('difference',diff);
   appendFileSync(join(out,'pixels.jsonl'),JSON.stringify(diff)+'\n');
 }
}
// Offsets into exactly the pinned Three and candidate index. No private source in output.
const offsets={'three-5nz4uJXg.js':{
 21667:'matrix3Multiply',30324:'textureMatrix',56788:'multiplyMatrices',60416:'compose',70870:'updateMatrix',
 70978:'updateMatrixWorld',122944:'cameraUpdate',145826:'skinUpdate',155247:'intersectsObject',545269:'renderBufferDirect'
},'index-BptkPBRy.js':{884297:'writeUnit',884402:'children',885006:'screen88',885395:'once'}};
async function coverage(cdp){
 const {result}=await cdp.send('Profiler.takePreciseCoverage'),entries=[];
 for(const {url,functions} of result){
   const file=url.split('/').at(-1),list=offsets[file];if(!list)continue;
   for(const {functionName,ranges} of functions){
     const {startOffset:start,endOffset:end,count}=ranges[0],key=Object.keys(list).find(n=>Math.abs(n-start)<=8);
     if(key||['updateMatrixWorld','updateMatrix','compose','multiplyMatrices','intersectsObject','renderBufferDirect'].includes(functionName))
       entries.push({file,name:functionName,start,end,method:list[key]||'unclassified',count});
   }
 }
 return entries.sort((a,b)=>a.start-b.start);
}
async function run(arm){
 const B=arm==='B',profile=join(out,arm),bundle=B?join(onDir,'play'):baseline;
 const {ctx,page,finish,meta}=await boot(bundle,profile,prepare,{},{high:true,limit:360000,
   ...(B?{launcher:on.launcher,web:on.manifest.sha256}:{})});
 const taps=[],frames=[],cpu={},menus=[];
 let cdp;
 const log=(kind,item)=>appendFileSync(join(out,arm+'.jsonl'),JSON.stringify({kind,item})+'\n');
 async function attach(layer){
   const tap={layer,...await page.evaluate(install)};
   taps.push(tap);log('attach',tap);
   console.log(arm,layer,'attached',tap.nodeCount,tap.edge,tap.bootSteps);
   assert(tap.owner&&!tap.backup);return tap;
 }
 async function settings(q,hour){const item=await page.evaluate(menu,{q,hour});menus.push(item);log('menu',item)}
 async function step(tag,pose,bench=false){
   if(cdp)await cdp.send('Profiler.takePreciseCoverage');
   const frame=await page.evaluate(arg=>window.__ws88.step(arg),{tag,pose});
   if(cdp)frame.coverage=await coverage(cdp);
   frames.push(frame);log('frame',frame);
   console.log(arm,tag,frame.actor.layer,frame.trace.draw,frame.trace.tri,frame.predict.eligible,frame.main.oneShot,
     frame.main.edge??'-',frame.between?.instances??'-',frame.images.main.sha.slice(0,12),frame.images.main.varied);
   if(bench&&B&&frame.main.oneShot){
     const stats=await page.evaluate(n=>window.__ws88.cpu(n),24);
     cpu[tag]=stats;log('cpu',{tag,...stats});
     console.log(arm,tag,'CPU',stats.times.length,stats.before.transforms===stats.after.transforms);
   }
   await images(page,arm,frame);return frame;
 }
 const down=async()=>{await page.mouse.move(640,435);await page.mouse.down({button:'right'})};
 const up=async()=>{await page.mouse.up({button:'right'})};
 const drag=async(x,y,tag,bench)=>{await page.mouse.move(x,y);await step(tag,undefined,bench)};
 try{
   const initial=await attach('L0');
   await settings(2,10.35);await step('q2-high');
   await settings(1,10.35);await step('meadow',undefined,true);
   await down();await drag(1100,410,'turn-right',true);await drag(200,455,'turn-left');await drag(640,435,'turn-back');await up();
   await page.keyboard.down('Control');await page.keyboard.down('w');
   for(let i=1;i<=3;i++)await step('walk-'+i);
   await page.keyboard.up('w');await page.keyboard.up('Control');
   await page.keyboard.down('d');await step('strafe');await page.keyboard.up('d');
   await settings(1,21.85);await step('night',undefined,true);
   await settings(1,10.35);
   // Never count functions during the isolated timing blocks.
   cdp=await ctx.newCDPSession(page);
   await cdp.send('Profiler.enable');
   await cdp.send('Profiler.startPreciseCoverage',{callCount:true,detailed:false});
   await step('shore',{eye:[-10,3.421,74],aim:[-14.9,0,60.84]});
   await step('edge-in',{eye:[31.99,18,78],...(initial.edge?{inside:true}:{aim:[0,0,0]})});
   await step('edge-out',{eye:[32.01,18,78],...(initial.edge?{inside:false}:{aim:[0,0,0]})});
   await step('far-in',{eye:[0,36,162.99],aim:[0,0,0]});
   await step('far-out',{eye:[0,36,163.01],aim:[0,0,0]});
   await step('return');
   await cdp.send('Profiler.stopPreciseCoverage');await cdp.send('Profiler.disable');await cdp.detach();cdp=null;
   for(const layer of ['L-1','L-2']){
     await page.evaluate(x=>sessionStorage.setItem('test-88-start',x),layer);
     await page.reload({waitUntil:'domcontentloaded'});
     await page.waitForFunction(()=>document.body?.dataset.ready==='1'||document.querySelector('#loading')?.textContent?.includes('失败'),null,{timeout:90000});
     if(await page.locator('#loading').count())throw Error(await page.locator('#loading').innerText());
     await attach(layer);
     const first=await step(layer);assert.equal(first.actor.layer,layer);
     await down();await drag(1040,420,layer+'-turn');await up();
   }
 }finally{await finish()}
 const data={arm,meta,taps,menus,frames,cpu};
 save(join(out,arm+'.json'),data);return data;
}
await run('A');await run('B');
assert.equal(kept.size,0);
save(join(out,'pixels.json'),diffs);
console.log('finished',diffs.length,'buffers',diffs.reduce((s,d)=>s+d.bytes/4,0),'pixels',
 diffs.reduce((s,d)=>s+d.pixels,0),'different');
