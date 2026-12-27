import {boot,menu,closeShared,sha} from '../98-tower-20261227/shared.mjs';
import {prepare} from './tap.mjs';
import {observe} from './observe.mjs';
import {readFileSync,appendFileSync,mkdirSync,existsSync} from 'node:fs';
import {join,dirname} from 'node:path';
import assert from 'node:assert/strict';
const [original,variant,out,plan='same,control,repeat']=process.argv.slice(2);
const pin=JSON.parse(readFileSync(new URL('./identity.json',import.meta.url)));
assert.equal(sha(readFileSync(new URL('../98-tower-20261227/shared.mjs',import.meta.url))),'1d02e561b37adf60ebb9acf8ab2ed9390259a095deb19d0019921c020e0312f4');
assert.deepEqual(pin,JSON.parse(readFileSync(new URL('../98-tower-20261227/on.json',import.meta.url))));
const left=()=>+process.env.WS_STOP_AT-Date.now()/1000;
assert(left()>0);process.umask(0o077);mkdirSync(out);
const memory=new Map(),receipt=join(dirname(out),'entries.jsonl');
const count=()=>existsSync(receipt)?readFileSync(receipt,'utf8').trim().split('\n').length:0;
const log=(side,key,value)=>appendFileSync(join(out,side+'.jsonl'),JSON.stringify({key,value})+'\n');
function comparePixels(a,b,width){
 assert(a.length===b.length);
 let n=0,components=0,peak=0,sum=0,over1=0,alpha=0;
 let xmin=width,xmax=-1,ymin=Infinity,ymax=-1;
 for(let i=0;i<a.length;i+=4){
   let max=0;
   for(let k=0;k<4;k++){
     const d=Math.abs(a[i+k]-b[i+k]);if(!d)continue;
     if(k===3)alpha++;components++;sum+=d;max=Math.max(max,d)
   }
   if(!max)continue;
   n++;peak=Math.max(max,peak);if(max>1)over1++;
   const x=(i/4)%width,y=(i/4)/width|0;
   xmin=Math.min(x,xmin);xmax=Math.max(x,xmax);ymin=Math.min(y,ymin);ymax=Math.max(y,ymax);
 }
 return {pixels:n,components,peak,sum,over1,alpha,bbox:n?[xmin,ymin,xmax,ymax]:null};
}
function independent(a,b){
 const different=(u,v)=>JSON.stringify(u)!==JSON.stringify(v);
 const result={setup:['actor','camera','time','settings','input','pose','steps','visited'].filter(k=>different(a.out[k],b.out[k])),targets:{}};
 for(const [kind,x] of Object.entries(a.transient)){
   const y=b.transient[kind];if(!y)continue;
   const xa=a.out.targets[kind].samples[0],ya=b.out.targets[kind].samples[0];
   const n=Math.max(x.order.length,y.order.length),counts=[0,0,0,0,0,0,0],examples=[];
   let order=0,look=0;
   for(let i=0;i<n;i++){
     const u=x.order[i],v=y.order[i],diff=x.look[i]!==y.look[i];if(diff)look++;
     if(different(u,v)){
       order++;
       for(let j=0;j<counts.length;j++)if(u?.[j]!==v?.[j])counts[j]++;
       if(examples.length<5)examples.push([i,u,v,diff]);
     }
   }
   const target=result.targets[kind]={n,counts,examples,order,look,different:['draw','tri','rows','camera','state','fixture','sequence','content','full','visual','image'].filter(k=>different(xa[k],ya[k]))};
   if(x.images){
     target.photos={};
     for(const [key,im] of Object.entries(x.images)){
       const other=y.images[key];if(!other)continue;
       target.photos[key]=comparePixels(im,other,xa.image.width);
     }
   }
 }
 return result;
}
async function session(side){
 const paired=side==='same'||side==='reverse';
 assert(paired||['control','repeat'].includes(side));
 assert(count()<3,'three entry cap');
 appendFileSync(receipt,JSON.stringify({side,at:new Date().toISOString()})+'\n');
 const opt={limit:Math.min(720000,Math.floor(left()*1000))};
 if(paired)Object.assign(opt,{launcher:pin.launcher,web:pin.web});
 const {page,finish,meta}=await boot(paired?variant:original,join(out,side),prepare,{candidate:paired},opt);
 let finished=false;
 try{
   const info=await page.evaluate(observe);
   log(side,'begin',{...meta,...info});console.log(side,'start',info.nodes,info.chain);
   const paths=paired?(side==='same'?['A','B','A']:['B','A','B']):['A'];
   const step=async(tag,eye,aim)=>{
     const item=await page.evaluate(v=>window.__ws99.step(v),{tag,pose:eye?{eye,aim}:null,paths});
     const {out:d,transient}=item;
     log(side,'frame',d);
     for(const z of Object.values(transient))if(z.images)for(const k in z.images){
       z.images[k]=Buffer.from(z.images[k],'base64');assert.equal(sha(z.images[k]),d.checkpoints[k].sha)
     }
     const k=memory.get(tag)??{};
     for(const [prev,a] of Object.entries(k))log(side,'independent',{tag,prev,...independent(a,item)});
     if(['meadow','right','back'].includes(tag)){k[side]=item;memory.set(tag,k)}
     console.log(side,tag,d.trace.serial,d.time,d.steps,...Object.entries(d.targets).map(([key,l])=>
       key+' '+l.samples.map(x=>x.draw).join('/')+' p'+l.pairs.map(x=>x.pixels.pixels).join('/')+' s'+l.pairs.map(x=>x.examples.length).join('/')));
   };
   const set=async(q)=>log(side,'settings',await page.evaluate(menu,{q,hour:10.35}));
   await set(1);await step('meadow');
   await page.mouse.move(640,435);await page.mouse.down({button:'right'});
   await page.mouse.move(1040,420);await step('right');
   await page.mouse.move(640,435);await step('back');
   await page.mouse.up({button:'right'});
   if(paired){
     await set(2);await step('high-ridge-cut',[-96,35,-168],[-96,-24,-170]);
     await step('high-ridge-down',[-96,10,-169],[-96,-24,-170]);
     await set(1);await step('edge-in',[0,36,162.99],[0,0,0]);await step('edge-out',[0,36,163.01],[0,0,0]);
   }
   await page.evaluate(()=>window.__ws99.release());
   if(paired&&left()>215){
     // One warm return followed by balanced adjacent paths, without observers.
     // No readback or manual completion fences. This cannot measure hardware FPS.
     for(const path of 'AABBABAAB'){
       const row=await page.evaluate(p=>window.__ws99.timing(p),path);log(side,'timing',row);
       console.log(side,'timing',path,row.serial,row.draw,row.tri,row.render)
     }
   }
   finished=true;
 }finally{
   const end=await finish();log(side,'end',{...end,finished});console.log(side,'closed',finished);
 }
}
try{
 for(const [i,k] of plan.split(',').entries()){
   if((i&&left()<103)||count()>=3)break;
   await session(k);
 }
}finally{await closeShared()}
