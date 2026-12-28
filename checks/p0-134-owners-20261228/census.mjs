import assert from 'node:assert/strict';
export async function run({page,cx,cy,save,metadata}){
 const init=await page.evaluate(async()=>{
   const w=window.__probe134,next=()=>new Promise(requestAnimationFrame);
   for(let i=0;i<15&&w.r.domElement.__p0Warm59?.().state==='active';i++)await next();
   return {...w.setup134(),warm:w.r.domElement.__p0Warm59?.()};
 });
 console.log('134 ready',JSON.stringify(init));save('ready',init);assert(init.found>0);
 const rows=[],check=row=>{
   const f=row.state.f;
   assert.deepEqual(row.order,['mirror','main','grade']);
   assert(row.state.safe&&f.steps===f.solverCalls&&f.pins&&!f.fallback&&f.draw===row.draws);
   assert.deepEqual(row.state.size,metadata.size);
   assert.deepEqual(row.state.settings,metadata.init.state.settings);
   const total=k=>row.events.filter(e=>e.kind===k).reduce((a,b)=>a+b.n,0);
   console.log('134 sample',row.index,row.x,f.serial,row.draws,total('new'),total('sub'),row.copies.reduce((a,b)=>a+b[4],0));
   save('row-'+row.index,row);rows.push(row);
 };
 check(await page.evaluate(async()=>{
   const w=window.__probe134;w.begin134(0,0);await new Promise(requestAnimationFrame);return w.end134();
 }));
 let receive;
 await page.exposeFunction('__received134',data=>receive(data));
 await page.mouse.move(cx,cy);await page.mouse.down({button:'right'});
 const points=[49,98,147,196,245,294,245,147,49,0];
 try{
   await page.evaluate(({points,cx})=>{
     let i=0;const w=window.__probe134;
     function trigger(e){
       if(!e.isTrusted||e.buttons!==2||e.target.id!=='world'||e.clientX!==cx+points[i])return;
       document.removeEventListener('pointermove',trigger,true);
       w.begin134(points[i],i+1);
       requestAnimationFrame(()=>{
         const data=w.end134();data.trusted=e.isTrusted;
         if(++i<points.length)document.addEventListener('pointermove',trigger,true);
         window.__received134(data);
       });
     }
     document.addEventListener('pointermove',trigger,true);
   },{points,cx});
   for(const x of points){
     const data=new Promise(res=>{receive=res});await page.mouse.move(cx+x,cy);
     let timer;
     try{
       const row=await Promise.race([data,new Promise((_,reject)=>timer=setTimeout(()=>reject(Error('input timeout')),40000))]);
       assert(row.trusted&&row.x===x&&row.index===rows.length);check(row);
     }finally{clearTimeout(timer)}
   }
 }finally{
    save('owners',await page.evaluate(()=>window.__probe134.dump134()));
    await page.mouse.up({button:'right'});
 }
 save('span',await page.evaluate(()=>window.__probe134.r.domElement.__p0Frames55().map(f=>[f.serial,f.steps,f.raf,f.solverCalls])));
}
