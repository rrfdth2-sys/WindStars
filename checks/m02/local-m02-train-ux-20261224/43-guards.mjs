// Run from the same isolated directory as 43-cloud.py. CPU-only, no browser or WebGL.
import fs from "node:fs";
import path from "node:path";
import {createRequire} from "node:module";
import {createHash} from "node:crypto";
import {spawnSync} from "node:child_process";
import assert from "node:assert/strict";
const root=path.resolve(process.argv[2]),refs=path.resolve(process.argv[3]),dir=path.join(root,"fixture/srcset");
const read=p=>fs.readFileSync(p),json=p=>JSON.parse(read(p)),hash=b=>createHash("sha256").update(b).digest("hex");
const require=createRequire(path.join(dir,"package.json")),T=require("three"),es=require("esbuild"),roll=require("rollup");
assert.equal(T.REVISION,"180");
const s=json(path.join(root,"source.json"));
const original=json(path.join(refs,"42-native.json"));
const previous=path.join(refs,"39-wake.json"),prior=path.join(dir,"checks/p0/19-wake/wake.json"),nativePath=path.join(dir,"checks/p0/21-native.json");
assert.equal(hash(read(previous)),original.ordered.prior);
if(!fs.existsSync(prior)){
 fs.mkdirSync(path.dirname(prior),{recursive:true});
 fs.copyFileSync(previous,prior,fs.constants.COPYFILE_EXCL);
}
assert.deepEqual(read(prior),read(previous));
if(!fs.existsSync(nativePath)){
 const run=spawnSync(process.execPath,["--v8-pool-size=1","tests/p0-ray-native.mjs"],{cwd:dir,env:{...process.env,GOMAXPROCS:"1",UV_THREADPOOL_SIZE:"1"},stdio:"inherit"});
 assert.equal(run.status,0);
}
const native=json(nativePath);
for(const k of ["version","status","index","deck","off","on"])assert.deepEqual(native[k],original[k]);
assert(native.on.length===10&&native.ordered.exactMatch&&native.ordered.last===64&&native.ordered.checks===25);
assert.deepEqual(native.ordered.steps,[[20,19],[20,19]]);
assert.equal(native.ordered.sha256,hash(JSON.stringify(json(prior))));
const src=(folder,k)=>read(path.join(folder,k)).toString();
const modules={},code={},drivers=[];
const define={"import.meta.env.VITE_WS_PRIVATE_P0_LOCAL_RAYS":"undefined","import.meta.env.VITE_WS_PRIVATE_M03_FRAME_MATRICES":"undefined"};
for(const [name,record] of Object.entries(s.changed)){
 const files=[src(path.join(root,"baseline"),name),src(dir,name)];
 assert.equal(hash(files[0]),record.before);assert.equal(hash(files[1]),record.after);
 code[name]=files[1];
 const sums=[];
 for(const file of files){
   const input=es.transformSync(file,{loader:"ts",format:"esm",define,minifySyntax:true,minifyWhitespace:true}).code;
   const b=await roll.rollup({input:name,external:k=>k!==name,plugins:[{name:"one-pinned-module",resolveId:k=>k===name?k:null,load:()=>input}],
    onwarn:w=>{if(w.code!=="UNUSED_EXTERNAL_IMPORT")throw Error(w.message)}});
   const js=(await b.generate({format:"es"})).output[0].code;
   await b.close();
   const out=es.transformSync(js,{loader:"js",format:"esm",minify:true}).code;
   sums.push({syntax:hash(input),output:hash(out),bytes:Buffer.byteLength(out)});
 }
 modules[name]={d19:sums[0],off:sums[1],same:sums[0].output===sums[1].output};
 console.log(name,modules[name].same,sums.map(x=>x.bytes));
}
// Extract the two synchronously executed blocks verbatim. Observe real Three.js world matrices
// and traversal state with a renderer spy. This is not pixel evidence.
const extract=(src,start,end)=>{const a=src.indexOf(start),b=src.indexOf(end,a);assert(a>=0&&b>a&&src.lastIndexOf(start)===a);return src.slice(a,b)};
const main=extract(code["src/main.ts"],"    sky.reflect(","    if (quality >= 2)");
const reflect=extract(code["src/sky.ts"],"      water.material.uniforms.enabled.value = +enable;","    },\n    update(");
function guard(options){
 const {name,q=1,switchOn=true,other=false,above=2,x=7,parent=false,xr=false,busy=false,auto=true,fail=false,staticMode=true,want}=options;
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(),mirror=new T.PerspectiveCamera(),target={},matrix=new T.Matrix4(),skyBox=new T.Group(),water={material:{uniforms:{enabled:{value:0}}},visible:true};
 scene.add(skyBox);scene.matrixWorldAutoUpdate=auto;camera.position.set(x,above,3);
 if(parent)new T.Group().add(camera);
 let calls=0,mode=null,reflections=0,rt=busy?{}:null;
 const renderer={xr:{enabled:xr},shadowMap:{autoUpdate:true},setRenderTarget(v){rt=v},getRenderTarget(){return rt},
  render(world,view){if(world.matrixWorldAutoUpdate)world.updateMatrixWorld();if(view===mirror)reflections++;else record()}};
 function record(){calls++;mode=scene.matrixWorldAutoUpdate;if(fail)throw Error("expected-fault")}
 const opts={loader:"ts",format:"esm",define:{"import.meta.env.VITE_WS_PRIVATE_M03_FRAME_MATRICES":JSON.stringify(switchOn?"1":"0"),"import.meta.env.VITE_WS_PRIVATE_M03_MIRROR_SUBMIT":JSON.stringify(other?"1":"0")}};
 const fn=(args,body)=>Function(es.transformSync("function probe("+args.split(" ").join(",")+"){\n"+body+"\n}",opts).code+"\nreturn probe;")();
 const reflection=fn("r cam enable water mirror matrix target scene sky quality",reflect);
 const sky={reflect(r,c,enabled){reflection(r,c,enabled,water,mirror,matrix,target,scene,skyBox,q);
   if(busy)rt={}}};
 const call=fn("sky renderer camera quality hypot scene useStaticSubmit renderStatic useYardSamples renderSampled useGroundCover renderCovered",main);
 const draw=()=>call(sky,renderer,camera,q,Math.hypot,scene,staticMode,record,false,null,false,null);
 if(fail)assert.throws(draw,/expected-fault/);else draw();
 assert.equal(scene.matrixWorldAutoUpdate,auto,name);assert.equal(calls,1,name);assert.equal(mode,want,name);
 if(name==="active"||name==="throw"){
  assert.equal(reflections,1);assert.deepEqual(new T.Vector3().setFromMatrixPosition(skyBox.matrixWorld).toArray(),camera.position.toArray());
 }
 return {name,calls,reflections,during:mode,after:scene.matrixWorldAutoUpdate};
}
for(const row of [{name:"active",want:false},{name:"throw",fail:true,want:false},{name:"off",switchOn:false},{name:"mirror",other:true},{name:"static-off",staticMode:false},{name:"q0",q:0},{name:"q2",q:2},{name:"waterline",above:0},{name:"far",x:163},{name:"parent",parent:true},{name:"xr",xr:true},{name:"target",busy:true},{name:"auto-off",auto:false,want:false}]){
 drivers.push(guard({want:true,...row}));
}
const all=Object.values(modules).every(x=>x.same);
const result={scope:"One isolated module at a time, imports external. Renderer spy, real Three.js r180 matrices. No browser.",status:all?"PASS":"HOLD",engine:{esbuild:es.version,rollup:roll.VERSION,three:T.REVISION,node:process.version},modules,guards:drivers,native,grounding:"NOT RUN",webFPS:"NOT RUN",promotion:false};
fs.writeFileSync(path.join(root,"checks.json"),JSON.stringify(result,null,2)+"\n",{flag:"wx"});
console.log("guard cases",drivers.length,"native",native.on.length,"module comparison",result.status);
if(!all)process.exitCode=1;
