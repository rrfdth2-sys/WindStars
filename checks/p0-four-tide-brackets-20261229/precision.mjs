// Geometry-only differences using recorded double-precision projection/view products.
// This does not predict a pixel value or the GPU's shader arithmetic.
import {measure,tree} from './fixture.mjs';
import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {resolve,join} from 'node:path';
const [base,survey,trial]=process.argv.slice(2).map(s=>resolve(s));
const result=await measure(base,survey,({T,moduleFrom,volume,mount,brackets,sleeves,cases})=>{
  const coach=join(trial,'coach'),proof=JSON.parse(read(join(trial,'proof.json')));
  assert.equal(proof.mode,'on');assert.equal(tree(coach).sum,proof.source);
  const code=name=>read(join(coach,'src/cartography',name+'.ts'),'utf8');
  const view=moduleFrom(code('rail-lift-view').replaceAll('import.meta.env.VITE_WS_PRIVATE_P0_TIDE_FORMS','"1"'),
    {'./rail-volume':volume,'./p0-tide-forms':moduleFrom(code('p0-tide-forms'))});
  const rig=mount(view.mountRailLift),selector=rig.structure.children.find(o=>o.isLOD);
  const packed=selector.children[1].children;
  const streams=[brackets,sleeves],relations=[];
  for(const [i,stream]of streams.entries()){
    let pairs=0,touch=0,alignedFacePairs=0;
    const boxes=stream.map(o=>{const g=o.geometry;g.computeBoundingBox();return g.boundingBox.clone().applyMatrix4(o.matrix)});
    for(const [j,p]of boxes.entries())for(const q of boxes.slice(j+1)){
      pairs++;
      if(!p.intersectsBox(q))continue;
      touch++;
      for(const axis of ['x','y','z'])for(const a of ['min','max'])for(const b of ['min','max']){
        if(Math.abs(p[a][axis]-q[b][axis])<=.00001)alignedFacePairs++;
      }
    }
    relations.push({parts:stream.length,pairs,touch,alignedFacePairs});
  }
  const normal=(mesh,k)=>new T.Vector3().fromBufferAttribute(mesh.geometry.attributes.normal,k)
    .applyNormalMatrix(new T.Matrix3().getNormalMatrix(mesh.matrixWorld));
  const project=(mesh,k,pv)=>new T.Vector3().fromBufferAttribute(mesh.geometry.attributes.position,k)
    .applyMatrix4(mesh.matrixWorld).applyMatrix4(pv);
  const views=[];
  for(const {x,eye,pv,full}of cases){
    if(!full)continue;
    let points=0,maxXYpx=0,maxNormal=0,maxZndc=0;
    const [w,h]=eye==='main'?[478,237]:[768,480];
    for(const [i,group]of streams.entries()){
      const merged=packed[i];
      for(const [j,o]of group.entries())for(let k=0;k<24;k++){
        const b=j*24+k,a=project(o,k,pv),q=project(merged,b,pv);
        maxXYpx=Math.max(maxXYpx,Math.hypot(w*(a.x-q.x)/2,h*(a.y-q.y)/2));
        maxZndc=Math.max(maxZndc,Math.abs(a.z-q.z));
        maxNormal=Math.max(maxNormal,normal(o,k).distanceTo(normal(merged,b)));
        points++;
      }
    }
    views.push({x,eye,points,maxXYpx,maxZndc,maxNormal});
  }
  const yard=[];
  for(const {x,eye,f}of cases){
    const q=JSON.parse(read(join(survey,'sample'+x+'.json')));
    const root=q.nodes.find(v=>v[2]==='m02.ridge-tide.exchange.physical-lab');
    const items=q.nodes.filter(v=>v[1]===root[0]&&v[3]==='Mesh'&&/\.sill\.\d+\.[lr](?:\.foot\.\d+)?$/.test(v[2]));
    assert.equal(items.length,208);
    const ids=new Set(items.map(v=>v[0])),group=new Set(items.map(v=>v[12]));
    assert.equal(group.size,2);assert.equal(new Set(items.map(v=>v[11])).size,1);
    const visible=items.filter(v=>{
      assert(v[5]&&!v[6]&&!v[7]&&v[8]&&v[10]==='BoxGeometry'&&v[15]&&!v[18]&&v[19]===1);
      return f.intersectsSphere(new T.Sphere(new T.Vector3(...v[14].slice(0,3)),v[14][3]));
    });
    const draw=q[eye].draw.filter(row=>ids.has(row[0]));
    assert(draw.every(([,n,t])=>n===1&&t===12));
    const sorted=a=>a.sort((u,v)=>u-v);
    assert.deepEqual(sorted(visible.map(v=>v[0])),sorted(draw.map(row=>row[0])));
    yard.push({x,eye,checked:items.length,draw:draw.length});
  }
  return {source:proof.source,relations,views,yard};
});
console.log(JSON.stringify(result));
