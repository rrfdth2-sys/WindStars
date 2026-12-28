// CPU-only integration guard. Uses the two actual meadow entry points and the pinned
// district inputs. The host is a Three.Scene without a renderer or live simulation.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {resolve,join} from 'node:path';
import {readFileSync as read} from 'node:fs';
import {createHash} from 'node:crypto';
const [base,newRoot,input,privateDir]=process.argv.slice(2).map(v=>resolve(v));
const req=createRequire(resolve(base,'package.json')),T=req('three'),es=req('esbuild');
const sha=b=>createHash('sha256').update(b).digest('hex');
const readJSON=f=>JSON.parse(read(f));
const districts=join(input,'field-habitat-v1/districts.json'),flora=join(input,'flora.json');
assert.equal(sha(read(districts)),'5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4');
assert.equal(sha(read(flora)),'6dfcb5e33583a30bc7e730e3010c4a9a2188f3e94e620caf76ce272f26685b5c');
const catalog=readJSON(join(privateDir,'stock/catalog.json'));
const start=readJSON(join(privateDir,'trackA/row-1.json')).cam;
const x0=Math.floor(start[0]/10)*10,z0=Math.floor(start[2]/10)*10;
const refs=new WeakMap();
async function make(root,on){
  const env={DEV:false,PROD:true,VITE_WS_M02_DUAL:'1',VITE_WS_M02_WORLD:'1'};
  if(on)env.VITE_WS_PRIVATE_P0_MEADOW137='1';
  const out=await es.build({entryPoints:[join(root,'src/nature.ts')],bundle:true,format:'cjs',platform:'node',write:false,
    define:{'import.meta.env':JSON.stringify(env),__WS_PRIVATE_CREEK__:'true',__WS_PRIVATE_FACADES__:'true'},
    plugins:[{name:'inputs',setup(b){
      b.onResolve({filter:/^three$/},()=>({path:'three',external:true}));
      b.onResolve({filter:/^\.\/districts\.json$/},()=>({path:districts}));
      b.onResolve({filter:/^\.\/surface-flora-compiled\.json$/},()=>({path:flora}));
      // Only clock uniforms cross the sky boundary in this headless guard.
      b.onResolve({filter:/^\.\/sky$/},()=>({path:'clock',namespace:'clock'}));
      b.onLoad({filter:/.*/,namespace:'clock'},()=>({contents:'export const time={value:0},day={value:1}'}));
    }}]});
  const m={exports:{}};
  new Function('require','module','exports','location',out.outputFiles[0].text)(req,m,m.exports,
    new URL('https://appassets.androidplatform.net/index.html'));
  const scene=new T.Scene(),update=m.exports.meadow(scene);
  const host={on,scene,update,retired:0,created:0,hits:0,peak:0,peakBytes:0,prepared:0,flushed:0,active:null,spare:null};
  host.reserve=mask=>m.exports.reserveMeadow(scene,mask);
  return host;
}
const A=await make(base,false),B=await make(newRoot,true);
const put=Map.prototype.set;
let words=0,evaluated=0,stock=0,empty=0,comparedMasks=0;
const shapes=new WeakMap(),known=new Set();
function hash(g){
  let result=shapes.get(g);
  if(result)return result;
  const h=createHash('sha256');
  for(const k of ['position','tint','sway']){
    const attr=g.attributes[k];
    assert(!attr.normalized&&attr.array instanceof Float32Array&&attr.itemSize===(k==='sway'?1:3));
    h.update(attr.array);
  }
  result=h.digest('hex');shapes.set(g,result);return result;
}
function observe(host,f){
  Map.prototype.set=function(key,mesh){
    const ret=put.call(this,key,mesh);
    if(mesh?.isMesh&&mesh.geometry?.attributes.sway&&!mesh.geometry.index&&typeof key==='string'&&/^-?\d+,-?\d+$/.test(key)){
      if(mesh.parent===host.scene)host.active??=this;
      if(!mesh.parent&&!host.masking)host.spare??=this;
      let info=refs.get(mesh);
      if(!info){
        info={key,disposed:0};refs.set(mesh,info);host.created++;
        if(!mesh.parent&&!host.masking)host.prepared++;
        mesh.geometry.addEventListener('dispose',()=>{
          assert.equal(++info.disposed,1);host.retired++;
          assert.equal(mesh.parent,null);
        });
      }else{
        assert.equal(info.key,key);assert(!info.disposed);
        if(mesh.parent===host.scene&&!host.masking)host.hits++;
      }
    }
    return ret;
  };
  try{return f()}finally{Map.prototype.set=put}
}
function check(host,x,z,q){
  const a=Math.floor(x/10),b=Math.floor(z/10),r=q+1;
  assert.equal(host.active.size,(2*r+1)**2);
  const has=new Set(host.scene.children.filter(m=>m.geometry?.attributes.sway&&!m.geometry.index));
  assert.equal(has.size,host.active.size);
  for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++){
    const key=(a+i)+','+(b+j),m=host.active.get(key);
    assert(has.has(m)&&m.visible&&!refs.get(m).disposed&&m.parent===host.scene);
  }
  let extra=0,bytes=0;
  if(host.spare){
    extra=host.spare.size;
    assert(extra<=14&&(!extra||q===2));
    for(const [key,m]of host.spare){
      const [u,v]=key.split(',').map(Number);
      const ring=Math.max(Math.abs(u-a),Math.abs(v-b));
      assert.equal(ring,4);
      assert(!host.active.has(key)&&m.parent===null&&!has.has(m)&&!refs.get(m).disposed);
      bytes+=m.geometry.attributes.position.count*28;
    }
  }
  host.peak=Math.max(host.peak,extra);
  host.peakBytes=Math.max(host.peakBytes,bytes);
  assert.equal(host.created-host.retired,host.active.size+extra);
  return extra;
}
const steps=[];
function step(dx,dz,q=2,reference=false){
  const x=x0+dx,z=z0+dz,prep=B.prepared,h=B.hits,c=B.created,d=B.retired;
  for(const host of [A,B])observe(host,()=>host.update(x,z,q,20,1));
  assert(B.prepared-prep<=1);
  check(A,x,z,q);const pool=check(B,x,z,q);
  assert.deepEqual([...A.active.keys()],[...B.active.keys()]);
  for(const [key,a]of A.active){
    const b=B.active.get(key);
    assert.equal(a.material.vertexShader,b.material.vertexShader);assert.equal(a.material.fragmentShader,b.material.fragmentShader);
    assert.equal(a.material.side,b.material.side);assert.deepEqual(Object.keys(a.material.uniforms),Object.keys(b.material.uniforms));
    assert.deepEqual(a.geometry.drawRange,b.geometry.drawRange);
    assert.equal(hash(a.geometry),hash(b.geometry));
    assert.deepEqual(a.position.toArray(),b.position.toArray());
    const n=a.geometry.attributes.position.count;
    if(!n)empty++;
    if(reference&&!known.has(key)){
      const rec=catalog.catalog[key];
      assert(rec);assert.equal(rec.n,n*28);assert.equal(hash(a.geometry),rec.hash);
      known.add(key);stock++;
    }
    evaluated++;words+=n*7;
  }
  steps.push([q,B.created-c,B.hits-h,B.prepared-prep,B.retired-d,pool]);
  return steps.at(-1);
}
step(8,1,2,true);
step(6,-1,2,true);
assert.equal(step(8,1)[2],7);
assert.equal(step(6,-1)[2],7);
assert.equal(stock,56);
// Abrupt moves, diagonals and reversals. On repeated stairs the spare map must fill and retire.
step(25,25);step(35,35);step(25,25);step(15,15);step(15,5);step(5,5);
for(let i=0;i<11;i++)step(5+10*i,5);
for(let i=0;i<9;i++)step(105,5-10*i);
step(-185,45);step(-175,45);step(-165,45);
step(5,15);step(5,12.9);
for(let i=1;i<=6;i++)assert.equal(step(5,12.9-i*.4)[3],1);
assert.equal(step(5,9.9)[2],7);
const beforeFlush=B.spare.size;
assert(beforeFlush>0);
const mask={bounds:[x0-34,z0+39,x0+34,z0+51],contains:(x,z,y)=>Math.floor(x+z+y)%3===0};
function mutate(host,op){
  host.masking=true;
  try{return observe(host,op)}finally{host.masking=false}
}
const [aa,bb]=[A,B].map(host=>mutate(host,()=>host.reserve(mask)));
assert.equal(B.spare.size,0);B.flushed+=beforeFlush;
step(5,10.1);
assert.deepEqual(aa.inspect(),bb.inspect());
assert(bb.inspect().some(r=>r.removed>0));comparedMasks+=bb.inspect().length;
step(5,9.8);const beforeRelease=B.spare.size;
assert(beforeRelease>0);
mutate(A,()=>aa.release());mutate(B,()=>bb.release());
B.flushed+=beforeRelease;
assert.equal(B.spare.size,0);step(5,10.1);
step(5,9.8);assert(B.spare.size>0);
step(5,9.8,1);assert.equal(B.spare.size,0);step(5,9.8,0);
step(5,9.8);step(15,9.8);step(25,19.8);
step(125,129.8);assert.equal(B.spare.size,0);
step(5,9.8);step(5,9.8,0);
assert(B.retired>0&&B.hits>0&&B.peak<=14&&B.prepared>0&&A.retired>B.retired);
const report=h=>Object.fromEntries(['created','retired','hits','peak','peakBytes','prepared','flushed'].map(k=>[k,h[k]]));
console.log(JSON.stringify({version:1,steps,comparisons:evaluated,wordComparisons:words,stock,empty,comparedMasks,A:report(A),B:report(B)},null,1));
