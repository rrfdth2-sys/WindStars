// Drive the supplied high-quality launcher. Use only fresh isolated profiles.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {join,resolve} from 'node:path';
process.umask(0o077);
const [root,dir,tmp,task='track',size='478x237',...opts]=process.argv.slice(2);
const mode=task,pkg=resolve(root),profile=tmp;
assert(['track','pixels','stock'].includes(mode));
assert(['956x474','478x237'].includes(size));
const [width,height]=size.split('x').map(Number),viewport={width,height},cx=width===478?110:Math.round(width*.47),cy=Math.round(height*.52);
const save=(k,v)=>write(join(dir,k+'.json'),JSON.stringify(v)+'\n',{flag:'wx'});
const hash=b=>createHash('sha256').update(b).digest('hex');
const boot=join(pkg,'play.mjs'),stock='84b734187b5d1213b64965e5cae3a1ad08b603a232fc51af2a4362e9a13f90cb';
const source=read(boot,'utf8');
const app=await import(pathToFileURL(boot));
assert.equal(hash(source.replace(app.expected,stock)),'98e68d631bb61b172671c55c1fa945e51b446c9d84f1d6cc6c45906b2b49be94');
assert.equal(app.expected===stock,mode==='stock'||mode==='track'&&opts[0]==='A');
const args=['--disable-background-networking','--disable-background-timer-throttling','--disable-renderer-backgrounding',
 '--disable-audio-output','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-angle-features=enableParallelCompileAndLink'];
