// This runs before the original play.mjs page loads, in a fresh, offline context.
// Retain the actual functions assigned by terrain59 and tower98. Warm59 later
// wraps the router in the normal way. No source or resource response edits.
export function prepare({candidate}){
 const ui=window.__THREE_DEVTOOLS__=new EventTarget();
 const raw=window.requestAnimationFrame.bind(window);
 const w=window.__ws99={raw,real:[],candidate,chain:[]};
 window.requestAnimationFrame=fn=>{
   if(fn===w.run){w.pending=fn;return 2147483646}
   return raw(now=>{
     w.current=fn;w.stamp=now+100000; // 98's initial dt, clamped by the game's 0.1 s cap
     try{fn(w.stamp)}finally{w.current=null}
   });
 };
 ui.addEventListener('observe',ev=>{
   const r=ev.detail;if(!r.isWebGLRenderer||r.domElement.id!=='world')return;
   w.r=r;
   const reset=r.info.reset;
   r.info.reset=function(...args){
     if(!w.run&&w.current&&r.domElement.__p0Frames55){w.time=w.stamp;w.run=w.current}
     return reset.apply(this,args);
   };
   let saved=r.render;
   const desc=Object.getOwnPropertyDescriptor(r,'render');
   Object.defineProperty(r,'render',{configurable:true,enumerable:desc.enumerable,get(){return saved},set(fn){
     const src=Function.prototype.toString.call(fn);
     const kind=src.includes('.renderLists.get(')&&src.includes('.transmissive.length')?'tower98':
       src.includes('.onBeforeRender')&&src.includes('.getRenderTarget(')?'terrain59':'unknown';
     w.chain.push([kind,src.length]);
     if(kind==='terrain59')w.A=fn;
     if(kind==='tower98')w.B=fn;
     saved=fn;
     if((candidate?kind==='tower98':kind==='terrain59')&&w.A){
       function route(s,c,...args){
         if(c.isPerspectiveCamera&&s.isScene&&s.children.length>200){
           w.s=s;if(!r.getRenderTarget())w.c=c;
         }
         if(w.dispatch)return w.dispatch(s,c,...args);
         return (candidate?w.B:w.A).call(r,s,c,...args);
       }
       Object.defineProperty(r,'render',{...desc,value:route});
     }
   }});
   for(const type of ['pointerdown','pointermove','pointerup'])r.domElement.addEventListener(type,e=>{
     if(e.isTrusted&&(type!=='pointermove'||e.buttons===2))w.real.push([type,e.clientX,e.clientY,e.buttons])
   },true);
 });
}
