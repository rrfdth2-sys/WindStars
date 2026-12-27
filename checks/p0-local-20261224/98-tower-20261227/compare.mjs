// Three original entry calls, serial, independent empty contexts in ONE browser.
// No pixel data, application files, GPU buffers or profiles leave memory through these logs.
import assert from 'node:assert/strict';
import {appendFileSync,mkdirSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import {inflateSync} from 'node:zlib';
import {boot,menu,sha,closeShared} from './shared.mjs';
import {prepare} from './tap.mjs';
import {observe} from './observe.mjs';
const [runner,candidate,out,mode]=process.argv.slice(2);
const resume=mode==='after-original-stop';
assert(resume||mode===undefined);
const on=JSON.parse(readFileSync(new URL('./on.json',import.meta.url)));
process.umask(0o077);mkdirSync(out);
const cache=new Map(),twin=new Map();
const seconds=Number(process.env.WS_STOP_AT||1e12)-Date.now()/1000;
// Fix the same view list once for all three contexts before the first launch.
const short=seconds<(resume?320:555),brief=seconds<(resume?250:400);
const ticks=(resume?seconds<440:short)?0:9;
const channels=['main','mirror','shadow','post'];
function diff(a,b){
 assert.equal(a.length,b.length);let count=0,channels=0,max=0,total=0;
 const samples=[];
 if(!a.equals(b))for(let i=0;i<b.length;i+=4){
   let hit=0;
   for(let j=0;j<4;j++){const x=Math.abs(a[i+j]-b[i+j]);if(x){channels++;total+=x;max=Math.max(max,x);hit=1}}
   if(hit&&samples.length<16)samples.push(i/4);
   count+=hit;
 }
 return {n:b.length/4,count,channels,max,total,samples};
}
async function compressed(key){
 const a=window.__ws96.rawPixels[key];
 const stream=new Blob([a]).stream().pipeThrough(new CompressionStream('deflate'));
 const data=await new Response(stream).blob();
 return await new Promise((resolve,reject)=>{
   const f=new FileReader();f.onload=()=>resolve(f.result.split(',')[1]);f.onerror=reject;f.readAsDataURL(data);
 });
}
async function session(side){
 const variant=side==='B',log=(key,value)=>appendFileSync(join(out,side+'.jsonl'),JSON.stringify({key,value})+'\n');
 const {page,finish,meta}=await boot(variant?candidate:runner,join(out,side),prepare,{},
   {limit:380000,...(variant?{launcher:on.launcher,web:on.web}:{})});
 try{
   const info=await page.evaluate(observe);
   log('begin',{...meta,...info,short,brief,ticks});
   console.log(side,'scene',info.nodes,'fixed',info.fixed.length,'uniforms',info.uniformLimit,'dynamic',JSON.stringify(info.dynamic));
   assert(info.offline&&info.empty&&info.nodes===14663&&info.fixed.length===274);
   const set=async(q,hour)=>log('settings',await page.evaluate(menu,{q,hour}));
   async function step(tag,eye,aim){
     const pose=eye?{eye,aim}:null;
     const row=await page.evaluate(v=>window.__ws96.step(v),{tag,pose});
     log('frame',row);
     assert.equal(row.trace.draw,channels.reduce((n,k)=>n+row[k].draw,0));
     assert.equal(row.trace.tri,channels.reduce((n,k)=>n+row[k].tri,0));
     console.log(side,tag,row.trace.serial,channels.map(k=>row[k].draw).join('/'),row.trace.tri,
       'tower',row.main.runs.length,row.mirror.runs.length,'batches',row.main.batches,row.mirror.batches,'gl',row.main.gl.join('/'));
     for(const [key,im] of Object.entries(row.images)){
       const k=tag+'/'+key,a=cache.get(k),aa=twin.get(k);
       let item;
       if(im.sha===a?.sha)item=a;
       else if(im.sha===aa?.sha)item=aa;
       else{
         const bytes=Buffer.from(await page.evaluate(compressed,key),'base64'),raw=inflateSync(bytes);
         assert.equal(sha(raw),im.sha);assert.equal(raw.length,im.width*im.height*4);
         item={sha:im.sha,bytes};
       }
       if(resume){
         if(side==='B')cache.set(k,item);
         else{
           assert(a&&side==='A2');
           log('pixels',{k,pair:'A2-B',...diff(inflateSync(item.bytes),inflateSync(a.bytes))});
           cache.delete(k);
         }
       }else if(side==='A')cache.set(k,item);
       else{
         assert(a);log('pixels',{k,pair:'A-'+side,...diff(inflateSync(a.bytes),inflateSync(item.bytes))});
         if(side==='B')twin.set(k,item);
         else{
           assert(aa);log('pixels',{k,pair:'A2-B',...diff(inflateSync(item.bytes),inflateSync(aa.bytes))});
           cache.delete(k);twin.delete(k);
         }
       }
     }
   }
   await set(1,10.35);
   await step('meadow');if(!short)await step('still');
   await page.mouse.move(640,435);await page.mouse.down({button:'right'});
   for(const [x,y,k] of [[1040,420,'right'],[210,455,'left'],[640,435,'back']]){await page.mouse.move(x,y);await step(k)}
   await page.mouse.up({button:'right'});
   await page.keyboard.down('Control');await page.keyboard.down('w');await step('walk');
   await page.keyboard.up('w');await page.keyboard.up('Control');
   if(!short){await set(1,21.85);await step('night')}await set(2,10.35);await step('high');
   // The following views adjust only the camera on projection updates. Actor remains on L0.
   const diag=async prefix=>{
     await step(prefix+'ridge-cut',[-96,35,-168],[-96,-24,-170]);
     await step(prefix+'ridge-down',[-96,10,-169],[-96,-24,-170]);
     if(!short)await step(prefix+'ridge-up',[-96,-18,-169],[-96,34,-168]);
     if(!brief)await step(prefix+'cabin',[-96,-24.2,-169.1],[-95.6,-24.7,-171.2]);
     if(!brief||!prefix)await step(prefix+'edge-in',[0,36,162.99],[0,0,0]);
     if(!brief||!prefix)await step(prefix+'edge-out',[0,36,163.01],[0,0,0]);
   };
   await diag('high-');if(!short)await step('high-follow');
   await set(1,10.35);
   if(!short)await step('silver-mouth',[-144,10.55,-36.4],[-144,2.4,-53]);
   if(!short)await step('fern-mouth',[-113,4.45,-51.8],[-114.92,4.86,-54]);
   await diag('');
   await step('follow');
   await page.evaluate(()=>window.__ws96.release());
   if(ticks)for(const q of [1,2]){
     await set(q,10.35);
     for(let i=0;i<ticks;i++){
       const f=await page.evaluate(()=>window.__ws96.timeSample());
       log('timing',{q,i,...f});
     }
     console.log(side,'timing Q'+q,'9 callbacks');
   }
 }finally{log('end',await finish())}
}
try{
 for(const side of (resume?['B','A2']:['A','B','A2']))await session(side);
 assert.equal(cache.size+twin.size,0);
}finally{await closeShared()}
