// Only if the paired guard never launched. The first eleven tags exactly
// reproduce initial.A, preserving camera/input/serial and all original settings.
// No transfer of framebuffer bytes; avoid storage under time pressure.
import {boot,menu,closeShared} from './shared.mjs';
import {prepare} from './tap.mjs';
import {observe} from './observe.mjs';
import {readFileSync,appendFileSync,mkdirSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';
const [original,variant,out]=process.argv.slice(2);
const b=JSON.parse(readFileSync(new URL('./on.json',import.meta.url)));
const stop=Number(process.env.WS_STOP_AT);
assert(!existsSync(join(out,'..','resume'))&&stop>Date.now()/1000);
process.umask(0o077);mkdirSync(out);
async function session(side){
 const opt=side==='B'?{launcher:b.launcher,web:b.web}:{};
 const log=(key,value)=>appendFileSync(join(out,side+'.jsonl'),JSON.stringify({key,value})+'\n');
 const {page,finish,meta}=await boot(side==='B'?variant:original,join(out,side),prepare,{},opt);
 try{
  const info=await page.evaluate(observe);log('begin',{...meta,...info});
  const step=async(tag,eye,aim)=>{
   const row=await page.evaluate(v=>window.__ws96.step(v),{tag,pose:eye?{eye,aim}:null});
   log('frame',row);
   console.log(side,tag,row.trace.draw,row.trace.tri,row.main.runs.length,row.mirror.runs.length,row.main.gl.join('/'));
  };
  const set=async(q,hour=10.35)=>log('settings',await page.evaluate(menu,{q,hour}));
  await set(1);await step('meadow');await step('still');
  await page.mouse.move(640,435);await page.mouse.down({button:'right'});
  for(const [x,y,k] of [[1040,420,'right'],[210,455,'left'],[640,435,'back']]){await page.mouse.move(x,y);await step(k)}
  await page.mouse.up({button:'right'});
  await page.keyboard.down('Control');await page.keyboard.down('w');await step('walk');
  await page.keyboard.up('w');await page.keyboard.up('Control');
  await set(1,21.85);await step('night');await set(2);await step('high');
  await step('high-ridge-cut',[-96,35,-168],[-96,-24,-170]);
  await step('high-ridge-down',[-96,10,-169],[-96,-24,-170]);
  await step('high-ridge-up',[-96,-18,-169],[-96,34,-168]);
  await set(1);
  await step('edge-in',[0,36,162.99],[0,0,0]);await step('edge-out',[0,36,163.01],[0,0,0]);
  await step('ridge-cut',[-96,35,-168],[-96,-24,-170]);await step('ridge-down',[-96,10,-169],[-96,-24,-170]);
  await step('follow');await page.evaluate(()=>window.__ws96.release());
 }finally{log('end',await finish())}
}
try{
 await session('B');
 if(stop-Date.now()/1000>83)await session('A2');
}finally{await closeShared()}
