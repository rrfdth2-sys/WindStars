// Independent P0-59 experiment. Dispatch only the observed surface variants.
// r180 compile() returns after link submission. Its normal first use still
// performs every diagnostic and the usual uniform/attribute discovery.
import * as T from "three";

export function queueSurface59(r:T.WebGLRenderer,scene:T.Scene,main:T.PerspectiveCamera){
  const raw=r.render,seen=new Set<T.Material>(),list=new T.Group();
  for(const root of scene.children){
    const k=root.name;
    if(!/^(cc0\/Prop_(Vine1|Wagon)\/|dev\.lot\.cw-loft$|creekwind\/cw-crop-plant-north-|cw-store\/dry-spur$|cw-ring-shared-court$|windstars\.base\.hearth$)/.test(k))continue;
    root.traverseVisible(o=>{
      if(!(o instanceof T.Mesh)||o.children.length||Array.isArray(o.material)||seen.size>=24)return;
      const m=o.material as T.Material;
      if(seen.has(m)||!m.visible)return;
      if(k==="windstars.base.hearth"){
        if(m.type!=="MeshBasicMaterial"||!m.transparent)return;
      }else{
        if(m.type!=="MeshStandardMaterial")return;
        if(k.startsWith("cw-")?!m.transparent:
          !/^(MI_Vine|MI_WoodTrim_Wear|mat_glass_window|mat_plaster_wall|mat_crop_leaf_young)$/.test(m.name))return;
      }
      // Lookup only. Group.add() would detach the source leaf from the world.
      seen.add(m);list.children.push(o);
    });
  }
  let done=false,reflected=false;
  function restore(){if(r.render===wrapper)r.render=raw;done=true;list.children.length=0;seen.clear()}
  function wrapper(this:T.WebGLRenderer,s:T.Object3D,c:T.Camera){
    raw.call(this,s,c);
    if(done||s!==scene||r.xr.enabled||!r.debug.checkShaderErrors)return;
    const target=r.getRenderTarget(),screen=c===main&&target===null;
    const reflection=c!==main&&!!target&&!r.shadowMap.autoUpdate&&c.layers.mask===1;
    if(!screen&&(!reflection||reflected))return;
    if(reflection)reflected=true;
    try{
      if(list.children.length)r.compile(list,c,scene);
    }finally{if(screen)restore()}
  }
  r.render=wrapper;
  return restore;
}
