// Run once on the pinned native transfer site, without a renderer, assets or live save.
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict"),cp=require("node:child_process");
const priv=path.join(__dirname,"private"),host=path.join(priv,"host");
const p="tests/p0-terrain-profile.mjs",source=fs.readFileSync(path.join(host,p),"utf8");
const sha=s=>require("node:crypto").createHash("sha256").update(s).digest("hex");
const pins=JSON.parse(fs.readFileSync(path.join(priv,"before-pins.json")));
assert.equal(sha(source),pins[p]);assert.equal(fs.realpathSync(host),host);
const crop=(s,a,b)=>{const x=s.indexOf(a),y=s.indexOf(b,x+1);assert(x>0&&y>x);return s.slice(0,x)+s.slice(y)};
const src=crop(source,'    const eye=new T.Vector3','    const {mountIsolatedTransfer}')
  .replace('PRIVATE_P0_YARD_SAMPLES:1','PRIVATE_M03_WATER_SAMPLES:1,PRIVATE_P0_YARD_SAMPLES:1')
  .replaceAll('resolve("../../inputs/field-habitat-v1/districts.json")','resolve(process.env.M03_INPUTS,"field-habitat-v1/districts.json")')
  .replace('resolve("../../inputs",name)','resolve(process.env.M03_INPUTS,name)')
  .replace('realpathSync("node_modules/@dimforge/rapier3d-compat/rapier.es.js")','realpathSync(process.env.M03_RAPIER)');
