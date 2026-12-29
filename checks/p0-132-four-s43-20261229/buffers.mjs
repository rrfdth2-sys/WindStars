export function watchBuffers(){
  const w=window.__p132Four;if(!w)return;
  const ui=window.__THREE_DEVTOOLS__;
  ui.addEventListener('observe',e=>{
    if(e.detail.isScene&&!w.proto){
      const p=w.proto=Object.getPrototypeOf(Object.getPrototypeOf(e.detail)),add=w.add=p.add;
      p.add=function(...args){
        if(args[0]?.isInstancedMesh)w.watch132(args[0]);
        return add.apply(this,args);
      };
    }
  });
// Injected only for pixel/GL diagnostics. Nothing is added to timing runs.
// r180 WebGLAttributes passes the allocation's original TypedArray, with
// source offset/count for sub-ranges. Key by backing store, including views.
const buffers=new WeakMap(),writes=new WeakMap(),fixed=new Map();
let original,proto;
const glProto=WebGL2RenderingContext.prototype;
for(const method of ['bufferData','bufferSubData']){
  const old=glProto[method];
  glProto[method]=function(...a){
    const out=old.apply(this,a),init=method==='bufferData',src=a[init?1:2];
    if(!ArrayBuffer.isView(src))return out;
    const key=src.buffer,s=buffers.get(key)??{alloc:0,allocBytes:0,sub:0,subBytes:0};
    const len=(a[4]||Math.max(0,(src.length??src.byteLength)-(a[3]||0)))*(src.BYTES_PER_ELEMENT||1);
    if(init){s.alloc++;s.allocBytes+=len}else{s.sub++;s.subBytes+=len}
    buffers.set(key,s);
    return out;
  };
}
w.watch132=o=>{
  if(!original){
    proto=Object.getPrototypeOf(o);
    original=proto.setMatrixAt;
    proto.setMatrixAt=function(...a){
      const out=original.apply(this,a);
      const entry=writes.get(this)??{identity:0,placed:0};
      if(this.name.startsWith('p132-four/'))entry.placed++;else entry.identity++;
      writes.set(this,entry);
      return out;
    };
  }
  if(!o.name.startsWith('p132-four/')||fixed.has(o))return;
  const a=o.instanceMatrix;
  fixed.set(o,{a,arr:a.array,copy:new Uint32Array(a.array.buffer,a.array.byteOffset,a.array.length).slice(),
    count:o.count,version:a.version});
};
w.inventory132=()=>{
  const sums={batches:0,rows:0,identity:0,placed:0,writeBytes:0,alloc:0,allocBytes:0,sub:0,subBytes:0};
  for(const [o,{a,arr,copy,count,version}] of fixed){
    if(a!==o.instanceMatrix||a.array!==arr||o.count>count||o.count<0||version!==a.version||
       a.usage!==glProto.STATIC_DRAW||arr.length!==16*count)throw Error('static store changed');
    const raw=new Uint32Array(arr.buffer,arr.byteOffset,arr.length);
    for(let i=0;i<raw.length;i++)if(raw[i]!==copy[i])throw Error('instance byte mismatch');
    sums.batches++;sums.rows+=count;
    const countByName=writes.get(o),s=buffers.get(arr.buffer);
    if(countByName?.placed!==count)throw Error('construction hook missed a matrix');
    sums.placed+=countByName.placed;sums.identity+=countByName.identity;
    sums.writeBytes+=64*(countByName.placed+countByName.identity);
    if(s){
      if(s.alloc>1||s.allocBytes!==arr.byteLength||s.sub)throw Error('unexpected static upload');
      for(const k in s)sums[k]+=s[k];
    }
  }
  return sums;
};
w.delta132=a=>{
  const b=w.inventory132();
  return Object.fromEntries(Object.keys(b).map(k=>[k,b[k]-a[k]]));
};
w.ready132=()=>{
  w.stream=[];
  if(fixed.size!==18||!original)throw Error('missing fixed groups');
  function sample(){
    const meter=w.r?.domElement?.__p0Frames55?.().at(-1);
    if(meter&&w.stream.at(-1)?.serial!==meter.serial)
      w.stream.push({serial:meter.serial,...w.inventory132()});
    requestAnimationFrame(sample);
  }
  sample();
};

}
