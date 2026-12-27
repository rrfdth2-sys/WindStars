// Instrumented 69 and same-build 69 control. Only hashes and numerical evidence go to disk.
import assert from 'node:assert/strict';
import {appendFileSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {inflateSync} from 'node:zlib';
import {boot,menu,sha,closeShared} from './shared.mjs';
import {prepare} from './tap.mjs';
import {terrainProbe} from './depth.mjs';
import {observe} from './observe.mjs';
const [runner,out,mode='paired']=process.argv.slice(2);
assert(['paired','probe','control'].includes(mode));
process.umask(0o077);mkdirSync(out);
const cache=new Map(),frames=new Map();
function diff(a,b){
 assert.equal(a.length,b.length);let count=0,channels=0,max=0,total=0;
 if(!a.equals(b))for(let i=0;i<b.length;i+=4){
   let hit=0;
   for(let j=0;j<4;j++){const x=Math.abs(a[i+j]-b[i+j]);if(x){channels++;total+=x;max=Math.max(max,x);hit=1}}
   count+=hit;
 }
 return {n:b.length/4,count,channels,max,total};
}
async function session(side){
 const detailed=side==='instrumented',log=(key,value)=>appendFileSync(join(out,side+'.jsonl'),JSON.stringify({key,value})+'\n');
 const {page,finish,meta}=await boot(runner,join(out,side),prepare,{},{limit:345000});
 try{
   if(detailed)await page.evaluate(terrainProbe);
   const info=await page.evaluate(observe);
   log('begin',{...meta,...info});
   console.log(side,'scene',info.nodes,'monitored',info.monitored,'groups',info.groups.length,'west',info.west);
   assert(info.offline&&info.empty&&info.nodes===14663);
   const set=async(q,hour)=>log('settings',await page.evaluate(menu,{q,hour}));
   async function step(tag,eye,aim){
     const pose=eye?{eye,aim}:null;
     const row=await page.evaluate(v=>window.__ws96.step(v),{tag,pose});
     const keys=['main','mirror','shadow','post'];
     log('frame',row);
     assert.equal(row.trace.draw,keys.reduce((n,k)=>n+row[k].draw,0));
     assert.equal(row.trace.tri,keys.reduce((n,k)=>n+row[k].tri,0));
     const covered=keys.slice(0,2).map(k=>row[k].boxes.filter(b=>b[2]===0).length);
     console.log(side,tag,row.trace.serial,keys.map(k=>row[k].draw).join('/'),row.trace.tri,'covered',covered.join('/'),'queries',row.queryCount,'now',row.syncReady,'missing',row.missing??0);
     if(detailed){
       for(const key of ['main','mirror']){
         const p=row[key];if(!p.camera)continue;
         if(p.terrainCalls){
           assert.equal(p.terrain.length,p.terrainCalls);assert.equal(p.terrain.reduce((n,a)=>n+a[1],0),p.terrainTriangles);
           assert.deepEqual(p.controls,[1,0]);
         }
       }
       assert.equal(row.missing,0);
     }
     if(mode==='paired'){
       if(detailed)frames.set(tag,row);
       else{
         const a=frames.get(tag);
         const same=(x,y)=>JSON.stringify(x)===JSON.stringify(y);
         log('match',{tag,cameras:keys.slice(0,3).map(k=>same(a[k].camera,row[k].camera)),input:same(a.input,row.input),
           actor:same(a.actor,row.actor),settings:same(a.settings,row.settings),serial:a.trace.serial===row.trace.serial,
           monitored:keys.slice(0,3).map(k=>same(a[k].rows.map(v=>v.slice(0,6)),row[k].rows.map(v=>v.slice(0,6))))});
       }
       for(const [key,im] of Object.entries(row.images)){
         const k=tag+'/'+key;
         if(!detailed&&frames.get(tag).images[key].sha===im.sha){
           log('pixels',{k,method:'sha256-equal',n:im.width*im.height/1,count:0,max:0,total:0,channels:0});
           cache.delete(k);continue;
         }
         const data=Buffer.from(await page.evaluate(compressed,key),'base64'),bytes=inflateSync(data);
         assert.equal(sha(bytes),im.sha);assert.equal(bytes.length,im.width*im.height*4);
         if(detailed)cache.set(k,data);
         else{
           const ref=inflateSync(cache.get(k));cache.delete(k);
           log('pixels',{k,method:'byte-diff',...diff(ref,bytes)});
         }
       }
     }
   }
   await set(1,10.35);
   await step('meadow');await step('still');
   await page.mouse.move(640,435);await page.mouse.down({button:'right'});
   for(const [x,y,k] of [[1040,420,'right'],[210,455,'left'],[640,435,'back']]){await page.mouse.move(x,y);await step(k)}
   await page.mouse.up({button:'right'});
   await page.keyboard.down('Control');await page.keyboard.down('w');await step('walk');
   await page.keyboard.up('w');await page.keyboard.up('Control');
   await set(1,21.85);await step('night');await set(2,10.35);await step('high');await set(1,10.35);
   // Diagnostic camera only. Keep the actor, world and physics in the original game.
   await step('silver-mouth',[-144,10.55,-36.4],[-144,2.4,-53]);
   await step('fern-mouth',[-113,4.45,-51.8],[-114.92,4.86,-54]);
   await step('fern-hall',[-113,-7.9,-90],[-119,-7.82,-85]);
   await step('ore-shaft',[-86,11.4,-82.9],[-86,-8.1,-84.1]);
   await step('ridge-cut',[-96,35,-168],[-96,-24,-170]);
   await step('ridge-down',[-96,10,-169],[-96,-24,-170]);
   await step('tide-track',[-100,-24.45,-196.12],[-89,-25.82,-196.25]);
   await step('tide-return',[-91,-24.45,-196.12],[-101,-25.82,-196.25]);
   await step('night-pool',[-144,-25.8,-149],[-144,-28.3,-170]);
   await step('lake-above',[8,.25,24],[2,-1,0]);
   await step('lake-below',[8,-.25,24],[2,1,0]);
   await step('edge-in',[0,36,162.99],[0,0,0]);
   await step('edge-out',[0,36,163.01],[0,0,0]);
   await step('follow');
   await page.evaluate(()=>window.__ws96.release());
 }finally{log('end',await finish())}
}
try{
 if(mode!=='control')await session('instrumented');
 if(mode!=='probe')await session('control');
 if(mode==='paired')assert.equal(cache.size,0);
}finally{await closeShared()}
export async function compressed(key){
 const a=window.__ws96.rawPixels[key];
 const stream=new Blob([a]).stream().pipeThrough(new CompressionStream('deflate'));
 const data=await new Response(stream).blob();
 return await new Promise((resolve,reject)=>{
   const f=new FileReader();f.onload=()=>resolve(f.result.split(',')[1]);f.onerror=reject;f.readAsDataURL(data);
 });
}
