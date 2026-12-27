// Repeatable observer for a fresh, isolated profile only. No editing of Web responses.
// Keep real trusted input and the game callback. Hold only that callback between samples.
export function prepare(){
 const raw=window.requestAnimationFrame.bind(window),ui=window.__THREE_DEVTOOLS__=new EventTarget();
 const w=window.__ws96={raw,real:[]};
 window.requestAnimationFrame=fn=>{
   if(fn===w.run){w.pending=fn;return 2147483646}
   return raw(now=>{
     w.current=fn;w.stamp=now+100000;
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
   const render=r.render;
   r.render=function(s,c,...args){
     if(c.isPerspectiveCamera&&s.isScene&&s.children.length>200){
       w.scene=s;
       if(r.getRenderTarget())w.mirror=r.getRenderTarget();else w.camera=c;
     }
     return render.call(this,s,c,...args);
   };
   for(const type of ['pointerdown','pointermove','pointerup'])r.domElement.addEventListener(type,e=>{
     if(e.isTrusted&&(type!=='pointermove'||e.buttons===2))w.real.push([type,e.clientX,e.clientY,e.buttons])
   },true);
   for(const k of ['keydown','keyup'])window.addEventListener(k,e=>{
     if(e.isTrusted)w.real.push([k,e.code])
   },true);
 });
}
