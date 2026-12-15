import * as T from "three";
import { sampleFoot } from "../cartography/ravine-habitat";
import { ravineGeology } from "../cartography/ravine-geology";

type Ground = (x:number,z:number)=>number;
type Options = {
  high:Ground; river:(x:number)=>number;
  dry:Ground; reserved:(x:number,z:number,pad:number)=>boolean;
};
export type WallTuft = {x:number,z:number,y:number,rock:number,foot:number,side:number,patch:number,seed:number};
const hash=(i:number)=>(((Math.imul(i^0x6c9ab518,1664525)+1013904223)>>>0)^
  (Math.imul(i^(i>>>12),0x85ebca6b)>>>0))>>>0;
export function wallRoots(o:Options):WallTuft[]{
  const out:WallTuft[]=[];
  const centers:{x:number,z:number}[]=[];
  let seed=0x4cb43c8d;
  const rnd=()=>((seed=hash(seed))/4294967296);
  function spot(x:number,z:number) {
    if(o.reserved(x,z,1.4)||o.dry(x,z)<3.8)return;
    const {y,grade,range}=sampleFoot(o.high,x,z,.14);
    const [rock,soil]=ravineGeology(x,y,z,o.high,o.river,o.dry);
    const crust=Math.hypot(o.high(x+1.3,z)-o.high(x-1.3,z),o.high(x,z+1.3)-o.high(x,z-1.3))/2.6;
    if(y<2.4||y>61||rock<37||crust<.50||grade>.91||range>.135)return;
    if(soil<10 && grade>.77)return;
    return {y,rock,foot:grade};
  }
  for(let cell=0;cell<22;cell++)for(const side of [-1,1])for(const altitude of [0,1]){
    if(altitude && rnd()<.42)continue;
    const sx=130+cell*6.3;
    const shore=altitude?[18.7,29.6]:[8.9,21.1];
    for(let j=0;j<78 && out.length<93;j++){
      const x=sx+rnd()*6.15,z=o.river(x)+side*(shore[0]+rnd()*(shore[1]-shore[0]));
      if(centers.some(q=>Math.hypot(q.x-x,q.z-z)<2.1))continue;
      const p=spot(x,z);if(!p)continue;
      centers.push({x,z});
      const patch=centers.length;
      out.push({x,z,...p,side,patch,seed:hash(seed)});
      // One or two close companions, provided the little shelf continues.
      const extras=1+Number(rnd()<.46);
      for(let i=0;i<extras && out.length<93;i++){
        const a=rnd()*Math.PI*2,s=.25+rnd()*.53;
        const u=x+Math.cos(a)*s,w=z+Math.sin(a)*s;
        if(out.some(q=>Math.hypot(q.x-u,q.z-w)<.23))continue;
        const q=spot(u,w);if(q)out.push({x:u,z:w,...q,side,patch,seed:hash(seed)});
      }
      break;
    }
  }
  return out;
}
export function wallTerrainLOD(scene:T.Scene) {
  const coarse=new Map<string,{tile:T.LOD,mesh:T.Mesh}>();
  for(const tile of scene.children) {
    if(!(tile instanceof T.LOD))continue;
    const mesh=tile.levels[1]?.object;
    if(mesh instanceof T.Mesh && !Array.isArray(mesh.material) && mesh.material.name==="valley-floor")
      coarse.set(Math.floor(tile.position.x/52)+":"+Math.floor(tile.position.z/52),{tile,mesh});
  }
  scene.updateMatrixWorld(true);
  const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0),0,142);
  const at=(x:number,z:number)=>coarse.get(Math.floor(x/52)+":"+Math.floor(z/52));
  const floor=(x:number,z:number)=>{
    const o=at(x,z);
    if(!o) return; // The exterior has a single mesh-LOD.
    ray.ray.origin.set(x,130,z);
    return ray.intersectObject(o.mesh,false)[0]?.point.y;
  };
  return { at, floor };
}

