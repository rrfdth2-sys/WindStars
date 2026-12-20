// Browser only. Count actual createImageBitmap calls, not texture names or GLB entries.
// Replay the same host, placements and active colliders with both cache settings.
export async function auditFieldTextures({scene,phys,batch,sockets,buf,height,mountGarden}){
  const {createFieldCache,readLayer,releasePacketCache}=await import("/studio/forge/rural-contact.ts");
  const sha=async data=>[...new Uint8Array(await crypto.subtle.digest("SHA-256",data))]
    .map(x=>x.toString(16).padStart(2,"0")).join("");
  const enc=new TextEncoder();
  const original=globalThis.createImageBitmap;
  if(typeof original!=="function")throw Error("bitmap decoder unavailable");
  const pixels=async(share)=>{
    const images=[];
    globalThis.createImageBitmap=async(...args)=>{
      const image=await original.apply(globalThis,args);
      if(args[0]?.type==="image/png")images.push(image);
      return image;
    };
    let lot;
    try{lot=await mountGarden(scene,phys,batch,sockets,buf,height,share);}
    finally{globalThis.createImageBitmap=original;}
    const refs=[],src=new Map();
    for(const node of [...lot.groups,...Array.from(lot.rigs.values(),r=>r.visual)])node.traverse(o=>{
      if(!o.isMesh)return;
      for(const mat of [o.material].flat()){
        const tex=mat.map;
        if(!tex)continue;
        const im=tex.image;
        if(!src.has(im)){
          const canvas=document.createElement("canvas");
          canvas.width=im.width;canvas.height=im.height;
          const ctx=canvas.getContext("2d");
          ctx.drawImage(im,0,0);
          src.set(im,sha(ctx.getImageData(0,0,im.width,im.height).data));
        }
        refs.push([tex,im]);
      }
    });
    const fingerprint=[];
    for(const [tex,im] of refs){
      fingerprint.push([tex.name,await src.get(im),im.width,im.height,tex.colorSpace,tex.flipY,
        tex.wrapS,tex.wrapT,tex.magFilter,tex.minFilter,tex.matrix.elements,tex.channel]);
    }
    const result={refs:refs.length,observedPng:images.length,
      rgbaBytes:images.reduce((n,i)=>n+4*i.width*i.height,0),
      closure:await sha(enc.encode(JSON.stringify(fingerprint))),atlas:lot.info.atlas,
      mountMs:lot.info.mount_ms};
    const retired=()=>images.filter(i=>i.width===0&&i.height===0).length;
    return {lot,result,retired,closeControl(){images.forEach(i=>i.close());}};
  };
  const count=phys.world.colliders.len(),objects=scene.children.length;
  const before=await pixels(false);
  before.lot.remove();
  // Independent control owns no pooled images. Collect them after disposal.
  before.closeControl();
  if(count!==phys.world.colliders.len()||objects!==scene.children.length)throw Error("legacy mount leak");

  const isolated=createFieldCache(true);
  const broken=[];
  const reject=async (expected,fn)=>{
    try{await fn();}catch(e){
      if(!e.message.includes(expected))throw e;
      broken.push(expected);return;
    }
    throw Error("unexpected acceptance: "+expected);
  };
  let alias;
  try{
    const leaf=Object.values(batch.models).find(m=>m.local.asset_type.startsWith("crop_")&&m.lods.lod0.textures.length).lods.lod0;
    const maps=g=>{const list=[];g.traverse(o=>{
      if(o.isMesh)for(const m of [o.material].flat())if(m.map)list.push(m.map);
    });return list;};
    const root=await readLayer(leaf,buf,isolated);
    const key=leaf.textures[0],bad=buf[key].slice();bad[0]^=1;
    await reject("asset or texture hash",()=>readLayer(leaf,{...buf,[key]:bad},isolated));
    await reject("cache texture closure",()=>readLayer({...leaf,textures:[]},buf,isolated));
    // Alter only the sampler in a temporary GLB. Same image, distinct sampler.
    const glb=buf[leaf.sha256].slice();
    const n=new DataView(glb.buffer).getUint32(12,true);
    const head=new TextDecoder().decode(glb.subarray(20,20+n));
    const change=head.replace(/"magFilter":\s*9729/,(s)=>s.replace("9729","9728"));
    const header=enc.encode(change);
    if(n!==header.length||change===head)throw Error("unknown filter");
    glb.set(header,20);
    const k=await sha(glb);
    const swap=await readLayer({...leaf,sha256:k},{...buf,[k]:glb},isolated);
    const [a]=maps(root),[b]=maps(swap);
    alias={sameImage:a.image===b.image,independentSampler:a!==b&&a.magFilter!==b.magFilter};
  }finally{releasePacketCache(isolated);}
  const after=await pixels(true);
  return {garden:after.lot,retired:after.retired,proof:{before:before.result,after:after.result,broken,alias}};
}
