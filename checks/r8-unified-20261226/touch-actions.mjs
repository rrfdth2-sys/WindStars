// A passive hit-test plus trusted Chromium input. No change to the page or its handlers.
import assert from 'node:assert/strict';
const landscape={960:540,640:360};
export function makeProbes({page,cdp,record,mark,state,wait,inspect}){
 const pad=['attack','E','Q','R','F','dodge','jump','run','stick'];
 const issues=[];
 const insist=(ok,label)=>{if(!ok)issues.push(label)};
 async function size(width){
   const height=landscape[width];assert(height);
   await page.setViewportSize({width,height});
   await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(1)))));
 }
 async function grid(phase,width){
   await size(width);
   const rects=await page.evaluate(({pad,phase})=>{
     const panels=document.querySelectorAll('#m02-unified-yard-controls'),panel=panels[0];
     const box=e=>{const {x,y,width:w,height:h}=e.getBoundingClientRect();return [x,y,w,h]};
     const p=box(panel),items={},errors=[];
     const ids=[...pad,'settings','photo','clock','map'];
     const owners=ids.map(k=>document.getElementById(k));
     for(const e of [...owners,...panel.querySelectorAll('button')]){
       const id=e.dataset.yard||e.id;
       if(!e.getClientRects().length||getComputedStyle(e).visibility==='hidden')continue;
       const b=box(e),[x,y,w,h]=b,cx=x+w/2,cy=y+h/2;
       const self=(u,v)=>e.contains(document.elementFromPoint(u,v));
       const points=[[cx,cy],[x+4,cy],[x+w-4,cy],[cx,y+4],[cx,y+h-4]];
       const clear=points.filter(l=>self(...l)).length;
       // Match C03's one-pixel inset disk. Include disabled neighbors.
       const r=Math.min(w,h)/2-1;
       let pixels=0,owned=0;
       for(let u=Math.ceil(cx-r);u<=cx+r;u++)for(let v=Math.ceil(cy-r);v<=cy+r;v++){
         if((u-cx)**2+(v-cy)**2>r*r)continue;
         pixels++;if(self(u,v))owned++;
       }
       const intersects=(a,c)=>a[0]<c[0]+c[2]&&c[0]<a[0]+a[2]&&a[1]<c[1]+c[3]&&c[1]<a[1]+a[3];
       const yard=!!e.dataset.yard;
       if(x<0||y<0||x+w>innerWidth+.1||y+h>innerHeight+.1)errors.push(id+' outside');
       if(yard&&(w<44||h<44))errors.push(id+' small');
       if(!yard&&intersects(p,b))errors.push(id+' overlaps');
       if(!self(cx,cy)||pixels===0||owned!==pixels||yard&&clear!==5)errors.push(id+' covered');
       items[id]=[x,y,w,h,yard?+!e.disabled:null,owned,pixels,clear];
     }
     return {phase,size:[innerWidth,innerHeight,devicePixelRatio],count:panels.length,panel:p,variant:panel.className,
       grid:getComputedStyle(panel).display==='grid',clipped:panel.scrollHeight>panel.clientHeight+1||panel.scrollWidth>panel.clientWidth+1,
       coarse:matchMedia('(pointer:coarse)').matches,items,errors};
   },{pad,phase});
   mark('touch-grid',rects);
   const choice=phase==='choice';
   assert(rects.coarse&&rects.size[0]===width&&rects.size[1]===landscape[width]);
   assert.equal(rects.count,1);
   assert.equal(rects.variant,choice?'':'m02-coach-panel');
   assert.equal(rects.grid,choice);
   insist(!rects.clipped,phase+' '+width+' panel overflow');
   for(const e of rects.errors)issues.push(phase+' '+width+' '+e);
   if(phase!=='seat')assert(pad.every(k=>rects.items[k]));
   return rects.items;
 }
 async function press(items,key,side,action,label){
   const [x,y,w,h,enabled]=items[key],cx=x+w/2,cy=y+h/2;
   const [u,v]=({left:[x+4,cy],right:[x+w-4,cy],top:[cx,y+4],bottom:[cx,y+h-4],center:[cx,cy]})[side];
   const start=await page.evaluate(()=>window.coachInputs.length);
   const send=type=>cdp.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:type==='Start'?[{x:u,y:v,id:7}]:[]});
   let charge=0;
   await send('Start');
   try{
     if(action==='charge'){
       const t=await page.waitForFunction(()=>{
         const a=document.querySelector('#world').c03ReadOnly;
         return a.charge>0&&a.anim==='charge'&&a.charge;
       },null,{timeout:180000});
       charge=await t.jsonValue();await t.dispose();
     }
   }finally{await send(action==='disabled'||action==='activate'?'End':'Cancel')}
   const receipt=await page.evaluate(s=>window.coachInputs.slice(s).map(e=>[e.kind,e.control,e.trusted,e.x,e.y]),start);
   mark('touch-point',{label,key,side,action,point:[u,v],enabled,receipt,charge});
   assert(receipt.length>0&&receipt.every(t=>t[2]),key+' untrusted input');
   assert.deepEqual(receipt.filter(t=>t[0]==='pointerdown').map(t=>t[1]),[key],key+' redirected');
   assert.deepEqual(receipt.filter(t=>t[0]==='click').map(t=>t[1]),action==='activate'?[key]:[],key+' activation');
   if(action==='disabled')assert.equal(enabled,0);
   if(action==='activate')assert.equal(enabled,1);
   if(action==='charge'){
     assert(charge>0);
     const quiet=await wait('after charge',a=>a.anim==='idle'&&a.ground&&!a.busy&&a.yard?.grounded,240000);
     inspect(quiet);
   }
 }
 async function choice(width){
   const items=await grid('choice',width),at='choice-'+width;
   assert(items.passenger[4]&&items.call[4]&&!items.retract[4]&&!items.deploy[4]);
   await press(items,'attack','center','charge',at);
   await press(items,'retract','center','disabled',at);
   await press(items,'retract','left','disabled',at);
   await press(items,'retract','right','disabled',at);
   await press(items,'deploy','right','disabled',at);
   await press(items,'call','right','cancel',at);
   if(width===960)await press(items,'passenger','right','cancel',at);
   const p=await state();inspect(p);
   assert(p.yard.grounded&&p.yard.dock.open===false&&!p.q&&!p.busy&&!p.yard.mine.moving);
   mark('idle-station',{width,steps:p.p0.steps,active:p.p0.active,passenger:p.yard.passenger.id,stopped:!p.yard.mine.moving});
   return items;
 }
 const finish=()=>{record.layoutIssues=issues;mark('audit',{issues});assert.deepEqual(issues,[])};
 return {grid,press,choice,finish};
}
