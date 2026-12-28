// Optional diagnostic repeat. Count the ordinary, single-production-frame
// uploads to avoid attributing all first-use traffic to the first ABA pass.
const gl=r.getContext(),kinds=['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced',
  'uniformMatrix3fv','uniformMatrix4fv','bufferData','bufferSubData'];
const was=kinds.map(k=>gl[k]);
let counts=null,inventory;
kinds.forEach((k,j)=>{
  gl[k]=function(...a){
    const value=was[j].apply(this,a);
    if(counts){
      if(j<4){
        counts.draw++;
        if(a[0]===gl.TRIANGLES)counts.tri+=(j%2?a[2]:a[1])*(j===2?a[4]:j===3?a[3]:1)/3;
      }else{
        counts[k]++;
        const src=j===6?a[1]:a[2],len=typeof src==='number'?src:!src?0:
          (a[4]||Math.max(0,(src.length??src.byteLength)-(a[3]||0)))*(src.BYTES_PER_ELEMENT||1);
        counts[j===6?'newBytes':j===7?'updatedBytes':'uniformBytes']+=len;
      }
    }
    return value;
  };
});
const startGL=()=>{
  inventory=w.inventory132();
  counts={draw:0,tri:0,uniformMatrix3fv:0,uniformMatrix4fv:0,uniformBytes:0,
    bufferData:0,bufferSubData:0,newBytes:0,updatedBytes:0};
};
const finishGL=()=>{
  const block={...counts,static:w.delta132(inventory)};
  counts=null;
  return block;
};
