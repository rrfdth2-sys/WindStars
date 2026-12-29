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
export const sha=p=>hash(readFileSync(p)),digest=o=>hash(JSON.stringify(o)),pins=read(join(home,'pine-pins.json'));
export const r4=resolve(process.env.WS_R4),field=resolve(process.env.WS_FIELD),file=n=>join(four,n);
export const original=name=>read(file('studio/examples/m02/'+name+'.json'));
export const checkedText=n=>{const p=n==='R4'?r4:file(n), b=readFileSync(p);assert.equal(hash(b),n==='R4'?pins.r4SHA256:pins.pinned[n]);return b.toString();};
export function verify(){
 assert.equal(pins.four,'63de75b59f15aaf1cebbc80daa60313360e010ab');
 assert.equal(pins.r4,'4cfd6b508d817cddd16d029c3b2b446082b1d26c');
 for(const f of [r4,field,four])assert.equal(realpathSync(f),f);
 assert.equal(sha(r4),pins.r4SHA256);assert.equal(sha(field),pins.terrain);
 for(const [name,h] of Object.entries(pins.pinned)){
   assert.equal(realpathSync(file(name)),file(name));assert.equal(sha(file(name)),h,name);
 }
 assert(job!==four&&!job.startsWith(four+'/')&&job!==home&&!job.startsWith(home+'/'));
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
export async function modules(fn){
 const {createServer}=await import(pathToFileURL(lib.resolve('vite')));
 const root=four,cacheDir=join(job,'vite-cache');
 if(existsSync(cacheDir))assert.equal(realpathSync(cacheDir),cacheDir);
 const server=await createServer({root,configFile:false,envFile:false,publicDir:false,cacheDir,
   appType:'custom',logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},
   optimizeDeps:{noDiscovery:true,include:[]},
   resolve:{alias:{'@dimforge/rapier3d-compat':file('node_modules/@dimforge/rapier3d-compat/rapier.es.js')}},
   plugins:[{name:'pine-observe-original-foundation',enforce:'pre',transform(code,id){
     if(id===file('src/cartography/m02-earthwork-mount.ts')){
       assert.equal(hash(code),pins.pinned['src/cartography/m02-earthwork-mount.ts']);
       return code+'\nexport {R as foundationEngine};';
     }
   }}]});
 try{return await fn(rel=>server.ssrLoadModule('/'+rel+'.ts'));}finally{await server.close();verify();}
}
export const cart=(load,n)=>load('src/cartography/'+n);
export const forge=(load,n)=>load('studio/forge/'+n);
