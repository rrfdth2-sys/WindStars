// Circular thumb control matching the main game's relative X/forward-Y scheme.
// One captured finger owns the stick; releasing or cancelling zeros both axes.
export function bindRailStick(root:HTMLElement) {
  const thumb=root.querySelector<HTMLElement>("i")!;
  let owner:number|null=null,x=0,y=0;
  function clear(){
    const previous=owner;owner=null;x=y=0;
    thumb.style.transform="";
    if(previous!==null&&root.hasPointerCapture(previous))root.releasePointerCapture(previous);
  }
  function move(e:PointerEvent){
    if(owner!==e.pointerId)return;
    const b=root.getBoundingClientRect(), dx=e.clientX-b.left-b.width/2,dy=e.clientY-b.top-b.height/2;
    const radial=Math.hypot(dx,dy),radius=b.width*.355,m=Math.min(1,radial/radius),dead=.13;
    const a=m<=dead?0:(m-dead)/(1-dead);
    x=radial?dx/radial*a:0;y=radial?-dy/radial*a:0;
    const k=radial>radius?radius/radial:1;
    thumb.style.transform="translate("+dx*k+"px,"+dy*k+"px)";
  }
  root.addEventListener("pointerdown",e=>{
    if(root.hidden||owner!==null||e.button!==0)return;
    owner=e.pointerId;root.setPointerCapture(owner);e.preventDefault();move(e);
  });
  root.addEventListener("pointermove",move);
  for(const type of ["pointerup","pointercancel","lostpointercapture"] as const)
    root.addEventListener(type,e=>{if(e.pointerId===owner)clear();});
  return {clear, axes:()=>({x,y})};
}
