// Development-only, loopback-only Vite host. The real editor is transformed
// in memory only after checking its exact revision. No checkout is rewritten.
import {readFileSync,mkdirSync,realpathSync} from 'node:fs';
import {resolve,join,dirname} from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {reviewKernel} from './candidate-kernel.mjs';
import {reviewPanel} from './candidate-ui.mjs';
const here=dirname(fileURLToPath(import.meta.url)),read=p=>JSON.parse(readFileSync(p));
const pins=read(join(here,'candidate-pins.json'));
const hash=b=>createHash('sha256').update(b).digest('hex');
const root=resolve(process.env.WS_STUDIO),web=resolve(process.env.WS_WEB);
export const route='/studio.html?v2=1&pending=1';
const inputSHA='35be27e4a642e17471611290604b1974309561c03fa30968bd88b1f113a66286';
export const lib=createRequire(join(root,'package.json'));
function check(dir,name,fp){
 const path=join(dir,name);
 assert.equal(realpathSync(path),path,'Use a real pinned file');
 const data=readFileSync(path);
 assert.equal(hash(data),fp,'Revision mismatch: '+name);
 return data;
}
export function study(dataDir){
 const input=JSON.parse(check(dataDir,'review-sources.json',pins.review.input));
 assert.equal(hash(JSON.stringify(input)),inputSHA);
 assert.equal(input.binding.glbSHA256,pins.review.asset);
 return input;
}
// The legacy shell exists while the original assets load. Do not register its
// save, trial or export handlers, including on startup failure.
export function adaptBoot(source){
 assert.equal(hash(source),pins.studio['studio/studio.ts']);
 const a=source.indexOf('function save() {'),b=source.indexOf('async function start() {',a);
 const c=source.indexOf('    document.body.dataset.ready = "1";',b);
 const d=source.indexOf('start().catch(',c);
 assert(a>0&&b>a&&c>b&&d>c);
 const result=source.slice(0,a)+source.slice(b,c)+[
   '    if(!document.body.hasAttribute("data-ws-pending"))throw Error("缺少隔离页面");',
   '    document.body.inert=false;',
   '    document.body.dataset.ready="1";',
   '    return;',
   '  }',
   '  throw Error("仅允许工坊待审入口");',
   '}',''
 ].join('\n')+source.slice(d);
 assert(!/localStorage|sessionStorage|window\.open|world\.json/.test(result));
 return result;
}
// The private kit is a sealed snapshot of the original E10-B registration.
// It never impersonates the live E10-B catalog or admits an arbitrary file.
export function readSnapshot(dir){
 const input=study(dir);
 const record=JSON.parse(check(dir,'registered.json',pins.grass['registered.json']));
 const ref=record.candidate;
 const b=input.binding;
 assert.equal(record.runtimeNewApproved,0);
 assert(ref.technicalOnly===true&&ref.reviewed===false&&record.localOnly===true);
 assert.equal(ref.id,b.id);
 assert.equal(ref.fingerprint,b.fingerprint);
 assert.equal(ref.texture,b.textureSHA256);
 assert.equal(ref.geometry,b.geometrySHA256);
 assert.equal(ref.model,b.normalizedSHA256);
 assert.equal(ref.triangles,b.triangles);
 return check(dir,'From-E10B.glb',b.glbSHA256);
}
export function adaptNative(source,input,snapshot=false){
 assert.equal(hash(source),pins.studio['studio/forge/editor.ts']);
 assert.equal(hash(JSON.stringify(input)),inputSHA);
 const swap=(from,to)=>{
   assert.equal(source.split(from).length,2,'Studio seam changed: '+from.slice(0,32));
   source=source.replace(from,()=>to);
 };
 const section=(from,to,text)=>{
   const a=source.indexOf(from),b=source.indexOf(to,a+from.length);
   assert(a>=0&&b>a);
   source=source.slice(0,a)+text+'\n'+source.slice(b);
 };
 const pre=[
   'import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";',
   'import {assetById} from "../../src/resources/registry";',
   'const wsSource=JSON.parse('+JSON.stringify(JSON.stringify(input))+');',
   'const wsKernel=('+reviewKernel.toString()+');',
   'const wsPanel=('+reviewPanel.toString()+');'
 ].join('\n');
 swap('export function mount(host: Host) {',
   'export function mount(host: Host) {\n  if(location.pathname+location.search!=="'+route+'") throw Error("仅限隔离待审入口");');
 section('const saveKey = ','const title = ','');
 section('  let loaded = parseProject(demo);','  let edits = history(loaded),',
   '  const loaded=parseProject(structuredClone(wsSource.cases[0].project));\n  const loadWarning="";');
 swap('    labels = true,','    labels = false,');
 swap('    el<HTMLButtonElement>("test").disabled = !!blocked;',
      '    el<HTMLButtonElement>("test").disabled = true;');
 section('  function save() {','  function addArea() {',
   '  function save(){return ws.save();}\n  function trial(){say("待审工程禁止试走",true);}');
 section('  canvas.addEventListener("pointerup",','  action("undo",',
   '  window.onkeydown=(e)=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="s"){e.preventDefault();save();}};');
 section('  action("undo",','  action("test", trial);',[
   '  action("save",save);',
   '  action("export",()=>ws.download());',
   '  action("import",()=>field("file").click());',
   '  field("file").onchange=()=>{const file=field("file").files?.[0];field("file").value="";if(file)ws.open(file);};'
 ].join('\n'));
 section('  action("before",','  level("L0");\n  switchTab("design");',
   '  action("before",()=>ws.toggle());');
 swap('  say(\n    loadWarning ||',[
   '  const ws=wsPanel({T,GLTFLoader,host,source:wsSource,snapshot:'+String(!!snapshot)+',',
   '    kernel:wsKernel(wsSource,{compile,assetById,requireApproved,makePrefab,placePrefab}),',
   '    replace,current:()=>[edits.value,built],saveFile,fmt,say});',
   '  say(\n    loadWarning ||'
 ].join('\n'));
 // Fail closed on a changed entry point, position mutation or generic export.
 section('  function commit(','  function replace(p: Project)',
   '  function commit(...ignored:unknown[]){throw Error("待审模式禁止修改原工程");}');
 swap('  function switchTab(next: Mode) {',
   '  function switchTab(next: Mode) {\n    if(next!=="design")throw Error("待审模式锁定原林径");');
 swap('    if (mode === "design") projectOptions();','    if (mode === "design") panel.replaceChildren();');
 assert(!/windstars\.studio\.project\.2|window\.open|sessionStorage|windstars\.studio\.json/.test(source));
 return pre+'\n'+source;
}
export function checkHostSources(){
 for(const [name,fp] of Object.entries(pins.studio))check(root,name,fp);
 for(const [name,fp] of Object.entries(pins.web))check(web,name,fp);
 return {studio:Object.keys(pins.studio).length,web:Object.keys(pins.web).length};
}
export async function serve(job,options={}){
 if(process.platform==='linux')assert.equal(process.env.WS_RENDER_SERIAL_HELD,'1','Use candidate-session.py while holding the common lock');
 const entry=join(root,'studio/forge/editor.ts');
 const kit=options.kit&&resolve(options.kit);
 const input=study(kit??job);
 let verified;
 if(kit){
   verified=()=>readSnapshot(kit);
 }else{
   const {verify}=await import('./candidate-source.mjs');
   verified=()=>verify().bytes;
 }
 assert.equal(hash(verified()),pins.review.asset);
 checkHostSources();
 const cache=join(job,'review-cache');
 for(const src of [root,web,kit].filter(Boolean))assert(job!==src&&!job.startsWith(src+'/'));
 mkdirSync(cache,{recursive:true,mode:0o700});
 assert.equal(realpathSync(cache),cache);
 const signal={modelRequests:0,transformed:0};
 let origin='';
 const plugin={name:'windstars-pending-studio',apply:'serve',enforce:'pre',
   transformIndexHtml:{order:'pre',handler(html){
     assert.equal((html.match(/<body>/g)||[]).length,1);
     return html.replace('<body>','<body data-ws-pending inert>');
   }},
   transform(code,id){
      const target=resolve(id.split('?')[0]);
      if(target===join(root,'studio/studio.ts'))return {code:adaptBoot(code),map:null};
      if(target!==entry)return;
      signal.transformed++;
      return {code:adaptNative(code,input,!!kit),map:null};
   },
   configureServer(server){
      server.middlewares.use((req,res,next)=>{
        const deny=(n=403)=>{res.writeHead(n,{'Cache-Control':'no-store'});res.end();};
        if(!origin||req.headers.host!==new URL(origin).host||
          (req.headers.origin&&req.headers.origin!==origin)||!['GET','HEAD'].includes(req.method))return deny();
        let url;
        try{url=new URL(req.url,origin);}catch{return deny(400);}
        if(url.origin!==origin)return deny();
        const path=url.pathname;
        if(path==='/'||path==='/index.html'||(path.endsWith('.html')&&req.url!==route))return deny();
        res.setHeader('Referrer-Policy','no-referrer');
        res.setHeader('X-Frame-Options','DENY');
        res.setHeader('Cross-Origin-Resource-Policy','same-origin');
        if(req.url===route)res.setHeader('Cache-Control','no-store');
        if(path.startsWith('/__pending/')){
           if(req.url!=='/__pending/'+pins.review.asset+'.glb')return deny(404);
           try{
             const bytes=verified();
             assert.equal(hash(bytes),pins.review.asset);
             signal.modelRequests++;
             res.writeHead(200,{'Content-Type':'model/gltf-binary','Cache-Control':'no-store','Content-Length':bytes.length});
             return res.end(req.method==='GET'?bytes:undefined);
           }catch{return deny(409);}
        }
        const key=path.slice(1);
        if(Object.hasOwn(pins.web,key)){
           try{
             const bytes=check(web,key,pins.web[key]);
             const mime=key.endsWith('.js')?'text/javascript':key.endsWith('.wasm')?'application/wasm':
                  key.endsWith('.glb')?'model/gltf-binary':'image/ktx2';
             res.writeHead(200,{'Content-Type':mime,'Cache-Control':'private, no-store','Content-Length':bytes.length});
             return res.end(req.method==='GET'?bytes:undefined);
           }catch{return deny(409);}
        }
        if(![route.split('?')[0],'/@vite/client','/@vite/env'].includes(path)&&
           !['/src/','/studio/','/node_modules/','/@id/','/@fs/'].some(prefix=>path.startsWith(prefix)))return deny(404);
        next();
      });
   }};
 const {createServer}=await import(pathToFileURL(lib.resolve('vite')));
 const server=await createServer({root,configFile:false,envFile:false,publicDir:false,cacheDir:cache,
   appType:'mpa',logLevel:'error',plugins:[plugin],
   server:{host:'127.0.0.1',port:5196,open:false,hmr:false,cors:false,watch:null,preTransformRequests:false,
    fs:{strict:true,allow:[root,cache]}},optimizeDeps:{noDiscovery:true,include:[]},
   define:{__WS_PRIVATE_CREEK__:'false',__WS_PRIVATE_FACADES__:'false'}});
 try{
    await server.listen();
    origin='http://127.0.0.1:'+server.httpServer.address().port;
    return {server,origin,url:origin+route,input,signal};
 }catch(err){await server.close();throw err;}
}
if(resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const {url}=await serve(resolve(process.env.WS_JOB),{kit:process.env.WS_REVIEW_KIT});
 console.log('仅本机待审预览。请使用独立浏览器配置打开，退出时按 Ctrl+C。');
 console.log(url);
}
