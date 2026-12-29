// Pin the original Four checkout, explicitly selected R4 art source and terrain.
// Node SSR compiles native Forge modules offline. No browser, listener or WebGL.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,existsSync,mkdirSync,realpathSync} from 'node:fs';
import {dirname,join,resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {runInNewContext} from 'node:vm';
export const home=dirname(fileURLToPath(import.meta.url)),four=resolve(process.env.WS_FOUR),job=resolve(process.env.WS_JOB);
export const read=p=>JSON.parse(readFileSync(p,'utf8')),hash=b=>createHash('sha256').update(b).digest('hex');
export const sha=p=>hash(readFileSync(p)),digest=o=>hash(JSON.stringify(o)),pins=read(join(home,'east-pins.json'));
export const r4=resolve(process.env.WS_R4),field=resolve(process.env.WS_FIELD),file=n=>join(four,n);
export const original=name=>read(file('studio/examples/m02/'+name+'.json'));
export const checkedText=n=>{const p=n==='R4'?r4:file(n), b=readFileSync(p);assert.equal(hash(b),n==='R4'?pins.r4SHA256:pins.pinned[n]);return b.toString();};
export const m3=resolve(process.env.WS_M03),k=resolve(process.env.WS_K),web=resolve(process.env.WS_WEB);
export const trail=resolve(process.env.WS_TRAIL);
function verifyFile(f,h){
 assert.equal(realpathSync(f),f);assert.equal(sha(f),h,f.split('/').at(-1));
}
export function verify(){
 assert.equal(pins.four,'63de75b59f15aaf1cebbc80daa60313360e010ab');
 assert.equal(pins.m03,'048d112db56ea74cab9ba11acc849b240f8c7c91');
 for(const src of [four,web,k,home,dirname(field)])assert(job!==src&&!job.startsWith(src+'/'));
 for(const [base,list] of [[four,pins.pinned],[web,pins.web],[m3,pins.walk],[k,pins.transfer]]){
   for(const [n,h] of Object.entries(list))verifyFile(join(base,n),h);
 }
 verifyFile(r4,pins.r4SHA256);verifyFile(field,pins.terrain);verifyFile(trail,pins.trail);
 assert.equal(realpathSync(dirname(job)),dirname(job));
 if(!existsSync(job))mkdirSync(job,{mode:0o700});
 assert.equal(realpathSync(job),job);
}
verify();
export const lib=createRequire(file('package.json'));
export const T=await import(pathToFileURL(file('node_modules/three/build/three.module.js')));
export const V=T.Vector3;
const ts=lib('typescript');
export function segment(s,start,stop){
 const a=s.indexOf(start),b=s.indexOf(stop,a+start.length);
 assert(a>=0&&b>a,start);return s.slice(a,b);
}
// Only pinned visual fragments of the author's two sources are evaluated.
// No untrusted recipe becomes code. The sandbox has no filesystem or network.
export function visualFragment(text,api){
 const out=ts.transpileModule(text,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.None},reportDiagnostics:true});
 assert.deepEqual(out.diagnostics,[]);
 return runInNewContext(out.outputText,{T,V,...api},{timeout:3500,contextCodeGeneration:{strings:false,wasm:false}});
}
export function save(n,o){
 assert(/^[a-zA-Z0-9_.-]+$/.test(n)&&n!=='.'&&n!=='..');
 const b=Buffer.isBuffer(o)?o:Buffer.from(JSON.stringify(o,null,2)+'\n');
 const f=join(job,n);
 if(existsSync(f)){assert.equal(realpathSync(f),f);assert.equal(sha(f),hash(b),'Use a fresh job when inputs change: '+n);}
 else writeFileSync(f,b,{flag:'wx',mode:0o600});
 return hash(b);
}
export const canvas=lib('@napi-rs/canvas');
export async function modules(fn){
 process.env.NODE_ENV='production';
 // Same in-memory harness as the pinned native transfer test. No UI session,
 // browser, storage, network fetch, save, motion or controller is started.
 const test=checkedText('tests/m02-yard-mine-presentation-native.local.mjs');
 assert(test.includes('class Node{')&&test.includes('globalThis.location=new URL('));
 class CanvasNode{
   dataset={};style={};children=new Map();classList={toggle(){},add(){},remove(){}};
   removeAttribute(){}setAttribute(){}addEventListener(){}append(){}prepend(){}before(){}after(){}replaceChildren(){}
   querySelector(key){if(!this.children.has(key))this.children.set(key,new CanvasNode());return this.children.get(key);}
   getContext(){this.surface??=canvas.createCanvas(512,512);return this.surface.getContext('2d');}
 }
 globalThis.document=Object.assign(new CanvasNode(),{createElement(){return new CanvasNode()},getElementById(k){return this.querySelector(k)},body:new CanvasNode()});
 globalThis.Path2D=canvas.Path2D;
 globalThis.window=new EventTarget();globalThis.self=globalThis;
 globalThis.location=new URL('https://appassets.androidplatform.net/index.html');
 globalThis.createImageBitmap=async blob=>canvas.loadImage(Buffer.from(await blob.arrayBuffer()));
 globalThis.fetch=async u=>{
   u=String(u);
   if(u.startsWith('blob:nodedata:')){
     const b=lib('node:buffer').resolveObjectURL(u);assert(b);return new Response(b);
   }
   assert(['./v01f/return-closed.json','./v01f/ridge-tide-site.json'].includes(u),u);
   return new Response(readFileSync(join(web,u)));
 };
 const flags=Object.fromEntries(('M02_UNIFIED M02_WORLD M02_DUAL M02_THROUGH U01_JOINT U01_G U01_REGIONAL U01_NORTH U01_SIGHT U01_V2_COPY U01_G_MANUAL_LIFT U01_G_S43 M02_JADE_RETURN M02_UPLAND PRIVATE_M02_R8_COACH').split(' ').map(n=>[n,'1']));
 flags.U01_RETURN_MOUTH_PILOT='lap';flags.U01_RETURN_COLD=pins.web['v01f/return-closed.json'];flags.M02_SHAFT_PIN=pins.web['v01f/ridge-tide-site.json'];
 const {createServer}=await import(pathToFileURL(lib.resolve('vite')));
 const es=file('node_modules/@dimforge/rapier3d-compat/rapier.es.js'),cacheDir=join(job,'vite-cache');
 if(existsSync(cacheDir))assert.equal(realpathSync(cacheDir),cacheDir);
 const server=await createServer({root:four,configFile:false,envFile:false,publicDir:false,cacheDir,mode:'production',
   appType:'custom',logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},
   optimizeDeps:{noDiscovery:true,include:[]},resolve:{alias:{'@dimforge/rapier3d-compat':es}},
   plugins:[{name:'read-existing-four-field',enforce:'pre',resolveId(id,src){
     return id==='./districts.json'&&src===file('src/cartography/active.ts')?field:null;
   }}],
   define:{__WS_PRIVATE_CREEK__:'true',__WS_PRIVATE_FACADES__:'true',
     ...Object.fromEntries(Object.entries(flags).map(([k,v])=>['import.meta.env.VITE_WS_'+k,JSON.stringify(v)]))}});
 try{
    const load=rel=>server.ssrLoadModule('/'+rel+'.ts');
    return await fn(load,(await server.ssrLoadModule(es)).default);
 }finally{await server.close();verify();}
}
export const cart=(load,n)=>load('src/cartography/'+n);
export const forge=(load,n)=>load('studio/forge/'+n);