const script=src.slice(0,src.indexOf('    const direct=rig.group.children'))+String.raw`
    try {
      const {waterSamples,installYardSamples}=await v.ssrLoadModule("/src/world/yard-samples.ts");
      const {auditProjection}=await import("./p0-projection.mjs");
      const camera=new T.PerspectiveCamera(56,760/420,.07,950),eye=camera.clone();
      const q=JSON.parse(readFileSync(resolve(process.env.M03_BEFORE))).q1;
      camera.position.fromArray(q.camera);camera.quaternion.fromArray(q.quaternion);camera.updateMatrixWorld();
      eye.copy(camera);eye.position.y*=-1;eye.rotation.set(-camera.rotation.x,camera.rotation.y,-camera.rotation.z,camera.rotation.order);
      eye.updateMatrixWorld();
      const view=new T.Vector4(0,0,512,320),target=new T.WebGLRenderTarget(512,320);
      let current=null,omit=[],fail=false;
      const boxes=rig.group.children.filter(o=>o.isMesh&&o.visible);
      const gl={SAMPLE_BUFFERS:1,SAMPLES:2,SUBPIXEL_BITS:3,getContextAttributes:()=>({antialias:false}),
        getParameter:k=>k===3?4:0,getShaderPrecisionFormat:()=>({precision:23})};
      const renderer={domElement:new EventTarget(),shadowMap:{autoUpdate:false,needsUpdate:false},capabilities:{precision:"highp"},
        clippingPlanes:[],localClippingEnabled:false,xr:{enabled:false},getRenderTarget:()=>current,getContext:()=>gl,
        getCurrentViewport:v=>v.copy(view),render(s,c){
          s.updateMatrixWorld();c.updateMatrixWorld();s.onBeforeRender(this,s,c,current);omit=boxes.filter(m=>!m.visible);
          if(fail)throw Error('stop');
        }};
      const previous=scene.onBeforeRender;
      const stock=await v.ssrLoadModule("/tests/m03-native-control.ts");
      const runStock=stock.installYardSamples(scene,camera,renderer,undefined);
      view.set(0,0,760,420);runStock();
      const reference=auditProjection(camera,omit,view.toArray());
      view.set(0,0,512,320);scene.onBeforeRender=previous;
      const main=installYardSamples(scene,camera,renderer,undefined);
      assert(main&&waterSamples.has(scene));const submit=waterSamples.get(scene);
      current=target;
      const check=()=>{
        submit(renderer,eye,target);assert(boxes.every(m=>m.visible));
        return auditProjection(eye,omit,view.toArray());
      };
      const first=check();assert(first.omitted>0&&first.inView===first.omitted);
      const sample=omit[0],cases=[];
      const bypass=(name,node,k,value)=>{
        const old=node[k];try{node[k]=value;assert.equal(check().omitted,0,name);cases.push(name)}finally{node[k]=old}
      };
      bypass("MSAA",target,"samples",4);bypass("scissor",target,"scissorTest",true);
      bypass("other size",target,"width",1024);bypass("shadow",renderer.shadowMap,"autoUpdate",true);
      bypass("refresh",renderer.shadowMap,"needsUpdate",true);bypass("XR",renderer.xr,"enabled",true);
      bypass("clip",renderer,"localClippingEnabled",true);bypass("custom projection",eye.projectionMatrix.elements,"8",.01);
      bypass("offset",view,"x",1);bypass("override",scene,"overrideMaterial",new T.MeshBasicMaterial());
      current=null;assert.equal(check().omitted,0);cases.push("wrong target");current=target;
      for(const [obj,key,v,label] of [[sample,"castShadow",true,"caster"],[sample,"receiveShadow",true,"receiver"],
        [sample.material,"wireframe",true,"wire"],[sample,"onBeforeRender",()=>{},"custom draw"]]){
        const was=obj[key];obj[key]=v;check();assert(!omit.includes(sample));obj[key]=was;cases.push(label);
      }
      fail=true;assert.throws(check,/stop/);fail=false;assert(boxes.every(m=>m.visible));cases.push("exception");
      const rot=eye.quaternion.clone();eye.rotateY(Math.PI);const turn=check();eye.quaternion.copy(rot);
      const back=check();assert.deepEqual(back,first);
      const position=eye.position.clone();eye.position.set(-65,32,-171);eye.lookAt(-65,30,-195);const close=check();assert.equal(close.omitted,0);
      eye.position.copy(position);eye.quaternion.copy(rot);current=null;view.set(0,0,760,420);main();
      const primary=auditProjection(camera,omit,view.toArray());assert(boxes.every(m=>m.visible));assert.deepEqual(primary,reference);assert.equal(primary.omitted,1604);
      current=target;view.set(0,0,512,320);renderer.domElement.dispatchEvent(new Event('webglcontextlost'));assert.equal(check().omitted,0);cases.push("context lost");
      assert(rig.receiverBuffer.isEnabled()&&!rig.receiverBuffer.isSensor());
      return {fixedFov:camera.fov,direct:boxes.length,first,turn,back,close,primary,reference,cases,receiver:true};
    }finally{phys.world.free()}
  }finally{await v.close()}
}
try{
  const profile=await test();
  console.log(JSON.stringify({status:"PASS",scope:"Real transfer site and camera, Float32 eight-corner audit. GL callbacks simulated. No GPU timing.",pins,profile}));
}finally{globalThis.fetch=fetch0}
`;
const base=path.join(priv,"stock/src/world/yard-samples.ts"),to=path.join(host,"tests/m03-native-control.ts");
assert.equal(sha(fs.readFileSync(base)),pins["src/world/yard-samples.ts"]);
if(!fs.existsSync(to))fs.copyFileSync(base,to,fs.constants.COPYFILE_EXCL);
assert.equal(sha(fs.readFileSync(to)),pins["src/world/yard-samples.ts"]);
const scratch=path.join(host,"tests/m03-water-native-v2.mjs");
if(!fs.existsSync(scratch))fs.writeFileSync(scratch,script,{flag:"wx"});
assert.equal(fs.readFileSync(scratch,"utf8"),script);
const r=cp.spawnSync(process.execPath,[scratch],{cwd:host,windowsHide:true,encoding:"utf8",
  env:{...process.env,M03_INPUTS:path.resolve("../../inputs"),M03_RAPIER:path.resolve("node_modules/@dimforge/rapier3d-compat/rapier.es.js"),
    M03_BEFORE:path.join(__dirname,"before.json"),GOMAXPROCS:"1",UV_THREADPOOL_SIZE:"1"}});
if(r.error)throw r.error;
if(r.status!==0){console.error(r.stderr.slice(-1250));process.exit(1)}
const result=JSON.parse(r.stdout.trim().split("\n").at(-1));result.script=sha(script);result.original=sha(source);
fs.writeFileSync(path.join(priv,"native.json"),JSON.stringify(result,null,2)+"\n",{flag:"wx"});
const {ms,...rest}=result.profile;console.log(rest);
