// Browser scheduling only. Synthetic occupied cells and original planFrame.
// Throw on the first actual Worker boot. The next boot gets the exact Vite
// output. Delay reception by making two more calls in the same task.
import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {join,resolve} from 'node:path';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
const [a,b,root,browser]=process.argv.slice(2).map(x=>resolve(x));
assert.equal(process.argv.length,6,'node browser-fault.mjs WORK65 WORK71 LAUNCH71 CHROMIUM');
const H=x=>createHash('sha256').update(x).digest('hex');
const build=JSON.parse(read(new URL('./build-on.json',import.meta.url)));
const src='studio/forge/p0-playable-guarded.ts',worker=build.workers[0];
const script=read(join(b,'web-coach',worker.name));
assert.equal(H(script),worker.sha256);
for(const c of build.changes)assert.equal(H(read(join(b,'coach',c.path))),c.result);
assert.equal(H(read(join(a,'coach',src))),build.changes.find(c=>c.path===src).base);
const req=createRequire(join(root,'play.mjs')),es=createRequire(join(b,'coach/package.json'))('esbuild');
const bundle=(work,flag)=>es.buildSync({entryPoints:[join(work,'coach',src)],bundle:true,format:'esm',write:false,
  platform:'browser',define:{'import.meta.env.VITE_WS_PRIVATE_P0_GRID71':JSON.stringify(flag?'1':'0')}}).outputFiles[0].contents;
const base='https://grid71.test/',files=new Map([['a.js',Buffer.from(bundle(a,false))],['b.js',Buffer.from(bundle(b,true))]]);
const {chromium}=req('./runtime/index.js');
const engine=await chromium.launch({headless:true,executablePath:browser,args:['--disable-background-networking']});
try{
 const ctx=await engine.newContext({offline:true,serviceWorkers:'block'});
 let boots=0;
 await ctx.route('**/*',route=>{
  const url=route.request().url();if(!url.startsWith(base))return route.abort();
  const k=url.slice(base.length);
  if(k==='')return route.fulfill({contentType:'text/html',body:'<!doctype html><title>Fixture</title>'});
  const body=k==='grid71.worker.ts'?(++boots===1?'throw new Error("intentional boot fault");':script):files.get(k);
  if(!body)return route.abort();
  return route.fulfill({contentType:'text/javascript',headers:{'cache-control':'no-store'},body});
 });
 const page=await ctx.newPage();await page.goto(base);
 const result=await page.evaluate(async()=>{
  const {createGuardedForgePlanner:A}=await import('./a.js'),{createGuardedForgePlanner:B}=await import('./b.js');
  const box=x=>({min:[x,1,1],max:[x+1,2,2]});
  const cells=new Map(),byHandle=new Map(),owned=[1,2,3,4,5];
  for(const i of owned){cells.set([i-3,0,0].join(','),[i]);byHandle.set(i,{...box(6*(i-3)+1),handle:i})}
  const reg={cellM:6,cells,byHandle,pins:[1,5],pinHalos:[box(-11),box(13)]},c={};
  const opts={geometryEpoch:1,enabled:true,domain:{min:[-120,-120,-120],max:[120,120,120]},playerPath58:()=>true};
  const a=A({},reg,owned,opts),b=B({},reg,owned,{...opts,gridCanvas:c}),read=()=>c.__p0Worker71();
  const check=(v,k)=>{if(!v)throw Error(k)};
  let matched=0;
  const compare=(x,q=b)=>{
   const expected=[{id:'player',role:'player'},{id:'prop',role:'dynamic'}];
   const actors=expected.map((v,i)=>{const p=[i?x:-25,1,1];return {...v,at:p,next:p,radiusM:2}});
   const f={expected,actors,complete:true,geometryEpoch:1};
   const v=a.planFrame(f),w=q.planFrame(f);
   check(JSON.stringify(v)===JSON.stringify(w)&&!w.fallback&&!w.then,'synchronous equivalence');matched++;
  };
  // Only the test observer yields to the browser, outside all planner calls.
  const observe=async cond=>{
   const limit=performance.now()+4000;
   while(!cond()){check(performance.now()<limit,'browser event timeout');await new Promise(r=>setTimeout(r,5))}
  };
  compare(1);compare(1);check(read().misses===2&&read().late===1,'first burst');
  await observe(()=>read().errors===1);
  const failedRows=read().discarded;check(failedRows===1,"failed request");
  compare(1);compare(7);compare(1);
  await observe(()=>read().received===1);
  check(read().discarded===failedRows+1&&read().hits===0,'stale A-B-A reply');
  compare(1);
  await observe(()=>read().ready===1);
  compare(1);check(read().hits===1&&read().starts===2,'fresh cover');
  b.grid71.stop();
  const old=globalThis.Worker;let missing;
  try{
   globalThis.Worker=undefined;
   const other={},m=B({},reg,owned,{...opts,gridCanvas:other});compare(-5,m);
   missing=other.__p0Worker71().unavailable===1;m.grid71.stop();
  }finally{globalThis.Worker=old}
  const {starts,errors,hits,misses,late,discarded,received,pending,disabled}=read();
  return {matched,starts,errors,hits,misses,late,discarded,failedRows,staleRows:discarded-failedRows,received,pending,disabled,missing,offline:!navigator.onLine};
 });
 assert(boots===2&&result.offline&&result.missing&&!result.pending&&result.disabled&&result.errors===1);
 console.log(JSON.stringify({scope:'Real Chromium Worker scheduling, first boot failure deliberately injected, synthetic cells and real planners. No gameplay timing.',worker:worker.sha256,engine:engine.version(),boots,...result},null,1));
}finally{await engine.close()}
