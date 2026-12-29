// Injected only by the opt-in local preview server. No global namespace,
// stored preferences, game state, network fetches or new light sources.
export function copperViewport(T,data){
 let serial=0,control,previous,release;
 function stop(){
   serial++;
   if(release)release();
   if(control)control.remove();
   release=null;control=null;previous=null;
 }
 function meshGroup(item,mode){
   const root=new T.Group();
   root.name='M04-B/'+item.name+'/'+mode;
   root.matrixAutoUpdate=false;root.matrix.fromArray(item.matrix);
   const level=item.levels.find(x=>x.stats.name===mode);
   const groups=new Map();
   for(const row of [item.wall,...level.rows]){
     if(!groups.has(row.key))groups.set(row.key,[]);
     groups.get(row.key).push(row);
   }
   const ramp=new T.DataTexture(new Uint8Array([84,161,239]),3,1,T.RedFormat);
   ramp.magFilter=ramp.minFilter=T.NearestFilter;ramp.needsUpdate=true;
   const material=new T.MeshToonMaterial({side:T.DoubleSide,gradientMap:ramp,vertexColors:true});
   material.customProgramCacheKey=()=>'copper-review-1';
   material.onBeforeCompile=s=>{
     s.vertexShader='attribute float mineralLift; varying float wsLift;\n'+s.vertexShader.replace(
       '#include <begin_vertex>','#include <begin_vertex>\n wsLift = mineralLift;');
     s.fragmentShader='varying float wsLift;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',
       '#include <emissivemap_fragment>\n totalEmissiveRadiance += wsLift * diffuseColor.rgb;');
   };
   const cleanup=[];
   let count=0,triangles=0,shared=0;
   for(const [key,rows] of groups){
      const def=data.models[key];
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(def.p,3));
      g.setAttribute('color',new T.Uint8BufferAttribute(def.c,3,true));
      g.setAttribute('mineralLift',new T.Float32BufferAttribute(def.lift,1));
      g.computeVertexNormals();g.computeBoundingSphere();
      const m=new T.InstancedMesh(g,material,rows.length);
      m.name=def.name;m.userData.borrowed=true;
      for(const [i,row] of rows.entries()){
        m.setMatrixAt(i,new T.Matrix4().fromArray(row.matrix));
        m.setColorAt(i,new T.Color().fromArray(row.tint));
        if(row!==item.wall){count++;triangles+=def.p.length/9;}
      }
      if(rows.length>1)shared++;
      m.computeBoundingBox();m.computeBoundingSphere();
      root.add(m);
      cleanup.push(()=>{g.dispose();m.dispose();});
   }
   if(triangles!==level.stats.triangles||count!==level.stats.meshes)throw Error('Stale wall payload');
   return {root,count,triangles,shared,dispose(){
     root.removeFromParent();
     cleanup.forEach(fn=>fn());
     material.dispose();ramp.dispose();
   }};
 }
 async function preview(h,d,layer,before){
   stop();
   const ticket=serial;
   if(layer!=='L-1'||before||d.id!=='copper-slit')return;
   const bytes=new TextEncoder().encode(JSON.stringify([d]));
   const fingerprint=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)))
     .map(x=>x.toString(16).padStart(2,'0')).join('');
   const item=data.cases.find(c=>c.districtHash===fingerprint);
   if(!item||serial!==ticket)return;
   const box=document.createElement('div');
   box.id='ws-copper';
   box.dataset.seed=String(item.seed);
   box.style.cssText='position:absolute;display:flex;align-items:center;gap:6px;top:54px;left:12px;padding:6px 9px;background:#172737ed;border:1px solid #7e9d93;color:#eff7eb;border-radius:7px;z-index:12;font-size:12px';
   const title=document.createElement('span');
   title.textContent='东壁矿灯 · '+item.seed;
   box.append(title);
   let active=null,guide=null,gridVisible=false;
   const unmount=()=>{
      if(!active)return;
      active.dispose();active=null;
      if(guide){
        if(guide.children.length)h.overlay.add(...guide.children.slice());
        guide.removeFromParent();
        guide=null;
      }
      h.grid.visible=gridVisible;
      if(previous){
        h.ctrl.target.copy(previous.target);
        h.camera.position.copy(previous.eye);
        h.camera.zoom=previous.zoom;
        h.camera.updateProjectionMatrix();h.ctrl.update();
      }
      previous=null;
   };
   const draw=mode=>{
     unmount();
     if(mode==='survey'){
       Object.assign(box.dataset,{mode,count:'0',triangles:'0',shared:'0'});
       h.draw();return;
     }
     const made=meshGroup(item,mode);
     previous={target:h.ctrl.target.clone(),eye:h.camera.position.clone(),zoom:h.camera.zoom};
     active=made;
     // Native draw() explicitly re-enables direct Sprite children. Keep the
     // survey under an invisible group; preserve each original visibility bit.
     guide=new T.Group();
     guide.name='Copper review / retained survey';
     guide.visible=false;
     gridVisible=h.grid.visible;
     h.grid.visible=false;
     if(h.overlay.children.length)guide.add(...h.overlay.children.slice());
     h.overlay.add(guide);
     h.overlay.add(active.root);
     const target=new T.Vector3(0,2.46,.35).applyMatrix4(active.root.matrix);
     const pos=new T.Vector3(-.72,3.12,8.2).applyMatrix4(active.root.matrix);
     h.ctrl.target.copy(target);h.camera.position.copy(pos);
     h.camera.zoom=Math.min(48,210*h.canvas.clientWidth/(7.36*h.canvas.clientHeight));
     h.camera.updateProjectionMatrix();h.ctrl.update();h.draw();
     Object.assign(box.dataset,{mode,count:String(made.count),triangles:String(made.triangles),shared:String(made.shared)});
   };
   release=unmount;
   for(const [mode,label] of [['near','近景'],['far','远景'],['survey','返回测绘']]){
     const b=document.createElement('button');
     b.type='button';b.dataset.copper=mode;b.textContent=label;
     b.addEventListener('click',()=>draw(mode));box.append(b);
   }
   h.canvas.parentElement.append(box);
   control=box;
   draw('survey');
 }
 preview.stop=stop;
 return preview;
}
