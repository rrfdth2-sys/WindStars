// Supplement only. Import before the unmodified package probe.
// node --import ./gpu.mjs <61-R>/probe.mjs <bundle> <fresh-dir> native 1 detail 0 2 summary
import {createRequire} from 'node:module';
import {readFileSync as read,writeFileSync as write,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join,resolve} from 'node:path';
import assert from 'node:assert/strict';
const [probe,base,out,backend,q,style,lead,laps,mode]=process.argv.slice(1);
assert.deepEqual([backend,style,lead,laps,mode],['native','detail','0','2','summary']);
assert(['1','2'].includes(q)&&!process.env.CHROMIUM_BIN&&!existsSync(out));
const sha=file=>createHash('sha256').update(read(file)).digest('hex');
const launcher=resolve(base,'play.mjs');
assert.equal(sha(probe),'b317cf11f47eae374f8ae809b76d42109082f7d9e6664eb09f2b8964f9e14fad');
assert(['7728bddf72d9c5d562b7d6821b8f2e66db957d6bd34cd013c87d54be8eafe2ef',
 'dd10abf7ddd9e5bd7f415b66179b2e4ceb68a4da68f7ab8828eb7d86581e73c5'].includes(sha(launcher)));
const {chromium}=createRequire(launcher)('./runtime/index.js');
const launch=chromium.launchPersistentContext;
const start=new Date().toISOString();
chromium.launchPersistentContext=async function(dir,opt){
 assert.equal(resolve(dir),resolve(out,'Profile'));
 assert(opt.offline&&opt.headless&&/msedge\.exe$/i.test(opt.executablePath));
 assert(!opt.args.some(s=>/angle|swiftshader|experimental/i.test(s)));
 const ctx=await launch.call(this,dir,opt);
 const close=ctx.close.bind(ctx);
 try{
  await ctx.addInitScript(()=>{
   if(location.origin!=='https://appassets.androidplatform.net')return;
   const glp=WebGL2RenderingContext.prototype,clear=glp.clear;
   const rows=[],pending=[],seen=new Set();
   let enabled=true,gl,ext,bad=0,conflict=0,incomplete=0;
   function collect(){
    if(!ext)return;
    if(gl.getParameter(ext.GPU_DISJOINT_EXT))bad++;
    for(let i=pending.length-1;i>=0;i--){
     const [id,query]=pending[i];
     if(!gl.getQueryParameter(query,gl.QUERY_RESULT_AVAILABLE))continue;
     const ns=gl.getQueryParameter(query,gl.QUERY_RESULT);
     if(!Number.isFinite(ns)||ns<=0)incomplete++;
     rows.push([id,ns]);gl.deleteQuery(query);pending.splice(i,1);
    }
   }
   glp.clear=function(...args){
    const trace=window.__turnTrace,frame=trace?.frames.at(-1);
    if(enabled&&this.canvas?.id==='world'&&frame?.ready&&frame.moves&&!seen.has(frame.i)){
     seen.add(frame.i);
     if(!gl){
      gl=this;ext=gl.getExtension('EXT_disjoint_timer_query_webgl2');
      if(ext&&gl.getParameter(ext.GPU_DISJOINT_EXT))bad++;
     }
     if(ext){
      const target=ext.TIME_ELAPSED_EXT;
      if(gl.getQuery(target,gl.CURRENT_QUERY))conflict++;
      else{
       const query=gl.createQuery();gl.beginQuery(target,query);
       // The game's synchronous frame must finish before this microtask.
       queueMicrotask(()=>{
        gl.endQuery(target);
        if(trace.frames.at(-1)!==frame||!frame.end||!frame.checked||
           !frame.passes.some(x=>x[0]==='screen')||!frame.passes.some(x=>x[0]==='mirror'))incomplete++;
        pending.push([frame.i,query]);
       });
      }
     }
    }
    return Reflect.apply(clear,this,args);
   };
   window.__takeGpu63=async()=>{
    enabled=false;glp.clear=clear;
    for(let i=0;i<15&&pending.length;i++){
     collect();
     if(pending.length)await new Promise(requestAnimationFrame);
    }
    collect();
    const canvas=document.getElementById('world'),w=canvas.getContext('webgl2');
    const e=w.getExtension('KHR_parallel_shader_compile'),s=canvas.__p0SealedRead();
    const save=JSON.parse(localStorage.getItem('windstars.u01-g-m02-unified-copy-v2.windstars.save.2'));
    const yard=JSON.parse(canvas.dataset.m02UnifiedYard);
    const forge=JSON.parse(canvas.dataset.m02RecoveredForge);
    const read=canvas.c03ReadOnly;
    return {supported:!!ext,disjoint:bad,conflict,incomplete,pending:pending.length,queried:seen.size,
     khrEnum:e?.COMPLETION_STATUS_KHR,hidden:document.hidden,lost:w.isContextLost(),
     schema:save.saveSchemaVersion,quality:save.prefs.quality,seed:save.clock.seed,
     closed:yard.receiver.closed&&yard.receiver.bufferSolid&&!yard.routeGrant&&!yard.receiver.authority,
     sealed:!s.fallback&&s.buffers.length===2&&s.buffers.every(Boolean)&&!forge.routable,
     ends:forge.endBuffers,stationary:!read.fly&&!read.air,clips:read.clips.length,bones:read.bones,
     no62:typeof canvas.__p0DockSweepRead!=='function',rows:rows.sort((a,b)=>a[0]-b[0])};
   };
  });
  ctx.close=async function(...args){
   try{
    const report=join(out,'summary.json');
    if(!existsSync(report))return;
    const d=JSON.parse(read(report)),data=await ctx.pages()[0].evaluate(()=>window.__takeGpu63());
    const result={start,end:new Date().toISOString(),summarySHA:sha(report),frameColumns:['id','elapsedNs'],...data};
    write(join(out,'gpu.json'),JSON.stringify(result)+'\n',{flag:'wx'});
    const times=new Map(data.rows);
    console.log('GPU timer',data.supported,'frames',times.size,'disjoint',data.disjoint,
     'pending',data.pending,'conflict',data.conflict,'incomplete',data.incomplete);
    console.log('moves [index, CPU, interval, GPU ms]',d.moves.map(m=>[m[0],m[8],m[7],times.get(m[2])/1e6]));
    assert(data.supported&&data.khrEnum===37297&&!data.hidden&&!data.lost&&data.schema===2&&data.quality===+q);
    assert(data.seed===73491&&data.closed&&data.sealed&&data.ends===2&&data.clips===28&&data.bones===65&&data.no62);
    assert(!data.disjoint&&!data.pending&&!data.conflict&&!data.incomplete&&times.size===data.queried);
    assert(d.moves.every(m=>times.has(m[2]))&&d.gl.failed===0&&d.guards.checked);
   }finally{await close(...args)}
  };
  return ctx;
 }catch(e){await close();throw e}
};
