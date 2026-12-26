// Test context only. Observe Three's own scene notifications, without changing
// application sources, the animation clock, camera, input or rail service.
export function observe({origin,original,sign,arc,contactStrip}) {
  if(location.origin!==origin||sessionStorage.getItem("m03-seeded"))return;
  for(const [k,v] of Object.entries(original))localStorage.setItem(k,v);
  sessionStorage.setItem("m03-seeded","1");
  let current,inspect=false,frames=0;
  const track=[],events=[],seam=[];
  let prior=null,following=false;
  // In the optional S12 walk retain rendered contact frames, not simulated
  // poses. Readbacks are synchronous and may affect wall time; no clock hook.
  const supportFrame=(r,c,d)=>{
    if(!contactStrip||seam.length>=16||d.m02AvatarCollider!=='true'||d.m02RidePhase!=='walk')return;
    const xyz=d.m02Player.split(',').map(Number),grounded=d.m02Feet==='true';
    const inRange=Math.abs(xyz[0]+91.75)<.25&&Math.abs(xyz[2]+198.24)<.13;
    if(!following&&!inRange)return;
    const frame=()=>({frame:frames,xyz,grounded,pose:camera(c),image:r.domElement.toDataURL('image/png')});
    if(!grounded&&inRange){
      if(prior&&seam.at(-1)?.frame!==prior.frame)seam.push(prior);
      prior=null;seam.push(frame());following=true;
    }else if(following&&grounded){
      prior=frame();seam.push(prior);following=false;
    }else if(inRange&&grounded&&(!prior||Math.abs(xyz[0]-prior.xyz[0])>.002)){
      prior=frame();
    }
  };
  for(const type of ['pointerdown','pointerup','pointermove','pointercancel']){
    document.addEventListener(type,e=>events.push([frames,e.type,e.isTrusted,e.pointerType,e.target.closest?.('#stick')?'stick':e.target.closest?.('[data-m02]')?.dataset.m02??e.target.id,e.clientX,e.clientY]),true);
  }
  const tools=globalThis.__THREE_DEVTOOLS__=new EventTarget();
  tools.addEventListener('observe',e=>{
    const scene=e.detail;if(!scene.isScene)return;
    const previous=scene.onAfterRender;
    scene.onAfterRender=function(r,s,c){
      previous.apply(this,arguments);
      if(inspect||r.getRenderTarget()||!c.isPerspectiveCamera||r.domElement.id!=='world')return;
      const d=r.domElement.dataset;
      if(!d.m02DualTrains)return;
      current={r,s,c};frames++;
      const asset=name=>JSON.parse(d[name]??'null'),jade=asset('m02JadeMirror'),
        shaft=asset('m02TideShaft'),yard=asset('m02UnifiedYard'),forge=asset('m02RecoveredForge');
      track.push([frames,performance.now(),d.m02Player,d.m02Feet==='true',d.m02AvatarCollider==='true',
        d.m02DualActive,d.m02RidePhase,d.m02RideRevision,d.m03SilverTrailheadLod,d.m03MirrorNorthLod,
        d.m02DualTrains,r.info.render.calls,r.info.render.triangles,
        d.m02CanBoard==='true',[jade?.held,jade?.authorized,shaft?.noPublicRouting,yard?.routeGrant,
          forge?.regions,forge?.endBuffers,forge?.routable,forge?.owners]]);
      supportFrame(r,c,d);
    };
  });
  const camera=c=>({xyz:c.position.toArray(),direction:c.getWorldDirection(c.position.clone()).toArray(),fov:c.fov,aspect:c.aspect});
  const status=()=>{
    const canvas=document.querySelector('#world'),d=canvas?.dataset??{},j=n=>JSON.parse(d[n]??'null');
    return {frame:frames,stick:document.querySelector('#stick')?.firstElementChild?.style?.transform,ready:document.body?.dataset.ready==='1',loading:document.querySelector('#loading')?.textContent,
      view:current&&camera(current.c),p:d.m02Player?.split(',').map(Number),ground:d.m02Feet==='true',
      capsule:d.m02AvatarCollider==='true',board:d.m02CanBoard==='true',station:d.m02Station,cart:d.m02Cart,
      owner:d.m02DualActive,phase:d.m02RidePhase,rev:+d.m02RideRevision,v:+d.m02Speed,s:+d.m02RailS,
      trains:j('m02DualTrains'),held:j('m02JadeMirror')?.held,authorized:j('m02JadeMirror')?.authorized,
      sealed:j('m02RecoveredForge'),shaft:j('m02TideShaft')?.noPublicRouting,grant:j('m02UnifiedYard')?.routeGrant,
      a:j('m03SilverTrailhead')?.status,b:j('m03MirrorNorth')?.status,
      lod:[d.m03SilverTrailheadLod,d.m03MirrorNorthLod],swim:document.querySelector('#run')?.textContent==='潜水'};
  };
  // One synchronous redraw with ONLY the chosen landmark hidden, then restore
  // and draw again. Read the unmodified game frame before either redraw.
  function capture(which) {
    const {r,s,c}=current,canvas=r.domElement;
    const original=canvas.toDataURL('image/png'),pose=camera(c),state=status();
    const size=[canvas.width,canvas.height],gl=r.getContext();
    const ext=gl.getExtension('WEBGL_debug_renderer_info');
    const backend=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER);
    const live={calls:r.info.render.calls,triangles:r.info.render.triangles};
    if(!which)return {state,pose,size,backend,live,images:{original}};
    const node=s.getObjectByName(which==='silver'?sign:arc);
    if(!node?.visible)throw Error('landmark unavailable: '+which);
    const before=node.visible;
    const pixels=()=>{
      const a=new Uint8Array(canvas.width*canvas.height*4);
      gl.readPixels(0,0,canvas.width,canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,a);return a;
    };
    const diff=(a,b)=>{
      let changed=0,strong=0,absolute=0,loX=size[0],loY=size[1],hiX=-1,hiY=-1;
      for(let i=0;i<a.length;i+=4){
        const e=Math.max(Math.abs(a[i]-b[i]),Math.abs(a[i+1]-b[i+1]),Math.abs(a[i+2]-b[i+2]));
        if(!e)continue;
        changed++;absolute+=e;if(e>12)strong++;
        const x=(i/4)%size[0],y=size[1]-1-Math.floor(i/(4*size[0]));
        loX=Math.min(loX,x);hiX=Math.max(hiX,x);loY=Math.min(loY,y);hiY=Math.max(hiY,y);
      }
      return {changed,strong,absolute,bounds:changed?[loX,loY,hiX,hiY]:null};
    };
    const submissions=[],restore=[];
    const draw=visible=>{
      node.visible=visible;
      const a={...r.info.render};r.render(s,c);const b={...r.info.render};
      return {calls:r.info.autoReset?b.calls:b.calls-a.calls,triangles:r.info.autoReset?b.triangles:b.triangles-a.triangles};
    };
    inspect=true;
    try{
      const a=pixels(),off=draw(false),b=pixels(),hidden=canvas.toDataURL('image/png');
      // Count the restored marker's actual material submissions. A water
      // target, if present, is reported separately from the visible pass.
      node.traverse(mesh=>{
        if(!mesh.isMesh)return;
        const old=mesh.onAfterRender,own=Object.hasOwn(mesh,'onAfterRender');
        restore.push(()=>{if(own)mesh.onAfterRender=old;else delete mesh.onAfterRender});
        mesh.onAfterRender=function(renderer,scene,camera,geometry,material,group){
          old.apply(this,arguments);
          const instances=mesh.isInstancedMesh?mesh.count:1;
          const total=geometry.index?.count??geometry.attributes.position.count;
          const count=Math.min(group?.count??Infinity,geometry.drawRange.count,total);
          submissions.push({part:mesh.name,pass:renderer.getRenderTarget()?'target':camera===c?'main':'other',
            material:material.type,instances,triangles:instances*count/3});
        };
      });
      const on=draw(true),z=pixels(),restored=canvas.toDataURL('image/png');
      return {state,pose,size,backend,live,off,on,submissions,change:diff(z,b),replay:diff(z,a),
        samePose:JSON.stringify(pose)===JSON.stringify(camera(c)),images:{original,hidden,restored}};
    }finally{for(const undo of restore)undo();node.visible=before;inspect=false;}
  }
  globalThis.m03Probe={status,capture,read:()=>({track,events}),seam:()=>seam};
}