// Same wind/material attributes as the existing meadow. One seeded batch.
// Match its feet to actual terrain faces; on the rock's coarse silhouette
// leave out any turf whose measured soil pocket is lost.
export function wallGrass(scene:T.Scene,mat:T.ShaderMaterial,o:Options) {
  const roots=wallRoots(o), surface=wallTerrainLOD(scene);
  if(!roots.length)return;
  const pos:number[]=[], tint:number[]=[], sway:number[]=[];
  const indices=new Uint16Array(roots.length*6*3);
  const groups:{tile:T.LOD|undefined, roots:{i:number,low:number[],ok:boolean}[]}[]=[];
  const up: number[]=[];
  for(const tup of roots) {
    const tile=surface.at(tup.x,tup.z)?.tile;
    let group=groups.find(t=>t.tile===tile);
    if(!group){group={tile,roots:[]};groups.push(group);}
    const i=pos.length/3, y0=surface.floor(tup.x,tup.z);
    const slot={i,low:[] as number[],ok:y0!==undefined && Math.abs(y0-tup.y)<.42};
    group.roots.push(slot);
    let n=tup.seed;
    const rnd=()=>((n=hash(n))/4294967296);
    const size=.226+.142*rnd();
    const hue=rnd(), spin=rnd()*6.283;
    const c=[.32+.14*hue,.53+.16*hue,.18+.10*(1-hue)];
    const add=(x:number,y:number,z:number,fy:number,wind:number,light:number)=>{
      pos.push(x,y,z);up.push(y);slot.low.push(fy);
      sway.push(wind);tint.push(...c.map(v=>v*light));
    };
    for(let j=0;j<6;j++){
      const a=spin+j*2.39996+.3*rnd(), cos=Math.cos(a), sin=Math.sin(a);
      const spread=.044+rnd()*.08, dx=cos*spread,dz=sin*spread;
      const X=tup.x+dx*.33,Z=tup.z+dz*.33;
      const tip=size*(.59+.43*rnd()), w=.024+.01*rnd();
      const ax=X-sin*w, az=Z+cos*w,bx=X+sin*w,bz=Z-cos*w;
      const a0=o.high(ax,az)-.026,b0=o.high(bx,bz)-.026;
      const a1=surface.floor(ax,az),b1=surface.floor(bx,bz);
      if(a1===undefined||b1===undefined||Math.abs(a1-a0)>.43||
        Math.abs(b1-b0)>.43||(y0!==undefined&&Math.abs(a1-y0)>.138)||
        (y0!==undefined&&Math.abs(b1-y0)>.138))slot.ok=false;
      add(ax,a0,az,(a1??a0)-.026,0,.68);
      add(bx,b0,bz,(b1??b0)-.026,0,.75);
      add(X+dx*.83,tup.y+tip,Z+dz*.83,(y0??tup.y)+tip,tip*1.42,1.07);
    }
  }
  const g=new T.BufferGeometry();
  const position=new T.Float32BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage);
  const index=new T.BufferAttribute(indices,1).setUsage(T.DynamicDrawUsage);
  g.setAttribute("position",position);
  g.setAttribute("tint",new T.Float32BufferAttribute(tint,3));
  g.setAttribute("sway",new T.Float32BufferAttribute(sway,1));
  g.setIndex(index);g.computeBoundingSphere();
  g.boundingSphere!.radius+=1;
  const m=new T.Mesh(g,mat);m.name="ravine-wall-short-grass";
  scene.add(m);
  let last=-1;
  return (x:number,z:number,q:number,y:number,zoom:number)=>{
    const b=g.boundingSphere!;
    m.visible=Math.hypot(x-b.center.x,z-b.center.z)-b.radius<67;
    if(!m.visible)return;
    let bits=0;
    for(let i=0;i<groups.length;i++){
      const tile=groups[i].tile;
      if(tile && Math.hypot(x-tile.position.x,y-tile.position.y,z-tile.position.z)/zoom>=tile.levels[1].distance)bits|=1<<i;
    }
    const key=bits*2+Number(q>0);
    if(key===last)return;
    last=key;let count=0,verts=position.array;
    for(const [i,group] of groups.entries()){
      const distant=!!(bits&(1<<i));
      for(const slot of group.roots){
        if(distant&&!slot.ok)continue;
        const n=distant?9:q>0?18:12;
        for(let k=0;k<n;k++){
          const j=slot.i+k;
          verts[j*3+1]=distant?slot.low[k]:up[j];
          indices[count++]=j;
        }
      }
    }
    position.needsUpdate=true;index.needsUpdate=true;
    g.setDrawRange(0,count);
  };
}
