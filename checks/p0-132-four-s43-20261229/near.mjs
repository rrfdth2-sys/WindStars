// Supplement only. Extra mirror-sized renders after the real inputs and
// buffer inventory. Use a cloned camera, no player or simulation changes.
export async function inspect(page,save){
  const result=await page.evaluate(async()=>{
    const w=window.__p132Four,r=w.r,g=r.getContext(),ctrl=r.__p132FourS43;
    const render=r.render,direct=r.renderBufferDirect,initial=ctrl.active;
    const check=(ok,msg)=>{if(!ok)throw Error(msg)};
    const next=()=>new Promise(requestAnimationFrame);
    const queries=[],shots=[],hashes=[];
    let error=null,done=false;
    function diff(a,b){
      let count=0,max=0,over1=0,components=0,sum=0;
      for(let i=0;i<a.length;i+=4){
        let peak=0;
        for(let j=i;j<i+4;j++){
          const n=Math.abs(a[j]-b[j]);
          if(n){components++;sum+=n;peak=Math.max(peak,n)}
        }
        if(peak){count++;max=Math.max(max,peak);over1+=+(peak>1)}
      }
      return {count,max,over1,components,sum};
    }
    function extras(scene,cam,orig){
      const root=scene.children.find(o=>o.name==='m02.return.foothill.s43.turnout');
      const source=root.children.filter(o=>o.userData.p132FourStrip);
      const sun=scene.children.find(o=>o.isDirectionalLight&&o.castShadow),history=sun.shadow.map;
      check(source.length===786&&!r.shadowMap.autoUpdate&&!scene.getObjectByName('s4/lake-and-river').visible,'aux state');
      check(orig.width===768&&orig.height===480&&cam.layers.mask===1&&cam.isPerspectiveCamera,'aux camera');
      const c=cam.clone(),target=orig.clone(),bounds=cam.position.clone().setScalar(Infinity),top=cam.position.clone().setScalar(-Infinity);
      const v=cam.position.clone();
      for(const o of source){v.setFromMatrixPosition(o.matrixWorld);bounds.min(v);top.max(v)}
      const center=bounds.lerp(top,.5);
      try{
        r.setRenderTarget(target);
        for(const [radius,rise,turn] of [[9,6,7],[12,9,21],[4,2,7]]){
          const angle=turn*Math.PI/12;
          c.position.copy(center).add(v.set(radius*Math.cos(angle),rise,radius*Math.sin(angle)));
          c.lookAt(center);c.updateMatrixWorld();
          const views=[],pixels=[];
          for(const side of 'ABA'){
            ctrl.active=side==='B';
            const info=r.info.render,a=info.calls,b=info.triangles;
            const view={side,submitted:0,fixed:0,queries:0,passed:0};
            r.renderBufferDirect=function(c,s,geo,mat,o,group){
              const batch=o.name.startsWith('p132-four/');
              const query=batch?g.createQuery():null;
              if(query)g.beginQuery(g.ANY_SAMPLES_PASSED,query);
              const n=info.calls;
              try{return direct.apply(this,arguments)}
              finally{
                if(query){g.endQuery(g.ANY_SAMPLES_PASSED);queries.push([query,view]);view.queries++}
                if(info.calls>n){
                  if(batch){view.submitted++;view.fixed+=o.count}
                  if(o.userData.p132FourStrip)view.fixed++;
                }
              }
            };
            try{render.call(r,scene,c)}finally{r.renderBufferDirect=direct}
            view.calls=info.calls-a;view.tri=info.triangles-b;view.stats={...ctrl.mirror};
            check(history===sun.shadow.map&&!r.shadowMap.autoUpdate&&r.getRenderTarget()===target,'aux history');
            const bytes=new Uint8Array(768*480*4);
            r.readRenderTargetPixels(target,0,0,768,480,bytes);
            check(g.getError()===g.NO_ERROR,'aux readback');
            hashes.push(crypto.subtle.digest('SHA-256',bytes).then(buf=>{
              view.hash=Array.from(new Uint8Array(buf),v=>v.toString(16).padStart(2,'0')).join('');
            }));
            views.push(view);pixels.push(bytes);
          }
          shots.push({radius,rise,turn,views,diff:{A0B1:diff(pixels[0],pixels[1]),A0A2:diff(pixels[0],pixels[2]),B1A2:diff(pixels[1],pixels[2])}});
        }
      }finally{
        ctrl.active=initial;r.setRenderTarget(orig);target.dispose();
      }
    }
    await next();
    const start=w.read();
    try{
      r.render=function(scene,cam,...rest){
        const rt=this.getRenderTarget();
        if(!done&&rt&&cam.isPerspectiveCamera){
          done=true;r.render=render;
          try{extras(scene,cam,rt)}catch(e){error=String(e.stack||e)}
        }
        return render.call(this,scene,cam,...rest);
      };
      await next();r.render=render;
      if(error)throw Error(error);
      check(done&&shots.length===3,'aux missing');
      await Promise.all(hashes);
      for(let j=0;j<5&&queries.some(([q])=>!g.getQueryParameter(q,g.QUERY_RESULT_AVAILABLE));j++)await next();
      for(const [q,v]of queries){
        if(g.getQueryParameter(q,g.QUERY_RESULT_AVAILABLE))v.passed+=+g.getQueryParameter(q,g.QUERY_RESULT);
        else v.unresolved=(v.unresolved||0)+1;
      }
      check(g.getError()===g.NO_ERROR&&r.renderBufferDirect===direct&&r.render===render&&initial===ctrl.active,'aux cleanup');
      return {start,end:w.read(),shots};
    }finally{
      r.render=render;r.renderBufferDirect=direct;ctrl.active=initial;
      for(const [q]of queries)g.deleteQuery(q);
    }
  });
  save('near',result);
  for(const a of result.shots)console.log('Four auxiliary',a.radius,JSON.stringify(a.views.map(v=>[v.fixed,v.submitted,v.passed,v.stats.reason])),JSON.stringify(a.diff));
}
