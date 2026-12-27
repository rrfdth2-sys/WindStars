// A then B, one browser at a time. No private pixels are written to disk.
import assert from 'node:assert/strict';
import {mkdirSync,appendFileSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import {inflateSync} from 'node:zlib';
import {boot,menu,sha,closeShared} from './shared.mjs';
import {prepare} from './tap.mjs';
import {observe,compressed} from './check.mjs';
const [base,candidate,out]=process.argv.slice(2);
const receipt=JSON.parse(readFileSync(join(candidate,'result.json')));
assert.equal(receipt.mode,'on');
assert.equal(receipt.patch,sha(readFileSync(new URL('./static91.patch',import.meta.url))));
assert(receipt.verified&&receipt.typechecked&&receipt.originalIntact);
process.umask(0o077);
mkdirSync(out);
const pixels=new Map();
async function arm(side){
 const on=side==='B',dir=join(out,side);
 const log=(key,value)=>appendFileSync(join(out,side+'.jsonl'),JSON.stringify({key,value})+'\n');
 const {page,finish,meta}=await boot(on?join(candidate,'runner'):base,dir,prepare,{},{
    high:false,limit:310000,...(on?{launcher:receipt.launcher,web:receipt.web}:{})});
 try{
  const a=await page.evaluate(observe);log('begin',{...meta,...a});
  console.log(side,'observing',a.nodes,a.pools,a.source,a.boot);
  assert(a.empty&&a.offline&&a.source===112&&a.nodes===14663);
  const set=async(q,hour)=>log('settings',await page.evaluate(menu,{q,hour}));
  async function step(tag,pose){
    const d=await page.evaluate(opt=>window.__ws91.step(opt),{tag,pose});
    log('frame',d);
    console.log(side,tag,d.trace.serial,d.trace.draw,d.trace.tri,d.main.lamps,d.mirror.lamps,d.shadow.draw,d.images.main.sha.slice(0,10));
    for(const [key,im] of Object.entries(d.images)){
     const k=tag+'/'+key;
     if(!on){
       const data=Buffer.from(await page.evaluate(compressed,key),'base64');
       assert.equal(sha(inflateSync(data)),im.sha);
       pixels.set(k,data);
     }else{
       const ref=inflateSync(pixels.get(k));pixels.delete(k);
       const b=inflateSync(Buffer.from(await page.evaluate(compressed,key),'base64'));
       assert.equal(ref.length,b.length);assert.equal(b.length,im.width*im.height*4);assert.equal(sha(b),im.sha);
       let count=0,max=0,channels=0,total=0;
       if(!ref.equals(b))for(let i=0;i<b.length;i+=4){
        let hit=0;
        for(let j=0;j<4;j++){const diff=Math.abs(ref[i+j]-b[i+j]);if(diff){channels++;total+=diff;max=Math.max(max,diff);hit=1}}
        count+=hit;
       }
       log('pixels',{k,n:ref.length/4,count,max,channels,total});
       if(count)console.log('unequal',k,count,max);
     }
    }
    return d;
  }
  await set(1,10.35);
  await step('meadow');
  await page.mouse.move(640,435);await page.mouse.down({button:'right'});
  for(const [x,y,tag] of [[1040,420,'right'],[210,455,'left'],[640,435,'back']]){
    await page.mouse.move(x,y);await step(tag);
  }
  await page.mouse.up({button:'right'});
  await page.keyboard.down('Control');await page.keyboard.down('w');await step('walk');
  await page.keyboard.up('w');await page.keyboard.up('Control');
  await set(1,21.85);await step('night');
  await set(2,10.35);await step('high');
  await set(1,10.35);
  // Diagnostic camera poses only, no movement, clipping or teleport of the actor.
  await step('fixture-near',{eye:[-113,4.45,-51.8],aim:[-114.92,4.86,-54]});
  await step('fixture-facing',{eye:[-113,4.8,-55.5],aim:[-111.08,4.86,-54]});
  await step('fixture-hall',{eye:[-113,-7.9,-90],aim:[-119,-7.82,-85]});
  await step('edge-in',{eye:[0,36,162.99],aim:[0,0,0]});
  await step('edge-out',{eye:[0,36,163.01],aim:[0,0,0]});
  await step('follow');
  // Restore renderer and projection methods first. Only an additive clock origin
  // remains. The next intervals are browser-driven, with no fixed frame spacing.
  const native=await page.evaluate(n=>window.__ws91.resume(n),14);
  log('realtime',native);console.log(side,'real-time',native.length,native.map(x=>x.draw));
 }finally{
  const meta=await finish();log('end',meta);console.log(side,'closed',meta.end);
 }
}
try{
 await arm('A');
 await arm('B');
 assert.equal(pixels.size,0);
}finally{await closeShared()}
