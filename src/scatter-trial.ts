// DEV only. Plant roots in metres; bounds are [minX,minZ,maxX,maxZ].
// One service for both of the existing scatter streams. No second RNG or
// vegetation system: discard only whole generated clusters after consuming
// their authentic random sequence. Keep both the old camera quality prefix
// and every surviving float, including old-world vegetation, byte-identical.
import type * as T from "three";

export interface MeadowMask {
  bounds:[number,number,number,number];
  contains(x:number,z:number,y:number):boolean;
}
type Layer="meadow"|"undergrowth";
type Receipt={layer:Layer;key:string;generated:number;removed:number;kept:number;before:number;after:number};
type Data={receipt:Receipt;ranges:[number,number][]};
type Add=(mask:MeadowMask)=>{release():void;inspect():Receipt[]};
const hooks=(import.meta.env.DEV || __WS_PRIVATE_CREEK__) ? new WeakMap<T.Scene,Map<Layer,Add>>() : undefined;
export function reserveMeadow(scene:T.Scene,mask:MeadowMask){
  const active=hooks?.get(scene);
  if(!active?.size)throw Error("no active DEV meadow");
  const [x,z,u,v]=mask.bounds;
  if(![x,z,u,v].every(Number.isFinite)||u<=x||v<=z||typeof mask.contains!=="function")
    throw Error("invalid meadow bounds");
  const patches:ReturnType<Add>[]=[];
  const release=()=>{for(const p of patches)p.release();};
  try{
    for(const add of active.values())patches.push(add({bounds:[x,z,u,v],contains:mask.contains.bind(mask)}));
  }catch(e){release();throw e;}
  return {release,inspect:()=>patches.flatMap(p=>p.inspect())};
}

export function trialScatter(scene:T.Scene,layer:Layer,span:number,tiles:Map<string,T.Mesh>,
    tile:(x:number,z:number)=>T.Mesh){
  if(!hooks)throw Error("DEV only");
  const sets=hooks.get(scene)??new Map<Layer,Add>();
  const masks=new Set<MeadowMask>();
  const cuts=new WeakMap<T.BufferGeometry,Data>();
  const full=new WeakMap<T.BufferGeometry,number>();
  const overlaps=({bounds:[x,z,u,v]}:MeadowMask,a:number,b:number)=>
    u>=a*span&&x<(a+1)*span&&v>=b*span&&z<(b+1)*span;
  function adjust(g:T.BufferGeometry,limit=g.drawRange.count){
    full.set(g,limit);
    const data=cuts.get(g);
    let keep=limit;
    if(data)for(const [a,b] of data.ranges){
      if(a>=limit)break;
      keep-=Math.min(limit,b)-a;
    }
    g.setDrawRange(0,keep);
  }
  sets.set(layer,mask=>{
    function refresh(){
      // Regenerate at most intersecting resident tiles. Build replacements
      // synchronously before disposal so a bad predicate cannot lose old data.
      const next=new Map<string,T.Mesh>();
      try{
        for(const key of tiles.keys()){
          const [a,b]=key.split(",").map(Number);
          if(overlaps(mask,a,b)){
            const m=tile(a,b);scene.remove(m);next.set(key,m);
          }
        }
      }catch(e){for(const m of next.values())m.geometry.dispose();throw e;}
      for(const [key,m] of next){
        const old=tiles.get(key)!;
        if(layer==="meadow")adjust(m.geometry,full.get(old.geometry));
        scene.remove(old);old.geometry.dispose();scene.add(m);tiles.set(key,m);
      }
    }
    masks.add(mask);
    try{refresh();}catch(e){masks.delete(mask);throw e;}
    return {
      inspect(){
        const out:Receipt[]=[];
        if(masks.has(mask))for(const [key,m] of tiles){
          const [a,b]=key.split(",").map(Number),data=cuts.get(m.geometry);
          if(data&&overlaps(mask,a,b))out.push({...data.receipt});
        }
        return out;
      },
      release(){
        if(!masks.delete(mask))return;
        try{refresh();}catch(e){masks.add(mask);throw e;}
      }
    };
  });
  hooks.set(scene,sets);
  function capture(a:number,b:number,position:number[],color:number[],weight:number[],indices?:number[]){
    const local=[...masks].filter(m=>overlaps(m,a,b));
    if(!local.length)return;
    const receipt:Receipt={layer,key:a+","+b,generated:0,removed:0,kept:0,before:0,after:0};
    const ranges:[number,number][]=[];
    let cut=false,base=0,index=0;
    function flush(){
      const count=weight.length-base;
      if(!count)return;
      if(position.length!==weight.length*3||color.length!==position.length)throw Error("scatter format drift");
      receipt.generated++;
      if(cut){
        receipt.removed++;
        ranges.push([receipt.before,receipt.before+count]);
        position.length=color.length=base*3;weight.length=base;
        if(indices)indices.length=index;
      }else receipt.kept++;
      receipt.before+=count;
    }
    return {
      root(x:number,z:number,y:number){
        flush();base=weight.length;index=indices?.length??0;
        cut=local.some(({bounds:[u,v,s,t],contains})=>x>=u&&x<=s&&z>=v&&z<=t&&contains(x,z,y));
      },
      finish(g:T.BufferGeometry){
        flush();receipt.after=weight.length;cuts.set(g,{receipt,ranges});
      }
    };
  }
  return {capture,adjust,count:(g:T.BufferGeometry)=>cuts.get(g)?.receipt.before??g.attributes.position.count};
}
