// Isolated, deliberately tiny scene with the same Three dependency and candidate TS.
// Never load a save or edit the game's shaders. Negative shaders exist only in this test.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {resolve,join} from 'node:path';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {createHash} from 'node:crypto';
process.umask(0o077);
const [work,out]=process.argv.slice(2).map(p=>resolve(p)),src=join(work,'coach');
const require=createRequire(join(src,'package.json')),{chromium}=require('playwright');
const hash=b=>createHash('sha256').update(b).digest('hex');
const meta=JSON.parse(read(join(work,'web-coach.json')));
const unit=join(src,'src/world/p0-warm59.ts');
assert.equal(hash(read(unit)),JSON.parse(read(join(work,'source.manifest.json')))['src/world/p0-warm59.ts']);
const script=require('esbuild').buildSync({stdin:{resolveDir:src,
 contents:'import * as T from "three";import {queueSurface59} from "./src/world/p0-warm59.ts";window.T=T;window.prime=queueSurface59;'},
 bundle:true,write:false,platform:'browser',format:'iife',target:'es2022'}).outputFiles[0].text;
const proof={kind:'Isolated real WebGL2 failure and lifecycle controls. Not performance data.',source:meta.source,
 dependency:hash(read(join(src,'node_modules/three/build/three.module.js'))),module:hash(read(unit)),rows:[]};
for(const backend of ['stock','khr']){
 const args=['--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-background-networking'];
 if(backend==='khr')args.push('--enable-angle-features=enableParallelCompileAndLink');
 const b=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_BIN,args});
 try{
  proof.browser=b.version();
  for(const mode of (backend==='stock'?['normal']:['normal','cancel','depart','disposed','lost','invalid'])){
   const page=await b.newPage({offline:true,serviceWorkers:'block'});
   const errors=[],jsErrors=[];
   page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
   page.on('pageerror',e=>jsErrors.push(e.message));
   await page.addScriptTag({content:script});
   const row=await page.evaluate(async mode=>{
     const {T,prime}=window,r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true}),g=r.getContext();
     const ext=g.getExtension('KHR_parallel_shader_compile'),khr=!!ext;
     r.setSize(64,64);r.shadowMap.enabled=true;r.info.autoReset=false;
     const s=new T.Scene(),light=new T.DirectionalLight(0xffffff,1);
     light.castShadow=true;light.shadow.mapSize.set(32,32);
     s.add(light,new T.HemisphereLight());
     const c=new T.PerspectiveCamera(53,1,.07,950),mirror=c.clone();
     c.position.set(0,2,115);c.layers.enable(1);
     const target=new T.WebGLRenderTarget(32,20);
     const m=new T.MeshStandardMaterial({transparent:true,side:T.DoubleSide,opacity:.6});
     if(mode==='invalid')m.onBeforeCompile=p=>{p.fragmentShader+='\n#error EXPECTED_NEGATIVE_FIXTURE\n'};
     const item=new T.Mesh(new T.BoxGeometry(),m);item.position.set(0,2,120);item.name='cw-store/dry-spur';s.add(item);
     const player=new T.Vector3(0,2,115);
     const raw=r.render,was=r.debug.onShaderError;
     let n=0,polls=0,logs=0,shader=0,failedLinks=0,uniforms=0,completed=0;
     const counted=(key,fn)=>{const old=g[key];g[key]=function(...a){const value=old.apply(this,a);fn(a,value);return value}};
     counted('linkProgram',()=>n++);
     counted('getProgramInfoLog',()=>logs++);
     counted('getShaderInfoLog',()=>shader++);
     counted('getProgramParameter',([p,k],v)=>{
       if(k===37297){polls++;if(v===true)completed++}
       if(k===g.LINK_STATUS&&v===false)failedLinks++;
       if(k===g.ACTIVE_UNIFORMS)uniforms++;
     });
     function draw(){
       mirror.copy(c);mirror.layers.set(0);r.shadowMap.autoUpdate=false;
       r.setRenderTarget(target);r.render(s,mirror);
       r.setRenderTarget(null);r.shadowMap.autoUpdate=true;r.render(s,c);
     }
     const next=()=>new Promise(done=>requestAnimationFrame(done));
     // Prime the unrelated shadow pass before counting the test material.
     draw();await next();n=logs=shader=failedLinks=uniforms=polls=completed=0;
     const stop=prime(r,s,c,player);const get=()=>r.domElement.__p0Warm59?.()??null;
     if(mode==='cancel'){stop();stop()}
     if(mode==='depart')player.x+=100;
     draw();
     const initial=get(),earlyLogs=logs,earlyUniforms=uniforms;
     if(mode==='disposed')m.dispose();
     if(mode==='lost'){
       const loss=g.getExtension('WEBGL_lose_context');
       const done=new Promise(resolve=>r.domElement.addEventListener('webglcontextlost',resolve,{once:true}));
       loss.loseContext();await done;
     }
     for(let i=0;i<95&&get()?.state==='active';i++){await next();draw()}
     const final=get(),beforeUse={links:n,logs,uniforms,shader,completed,polls};
     if(mode==='normal'||mode==='invalid'){
       c.rotation.y=Math.PI;draw();await next();
     }
     const result={mode,khr,initial,final,earlyLogs,earlyUniforms,beforeUse,
       actual:{links:n,logs,shader,failedLinks,uniforms},restored:r.render===raw,
       original:r.debug.checkShaderErrors&&r.debug.onShaderError===was,
       attached:s.children.includes(item)&&item.parent===s&&item.material===m&&m.side===T.DoubleSide};
     return result;
   },mode);
   await page.close();
   row.expectedShaderErrors=errors.filter(x=>x.includes('Shader Error')&&x.includes('EXPECTED_NEGATIVE_FIXTURE')).length;
   row.consoleErrors=errors.length;
   console.log(backend,JSON.stringify(row));
   assert.deepEqual(jsErrors,[]);
   assert(row.original&&row.restored&&row.attached&&row.khr===(backend==='khr'));
   assert(row.earlyLogs===0&&row.earlyUniforms===0&&row.beforeUse.logs===0&&row.beforeUse.uniforms===0);
   if(!row.khr){assert(!row.initial&&!row.final&&row.beforeUse.links===0&&row.beforeUse.polls===0)}
   else if(['normal','invalid'].includes(mode)){
     assert.equal(row.final.state,'complete');
     assert.equal(row.initial.links,4);assert.equal(row.beforeUse.completed,4);
   }else assert.equal(row.final.state,({cancel:'cancelled',depart:'outside',disposed:'disposed',lost:'context-lost'})[mode]);
   if(mode==='normal'){
     assert.equal(row.actual.links,4);assert.equal(row.actual.logs,4);assert.equal(row.actual.shader,8);
     assert.equal(row.actual.uniforms,4);assert.equal(row.actual.failedLinks,0);
   }
   if(mode==='invalid'){
     assert(row.expectedShaderErrors>0&&row.actual.failedLinks>0&&row.actual.logs>0&&row.actual.shader>0);
   }else assert.deepEqual(errors,[]);
   proof.rows.push(row);
  }
 }finally{await b.close()}
}
write(out,JSON.stringify(proof,null,2)+'\n',{flag:'wx'});