const {chromium}=createRequire(boot)('./runtime/index.js'),launch=chromium.launchPersistentContext;
chromium.launchPersistentContext=async function(...a){
 const ctx=await launch.apply(this,a);
 await ctx.addInitScript(({mode,url,candidate})=>{
  if(location.href!==url||top!==self)return;
  const w=window.__probe137={input:{down:0,move:0,up:0,key:0,release:0},fresh:localStorage.length===0};
  for(const [name,key] of Object.entries({pointerdown:'down',pointermove:'move',pointerup:'up',keydown:'key',keyup:'release'})){
   document.addEventListener(name,e=>{
    if(!e.isTrusted)return;
    if(name.startsWith('pointer')?(e.target?.id!=='world'||name==='pointermove'&&e.buttons!==2):e.code!=='KeyW')return;
    w.input[key]++;
    if(name==='pointerdown')w.pid=e.pointerId;
   },true);
  }
  // Discover the two existing scatter maps at startup. Never replace a game module.
  const scatter=w.maps={},put=Map.prototype.set;
  Map.prototype.set=function(k,v){
    const result=put.call(this,k,v);
    if(typeof k==='string'&&v?.isMesh&&/^-?\d+,-?\d+$/.test(k)){
      const attrs=v.geometry?.attributes;
      if(attrs?.sway&&attrs.tint&&!v.geometry.index&&v.material?.vertexShader?.includes('nearLens'))
        scatter.grass??=this;
      if(attrs?.softness&&attrs.shade&&v.geometry.index)scatter.eco??=this;
      if(scatter.grass&&scatter.eco)Map.prototype.set=put;
    }
    return result;
  };
  const tags=new WeakMap(),buffers=new WeakMap(),bound=new Map(),seenMeshes=new WeakMap();
  const counts=w.counts={bytes:0,sub:0,allocated:0,deleted:0,meadow:0,removed:0};
  const gl=WebGL2RenderingContext.prototype;
  for(const name of ['bindBuffer','deleteBuffer','bufferData','bufferSubData']){
    const raw=gl[name];
    gl[name]=function(...a){
      const result=raw.apply(this,a);
      if(this.canvas.id!=='world')return result;
      if(name==='bindBuffer')bound.set(a[0],a[1]);
      else if(name==='deleteBuffer'){
        counts.deleted++;
        const ref=buffers.get(a[0]);
        if(ref){w.tick?.del.push(ref);counts.removed+=ref.n;buffers.delete(a[0])}
      }else{
        const first=name==='bufferData',v=a[first?1:2];
        const n=typeof v==='number'?v:!v?0:(a[4]||Math.max(0,(v.length??v.byteLength)-(a[3]||0)))*(v.BYTES_PER_ELEMENT||1);
        if(first){counts.bytes+=n;counts.allocated++}else counts.sub+=n;
        const tag=tags.get(v);
        if(tag){
          if(!first||n!==v.byteLength||!bound.get(a[0]))throw Error('unexpected meadow buffer form');
          const ref={...tag,n,pass:w.pass};
          buffers.set(bound.get(a[0]),ref);counts.meadow+=n;w.tick?.uploads.push(ref);
        }
      }
      return result;
    };
  }
  w.begin137=()=>{
    if(Map.prototype.set!==put||scatter.grass?.size!==49||scatter.eco?.size!==25)
      throw Error('scatter map counts '+scatter.grass?.size+'/'+scatter.eco?.size);
    let seq=0,object=0;
    const register=(key,m)=>{
      if(seenMeshes.has(m))return seenMeshes.get(m);
      const id=++object;
      seenMeshes.set(m,id);
      for(const [attr,a] of Object.entries(m.geometry.attributes))tags.set(a.array,{key,id,attr});
      m.geometry.addEventListener('dispose',()=>w.tick?.disposed.push({key,id}));
      return id;
    };
    w.id=m=>seenMeshes.get(m);
    const map=scatter.grass,scene=map.values().next().value.parent;
    for(const [k,m] of map)register(k,m);
    const mark=k=>performance.mark('meadow137.'+w.tick.seq+'.'+k);
    w.frames=[];
    const start=()=>{
      w.tick={seq:++seq,add:[],drop:[],disposed:[],uploads:[],del:[],missing:[],asked:[],order:[],before:{...counts}};
      mark('begin');
    };
    const has=map.has,set=map.set,del=map.delete,remove=scene.remove;
    // A candidate may stage one detached mesh after the last active lookup.
    // Observe only that interval. Keep cache metadata out of the production build.
    const hooked=()=>{
      let lookup;
      Map.prototype.has=function(k){
        const yes=has.call(this,k);
        if(this!==map&&!yes&&typeof k==='string'&&/^-?\d+,-?\d+$/.test(k)){
          lookup=[this,k];mark('prepare');
        }
        return yes;
      };
      Map.prototype.set=function(k,m){
        const result=put.call(this,k,m);
        if(this!==map&&m?.isMesh&&!m.parent&&m.material===map.values().next().value.material){
          if(!seenMeshes.has(m)){
            if(!lookup||lookup[0]!==this||lookup[1]!==k)throw Error('speculative lookup');
            mark('prepared');
            w.tick.staged=[k,register(k,m)];
          }
          w.spare=this;
        }
        return result;
      };
    };

    map.has=function(key){
      if(!w.tick)start();
      const yes=has.call(this,key);
      w.tick.asked.push(key);
      if(candidate&&w.tick.asked.length===49)hooked();
      if(!yes){w.tick.missing.push(key);mark('make'+w.tick.add.length)}
      return yes;
    };
    map.set=function(key,mesh){
      if(!w.tick)return set.call(this,key,mesh);
      mark('made'+w.tick.add.length);
      const hit=seenMeshes.has(mesh);
      w.tick.add.push({key,id:register(key,mesh),hit,count:mesh.geometry.attributes.position.count});
      return set.call(this,key,mesh);
    };
    scene.remove=function(...objs){
      if(w.tick&&seenMeshes.has(objs[0]))mark('drop'+w.tick.drop.length);
      return remove.apply(this,objs);
    };
    map.delete=function(key){
      const m=this.get(key),id=seenMeshes.get(m),result=del.call(this,key);
      if(w.tick){mark('gone'+w.tick.drop.length);w.tick.drop.push({key,id})}
      return result;
    };
    const r=w.r,render=r.render;
    r.render=function(scene,cam,...rest){
      if(!w.tick)return render.call(this,scene,cam,...rest);
      const t=w.tick,lane=cam.isOrthographicCamera?'grade':r.getRenderTarget()?'mirror':'main';
      if(!t.order.length){
        if(candidate){
          Map.prototype.set=put;Map.prototype.has=has;
          t.spare=[...(w.spare??[])].map(([k,m])=>[k,seenMeshes.get(m),m.geometry.attributes.position.count,!!m.parent]);
        }
        mark('render');
      }
      t.order.push(lane);w.pass=lane;
      if(lane==='main'){
        t.yaw=cam.rotation.y;t.pitch=cam.rotation.x;t.cam=cam.position.toArray();
        t.keys=[...map.keys()];t.eco=[...scatter.eco.keys()];
        t.ranges=[...map].map(([k,m])=>[k,m.geometry.drawRange.count,m.geometry.attributes.position.count,seenMeshes.get(m)]);
      }
      const d=r.info.render.calls,n=r.info.render.triangles;
      const answer=render.call(this,scene,cam,...rest);
      mark(lane);w.pass=null;
      t[lane]=[r.info.render.calls-d,r.info.render.triangles-n];
      if(lane==='grade'){
        t.after={...counts};w.frames.push(t);w.tick=null;
      }
      return answer;
    };
    return {grass:map.size,eco:scatter.eco.size,counts:{...counts}};
  };


  const ui=window.__THREE_DEVTOOLS__=new EventTarget();
  ui.addEventListener('observe',event=>{
    const o=event.detail;
    if(o.isWebGLRenderer&&o.domElement.id==='world')w.r=o;

  });
 }, {mode,url:app.entry,candidate:mode==='track'&&opts[0]==='B'});
 return ctx;
};
const {page,ctx,errors,seen,fresh}=await app.openWorld({high:true,test:{directory:profile,browser:process.env.CHROMIUM_BIN,viewport,args}});
chromium.launchPersistentContext=launch;
const metadata={browser:ctx.browser().version(),web:app.expected,launcher:hash(source),size:[width,height],mode};
try{
 assert(fresh&&app.entry===page.url()&&seen.has('liora.glb')&&seen.has('scenery.glb'));
 page.on('console',m=>{if(m.text().startsWith('137 '))console.log(m.text())});
 const init=await page.evaluate(async()=>{
   const w=window.__probe137;

   const $=id=>document.getElementById(id),next=()=>new Promise(requestAnimationFrame);
   $('settings').click();
   if(!document.querySelector('dialog').open||$('quality').selectedIndex!==2)throw Error('high menu');
   for(const key of ['adaptive','flow'])if($(key).checked)$(key).click();
   $('sun').value='9.10';$('sun').dispatchEvent(new Event('input',{bubbles:true}));
   $('weather').selectedIndex=0;$('weather').dispatchEvent(new Event('change',{bubbles:true}));
   $('close').click();
   await next();await next();
   const r=w.r,c=$('world'),gl=c.getContext('webgl2'),ext=gl.getExtension('WEBGL_debug_renderer_info');
   const p=c.c03ReadOnly,s=c.__p0SealedRead(),g=c.__p0Guard53(),t=JSON.parse(c.dataset.m02TideShaft),f=JSON.parse(c.dataset.m02RecoveredForge);
   w.read=()=>{
     const a=c.__p0Frames55().at(-1),p=c.c03ReadOnly,s=c.__p0SealedRead(),g=c.__p0Guard53(),y=JSON.parse(c.dataset.m02UnifiedYard);
     const wat=[$('quality').selectedIndex,!$('adaptive').checked,!$('flow').checked,+$('sun').value,$('weather').selectedIndex,$('shake').checked,$('blur').checked];
     return {f:Object.fromEntries('serial draw tri steps solverCalls ownerSteps active pins fallback frame render sim fixed raf programs colliders'.split(' ').map(k=>[k,a[k]])),
       at:[...p.p],ground:p.grounded,input:{...w.input},size:[c.width,c.height],settings:wat,
       safe:s.buffers.length===2&&s.buffers.every(Boolean)&&s.total===7784&&g.vehicles===5&&g.lifts===2&&!s.fallback&&!g.fallbacks&&
         y.receiver.closed&&!y.receiver.authority&&y.receiver.bufferSolid&&y.receiver.bufferEnabled};
   };
   return {offline:!navigator.onLine,world:$('name').textContent,fresh:w.fresh,debug:!!window.debug,bodies:p.bodies,colliders:p.colliders,
    gpu:gl.getParameter(ext?ext.UNMASKED_RENDERER_WEBGL:gl.RENDERER),sample:gl.getParameter(gl.SAMPLES),depth:gl.getParameter(gl.DEPTH_BITS),
    bone:p.bones,clips:p.clips.length,active:s.active,total:s.total,buffers:s.buffers,vehicles:g.vehicles,lifts:g.lifts,prevented:t.noPublicRouting,
    cap:t.closedPort,routable:f.routable,switches:f.endBuffers,layer:$('en').textContent,dpr:devicePixelRatio,renderer:!!r,state:w.read()};
 });
 metadata.init=init;save('init',metadata);console.log('137 spawn',JSON.stringify(metadata));
 assert(init.sample===4&&init.depth===24&&/SwiftShader/i.test(init.gpu));
 assert(init.offline&&init.fresh&&!init.debug&&init.state.ground&&init.renderer&&init.dpr===1);
 assert.deepEqual(init.state.size,metadata.size);assert.deepEqual(init.state.settings.slice(0,5),[2,true,true,9.1,0]);
 assert(init.clips===28&&init.bone===65&&init.total===7784&&init.buffers.every(Boolean)&&init.buffers.length===2);
 assert(init.prevented&&!init.routable&&init.switches>=2&&init.cap==='m02.ridge-link.run.end'&&init.vehicles===5&&init.lifts===2);
 assert(init.state.at.every(Number.isFinite)&&init.layer.includes('L0')&&init.state.safe);
 assert.deepEqual(errors,[]);
 const drive=await import('./'+mode+'.mjs');
 const pick=await page.evaluate(({cx,cy})=>{
   for(const y of [cy,cy-24,cy+18,cy-40,cy-60])
     for(const x of [cx,cx+35,cx+55,cx-25])
       if(x+294<innerWidth&&document.elementFromPoint(x,y)?.id==='world')return {cx:x,cy:y};
   throw Error('no canvas pointer origin');
 },{cx,cy});
 save('origin',pick);
 await drive.run({ctx,page,...pick,width,height,save,metadata,opts,dir});
 const end=await page.evaluate(()=>{
   const w=window.__probe137,gl=w.r.getContext();
   return {state:w.read(),lost:gl.isContextLost(),error:gl.getError()};
 });
 console.log('137 complete',mode,JSON.stringify(end.state.input));assert(!end.lost&&!end.error);assert.deepEqual(errors,[]);
 save('end',{...metadata,end,errors,seen:seen.size});
}finally{await ctx.close()}
