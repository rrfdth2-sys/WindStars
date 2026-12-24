// Runs inside an isolated offline instance of the exact pinned preview.
// Preserve unbatched authoring pivots, LOD metadata, loaded textures and true
// GPU transforms before the game's static batching detaches the source meshes.
export function installTap(){
  const tagged=new WeakMap(),held=new Map(),mats=[],meshes=[],textures=[],geometryIds=new Map(),matIds=new Map(),texIds=new Map();
  const data=[],rows=[],lights=[],ignored={},stats={};
  const matrix=o=>o.matrixWorld.toArray();
  const ignore=k=>{ignored[k]=(ignored[k]||0)+1;};
  const api=globalThis.__ws={
    done:false,tag(s,phase){
      for(const o of s.children)if(!tagged.has(o))tagged.set(o,phase);
    },
    step(s,name,fn){const x=fn();api.tag(s,name);return x;},
    remember(s){
      api.tag(s,'late-world');
      s.updateMatrixWorld(true);
      for(const root of s.children){
        const phase=tagged.get(root);
        root.traverse(o=>{
          if(o.isMesh||o.isLight||o.isSprite||o.isPoints||o.isLine){
            held.set(o,{phase,ancestors:ancestry(o),root:root.id});
          }
        });
      }
    },
    batched(s){
      api.tag(s,'merged');
      for(const x of s.children)if(tagged.get(x)==='merged')x.traverse(o=>tagged.set(o,'merged'));
    },
    assets(w){
      for(const [category,file] of Object.entries({E09:w.scenery,Near:w.house,Far:w.far})){
        file.scene.traverse(o=>{
          if(!o.isMesh)return;
          const name=category==='E09'?o.name:'Pavilion';
          const v=category==='E09'?file.scene.children.find(c=>c===o||c.getObjectById(o.id))?.name:name;
          if(!v)return;
          const parts=[];file.scene.getObjectByName(v)?.traverse(t=>{if(t.isMesh)parts.push(t);});
          original.set(o.geometry,{category,model:v,primitive:parts.indexOf(o),parts:parts.length});
        });
      }
    },
    finish(s){
      if(api.done)return;
      s.updateMatrixWorld(true);
      for(const root of s.children)root.traverse(o=>{
        if(!held.has(o)&&!o.isSkinnedMesh&&tagged.get(o)!=='merged'&&
            (o.isMesh||o.isLight||o.isPoints||o.isSprite||o.isLine)){
          held.set(o,{phase:tagged.get(root)||'frame',ancestors:ancestry(o),root:root.id});
        }
      });
      api.done=true;
    },
    inventory(){
      if(!api.done)throw Error('capture not ready');
      if(rows.length)return api.summary();
      for(const [o,meta] of held){
        const {phase,ancestors,root}=meta;
        if(o.isSkinnedMesh||phase==='actor'){ignore('actor');continue;}
        if(o.isPointLight){
          lights.push({phase,ancestors,root,id:o.id,name:o.name,matrix:matrix(o),color:o.color.toArray(),distance:o.distance,intensity:o.intensity});
          continue;
        }
        if(!o.isMesh){ignore(phase+' / '+o.type);continue;}
        if(!o.geometry?.attributes?.position||o.geometry.attributes.position.count<3){ignore('empty');continue;}
        const materials=[o.material].flat();
        if(materials.every(m=>!m.visible||m.colorWrite===false||m.opacity===0)){ignore('nonvisual');continue;}
        const count=o.isInstancedMesh?o.count:1;
        if(!count){ignore('empty instance');continue;}
        const g=o.geometry,n=g.index?.count??g.attributes.position.count;
        const record={phase,root,id:o.id,name:o.name,ancestors,visible:o.visible,matrix:matrix(o),
          geometry:geometry(g),materials:materials.map(material),count,
          ...(o.isInstancedMesh?{transforms:attr(o.instanceMatrix,count),...(o.instanceColor?{tints:attr(o.instanceColor,count)}:{})}:{})};
        rows.push(record);
        const s=stats[phase]??={draws:0,instances:0,triangles:0};
        s.draws++;s.instances+=count;s.triangles+=count*Math.floor(Math.min(n,g.drawRange.count)/3);
      }
      return api.summary();
    },
    summary(){return {stats,ignored,rows:rows.length,meshes:meshes.length,materials:mats.length,lights:lights.length,
      textures:textures.length,data:data.length,bytes:data.reduce((s,v)=>s+v.byteLength,0)};},
    metadata(name,i,count){return ({rows,lights,mats,meshes})[name].slice(i,i+count);},
    bytes(i,start,limit){
      const arrays=[];let size=0,k=i,offset=start;
      while(k<data.length&&size<limit){
        const src=data[k],width=Math.min(src.byteLength-offset,limit-size);
        arrays.push(new Uint8Array(src.buffer,src.byteOffset+offset,width));size+=width;
        offset+=width;if(offset===src.byteLength){k++;offset=0;}
      }
      const b=new Uint8Array(size);let j=0;for(const part of arrays){b.set(part,j);j+=part.length;}
      let encoded='';for(let q=0;q<size;q+=16384)encoded+=String.fromCharCode(...b.subarray(q,q+16384));
      return {i:k,offset,body:btoa(encoded)};
    },
    texture(i){
      const tex=textures[i],img=tex.image;
      if(!img?.width||!img?.height||tex.isCompressedTexture||img.width*img.height>4200000)return null;
      try{
        let canvas=img;
        if(!img.toDataURL){
          canvas=document.createElement('canvas');canvas.width=img.width;canvas.height=img.height;
          const ctx=canvas.getContext('2d');ctx.drawImage(img,0,0);
        }
        return canvas.toDataURL('image/png').split(',')[1];
      }catch{return null;}
    }
  };
  const original=new Map();
  function ancestry(o){
    const list=[];
    for(let a=o.parent;a&&!a.isScene;a=a.parent)list.unshift({id:a.id,name:a.name,type:a.type,dynamic:!!a.userData?.dynamic,
      ...(a.isLOD?{lod:a.levels.findIndex(l=>l.object===o||l.object.getObjectById(o.id))}:{})});
    return list;
  }
  let byteOffset=0;
  const attrs=new Map();
  function attr(p,count=p.count){
    if(!p)return undefined;
    if(attrs.has(p))return attrs.get(p);
    let a=p.array;
    if(p.isInterleavedBufferAttribute){
      a=new Float32Array(count*p.itemSize);
      for(let i=0;i<count;i++)for(let j=0;j<p.itemSize;j++)a[i*p.itemSize+j]=p.getComponent(i,j);
    }
    const handle={offset:byteOffset,bytes:a.byteLength,kind:a.constructor.name,components:p.itemSize,count,normalized:p.normalized};
    byteOffset+=a.byteLength;data.push(a);attrs.set(p,handle);return handle;
  }
  function geometry(g){
    if(geometryIds.has(g))return geometryIds.get(g);
    const id=meshes.length;geometryIds.set(g,id);
    const attributes={};for(const key of ['position','normal','color','uv','uv1','tint','sway','alpha']){
      if(g.attributes[key])attributes[key]=attr(g.attributes[key]);
    }
    meshes.push({type:g.type,name:g.name,attributes,index:g.index?attr(g.index):null,range:[g.drawRange.start,Number.isFinite(g.drawRange.count)?g.drawRange.count:null],
      groups:g.groups,original:original.get(g)||null});
    return id;
  }
  function texture(tex){
    if(!tex?.image)return null;
    if(!texIds.has(tex.image)){texIds.set(tex.image,textures.length);textures.push(tex);}
    return {id:texIds.get(tex.image),name:tex.name,width:tex.image.width,height:tex.image.height,flipY:tex.flipY,colorSpace:tex.colorSpace};
  }
  function material(m){
    if(matIds.has(m))return matIds.get(m);
    const id=mats.length;matIds.set(m,id);
    const colors={};for(const [k,u] of Object.entries(m.uniforms||{}))if(u.value?.isColor)colors[k]=u.value.toArray();
    mats.push({name:m.name,type:m.type,color:m.color?.toArray(),emissive:m.emissive?.toArray(),emissiveIntensity:m.emissiveIntensity,
      vertexColors:m.vertexColors,roughness:m.roughness,metalness:m.metalness,side:m.side,alphaTest:m.alphaTest,transparent:m.transparent,
      opacity:m.opacity,map:texture(m.map),normalMap:texture(m.normalMap),roughnessMap:texture(m.roughnessMap),colors,
      shader:m.isShaderMaterial?{uniforms:Object.keys(m.uniforms||{}),fragment:m.fragmentShader.slice(-380)}:undefined});
    return id;
  }
}
