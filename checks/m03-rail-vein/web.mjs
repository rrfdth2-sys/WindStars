// No server, profile, stored data or external requests. This is not a full-app FPS test.
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
import {chromium} from 'playwright';
const out=process.argv[2];assert(/^private\/[a-z0-9-]+$/.test(out));mkdirSync(out,{recursive:false});
const sha=b=>createHash('sha256').update(b).digest('hex');
const field='inputs/field-habitat-v1/',web=field+'web/';
const pins={
 'inputs/return.json':'33c3546382de0fc80de75d4b37e500555c8a88d14a4898dff21b6969fe6b0868',
 'inputs/shaft.json':'4677cfc2ae3910c69fa8c5bbf40c958051edca38982b0aa26a8a67cb614abd40',
 'inputs/field-habitat-v1/web/strokes.ktx2':'bcc6fce825a5b4b7814cb22116f44521a05b8550e4bff4d68eb7f79126e30f25',
 'inputs/field-habitat-v1/districts.json':'5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4',
 'inputs/field-habitat-v1/web/basis/basis_transcoder.js':'8478b5b6d6b74e7d3082b89f6417321d8d1dc0307f2b30d4484bb11b441696a1',
 'inputs/field-habitat-v1/web/basis/basis_transcoder.wasm':'6cf17dc889352c42e9acf8897107978d127005fe3386c36a0e3845e27967630a',
 'inputs/flora.json':'6dfcb5e33583a30bc7e730e3010c4a9a2188f3e94e620caf76ce272f26685b5c',
};
for(const [p,h] of Object.entries(pins))assert.equal(sha(read(p)),h);
const env={PROD:true,DEV:false,VITE_WS_PRIVATE_M03_VAULT_VEIN:'1',...Object.fromEntries([
  'M02_UNIFIED','M02_WORLD','M02_DUAL','M02_THROUGH','U01_JOINT','U01_G','U01_REGIONAL',
  'U01_NORTH','U01_SIGHT','U01_V2_COPY','U01_G_MANUAL_LIFT','U01_G_S43','M02_JADE_RETURN',
  'M02_UPLAND','RECOVERY_SEALED_FORGE','M02_UNIFIED_YARD','M02_UNIFIED_YARD_DOCK','M02_UNIFIED_YARD_BENCH',
  'M02_UNIFIED_YARD_SEAT','M02_YARD_SHAFT_CLOSED_RECEIVER','M02_YARD_SAFE_RELOAD',
].map(k=>['VITE_WS_'+k,'1'])),VITE_WS_U01_RETURN_MOUTH_PILOT:'lap',VITE_WS_U01_RETURN_COLD:pins['inputs/return.json'],
VITE_WS_M02_SHAFT_PIN:pins['inputs/shaft.json']};
const result=await build({entryPoints:['checks/m03-rail-vein/probe.ts'],bundle:true,write:false,format:'iife',platform:'browser',target:'chrome120',
 define:{__WS_PRIVATE_CREEK__:'true',__WS_PRIVATE_FACADES__:'true','import.meta.env':JSON.stringify(env)},
 plugins:[{name:'m03-field',setup(b){b.onResolve({filter:/^\.\/(districts|surface-flora-compiled)\.json$/},a=>a.importer.endsWith('active.ts')?
   {path:resolve(a.path.includes('flora')?'inputs/flora.json':field+'districts.json')}:null)}}]});
const origin='https://appassets.androidplatform.net',responses={
 '/index.html':['text/html',read('source/index.html','utf8').replace('<link rel="stylesheet" href="/src/style.css" />','').replace('/src/main.ts','/test.js')],
 '/test.js':['application/javascript',Buffer.from(result.outputFiles[0].contents)],
 '/v01f/return-closed.json':['application/json',read('inputs/return.json')],
 '/v01f/ridge-tide-site.json':['application/json',read('inputs/shaft.json')],
 '/basis/basis_transcoder.js':['application/javascript',read(web+'basis/basis_transcoder.js')],
 '/basis/basis_transcoder.wasm':['application/wasm',read(web+'basis/basis_transcoder.wasm')],
 '/strokes.ktx2':['image/ktx2',read(web+'strokes.ktx2')],
};
const executablePath=process.env.M03_BROWSER;assert(executablePath);
const browser=await chromium.launch({headless:true,executablePath,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--disable-background-networking','--disable-sync','--mute-audio','--no-first-run','--disable-extensions']});
try{
 const ctx=await browser.newContext({viewport:{width:960,height:540},deviceScaleFactor:1,serviceWorkers:'block'});
 const errors=[],resources=[];
 await ctx.route('**/*',async rt=>{
   const u=new URL(rt.request().url()),pair=u.origin===origin&&!u.search&&responses[u.pathname];
   if(!pair){if(u.pathname!=='/favicon.ico')errors.push('unexpected request');return rt.abort()}
   resources.push(u.pathname);return rt.fulfill({contentType:pair[0],body:pair[1]});
 });
 const page=await ctx.newPage();
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack?.slice(0,450))});
 page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text().slice(0,400))}});
 await page.goto(origin+'/index.html',{waitUntil:'load',timeout:20000});
 const {data,png}=await page.evaluate(()=>globalThis.probe());
 const hashes={};
 for(const [k,b] of Object.entries(png)){
   assert(/^(face|approach)-(on|off)$/.test(k));const bytes=Buffer.from(b,'base64');
   write(out+'/'+k+'.png',bytes,{flag:'wx'});hashes[k]=sha(bytes);
 }
 assert.deepEqual(errors,[]);
 const rec={scope:'Isolated R20 gallery, original shaft fit, KTX2 pigment, atmosphere and shadows. Same-scene visibility toggle. No actor, UI, railway service, full world or FPS. Single timings include driver queues.',browser:browser.version(),pins,resources,hashes,...data};
 write(out+'/web.json',JSON.stringify(rec,null,2)+'\n',{flag:'wx'});
 for(const v of data.results)console.log(v.key,v.off.calls,v.on.calls,v.off.triangles,v.on.triangles,v.delta);
 console.log('turnback',data.repeat);
 const [front,side,away]=data.results;
 assert.equal(away.delta.changed,0);assert.equal(away.off.calls,away.on.calls);assert.equal(away.off.triangles,away.on.triangles);assert.equal(data.repeat.changed,0);
 for(const v of [front,side]){assert(v.delta.over8>300);assert.equal(v.on.calls,v.off.calls+1);assert.equal(v.off.programs,v.on.programs)}
}finally{await browser.close()}
