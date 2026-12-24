// Run once on the pinned native transfer site, without a renderer, assets or live save.
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict"),cp=require("node:child_process");
const priv=path.join(__dirname,"private"),host=path.join(priv,"host");
const p="tests/p0-terrain-profile.mjs",source=fs.readFileSync(path.join(host,p),"utf8");
const sha=s=>require("node:crypto").createHash("sha256").update(s).digest("hex");
const pins=JSON.parse(fs.readFileSync(path.join(priv,"before-pins.json")));
assert.equal(sha(source),pins[p]);assert.equal(fs.realpathSync(host),host);
const crop=(s,a,b)=>{const x=s.indexOf(a),y=s.indexOf(b,x+1);assert(x>0&&y>x);return s.slice(0,x)+s.slice(y)};
const src=crop(source,'    const eye=new T.Vector3','    const {mountIsolatedTransfer}')
  .replaceAll('resolve("../../inputs/field-habitat-v1/districts.json")','resolve(process.env.M03_INPUTS,"field-habitat-v1/districts.json")')
  .replace('resolve("../../inputs",name)','resolve(process.env.M03_INPUTS,name)')
  .replace('realpathSync("node_modules/@dimforge/rapier3d-compat/rapier.es.js")','realpathSync(process.env.M03_RAPIER)');
const script=src.slice(0,src.indexOf('    const direct=rig.group.children'))+String.raw`
    try {
      const nodes=[];scene.traverse(o=>nodes.push(o));
      const direct=rig.group.children.filter(o=>o.isMesh).length;
      const camera=new T.PerspectiveCamera(56,760/420,.07,950);
      const q1=JSON.parse(readFileSync(resolve(process.env.M03_BEFORE))).q1;
      camera.position.fromArray(q1.camera);camera.quaternion.fromArray(q1.quaternion);camera.updateMatrixWorld();
      const frustum=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
      const meshes=nodes.filter(o=>o.isMesh);
      const outOfFrustum=meshes.filter(o=>o.frustumCulled&&!frustum.intersectsObject(o)).length;
      const visible=new Set();scene.traverseVisible(o=>visible.add(o));
      let compositions=0,multiplies=0;
      const local=T.Object3D.prototype.updateMatrix,mul=T.Matrix4.prototype.multiplyMatrices;
      try{
        T.Object3D.prototype.updateMatrix=function(){compositions++;return local.call(this)};
        T.Matrix4.prototype.multiplyMatrices=function(a,b){multiplies++;return mul.call(this,a,b)};
        scene.updateMatrixWorld();
      }finally{T.Object3D.prototype.updateMatrix=local;T.Matrix4.prototype.multiplyMatrices=mul}
      const pose=()=>{const a=new Float64Array(nodes.length*16);nodes.forEach((o,i)=>a.set(o.matrixWorld.elements,i*16));return sha(a)};
      const first=pose();scene.updateMatrixWorld();const second=pose();
      assert.equal(first,second);assert(nodes.length>2000&&compositions>=direct&&multiplies>=direct);
      const times=[];
      for(let i=-4;i<16;i++){
        const a=performance.now();scene.updateMatrixWorld();const b=performance.now();scene.updateMatrixWorld();const c=performance.now();
        if(i>=0)times.push([b-a,c-b]);
      }
      assert.equal(first,pose());
      const pct=(i,p)=>times.map(t=>t[i]).sort((a,b)=>a-b)[Math.ceil(times.length*p)-1];
      const row={nodes:nodes.length,meshes:meshes.length,direct,nonVisible:nodes.length-visible.size,outOfFrustum,
        compositions,multiplies,first,second,ms:times,duplicate:{p50:pct(1,.5),p95:pct(1,.95)}};
      return row;
    }finally{phys.world.free()}
  }finally{await v.close()}
}
try{
  const profile=await test();
  console.log(JSON.stringify({status:"MEASURED",scope:"Native transfer scene only. Same Three.js r180 world traversal, second consecutive pass. No WebGL, no simulation timing.",pins,profile}));
}finally{globalThis.fetch=fetch0}
`;
const scratch=path.join(host,"tests/m03-yard-matrix.mjs");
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
