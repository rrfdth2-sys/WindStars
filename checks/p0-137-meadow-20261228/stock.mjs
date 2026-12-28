// Private reference arrays from the original launcher only, outside all timing runs.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {writeFileSync} from 'node:fs';
import {join} from 'node:path';
export async function run({page,cx,cy,save,dir}){
 const catalog={},poses={};
 const start=await page.evaluate(async()=>{
   const w=window.__probe137,r=w.r;
   for(let i=0;i<15&&r.domElement.__p0Warm59?.().state==='active';i++)await new Promise(requestAnimationFrame);
   const mat=w.maps.grass.values().next().value.material;
   return {state:r.domElement.__p0Warm59().state,count:w.maps.grass.size,vs:mat.vertexShader,fs:mat.fragmentShader,side:mat.side};
 });
 const sha=v=>createHash('sha256').update(v).digest('hex');
 assert(start.state==='complete'&&start.count===49&&start.side===2);
 const shot=async label=>{
   const {snapshot,raw}=await page.evaluate(async known=>{
     const w=window.__probe137;
     await new Promise(requestAnimationFrame);
     const snapshot=[],raw=[];
     const base64=v=>{
       const a=new Uint8Array(v.buffer,v.byteOffset,v.byteLength);
       let s='';
       for(let j=0;j<a.length;j+=16384)s+=String.fromCharCode(...a.subarray(j,j+16384));
       return btoa(s);
     };
     for(const [key,m] of w.maps.grass){
       const g=m.geometry;
       if(g.index||g.drawRange.start!==0||!m.visible||!m.parent?.isScene)throw Error('reference mesh');
       snapshot.push([key,g.drawRange.count,g.attributes.position.count]);
       if(!known.includes(key)){
         const arrays=['position','tint','sway'].map(k=>base64(g.attributes[k].array));
         raw.push([key,arrays]);
       }
     }
     return {snapshot,raw};
   },Object.keys(catalog));
   assert.equal(snapshot.length,49);poses[label]=snapshot;
   for(const [key,arrays] of raw){
     const bytes=Buffer.concat(arrays.map(v=>Buffer.from(v,'base64')));
     const id=Object.keys(catalog).length;
     assert.equal(bytes.length,28*snapshot.find(x=>x[0]===key)[2]);
     writeFileSync(join(dir,id+'.bin'),bytes,{flag:'wx'});
     catalog[key]={id,n:bytes.length,hash:sha(bytes)};
   }
   console.log('137 stock',label,raw.length,snapshot.length);
 };
 await shot('spawn');
 await page.mouse.move(cx,cy);await page.mouse.down({button:'right'});
 try{
   await page.mouse.move(cx+147,cy);await shot('out');
   await page.mouse.move(cx+49,cy);await shot('back');
 }finally{await page.mouse.up({button:'right'})}
 save('catalog',{catalog,poses,shader:[sha(start.vs),sha(start.fs)]});
 assert.equal(Object.keys(catalog).length,56);
}
