import {withForge,source,json,digest} from './bridge.mjs';
import {join} from 'node:path';
// Restrict the candidate search to the original G04 surface neighbourhood.
// This is a read-only terrain query. No terrain brush, playable spawn or new route.
export const recipe=json(join(source,'studio/examples/g04-host-recipes.json')).find(x=>x.template==='village_courtyard');
export async function survey(load){
  const {height,reserved}=await load('/src/land.ts');
  const {waters}=await load('/src/cartography/water/map.ts');
  const {sceneArea,sceneArgs}=await load('/studio/forge/scenes.ts');
  const {layout}=await load('/src/cartography/layout.ts');
  const {clearance,radius}=await load('/studio/forge/scatter.ts');
  const data=new Map();
  function floor(x,z){
    const k=x+','+z;
    if(!data.has(k))data.set(k,height(x,z));
    return data.get(k);
  }
  const [cx,,cz]=recipe.center;
  const found=[];
  for(let i=-36;i<=36;i++)for(let j=-36;j<=36;j++){
    const x=cx+i,z=cz+j,y=floor(x,z);
    if(y<1||reserved(x,z,4))continue;
    const center=[x,Math.round(y*1000)/1000,z];
    const {area}=sceneArea(sceneArgs({...recipe,center}));
    const k=area.structures[0],[u,h,w]=k.at;
    if(h<1||reserved(u,w,5)||clearance(k.at,radius(k),layout.features,[]))continue;
    let max=-Infinity,min=Infinity,wet=false;
    for(let p=Math.floor(u-3.5);p<=Math.ceil(u+3.5);p++)for(let q=Math.floor(w-3.5);q<=Math.ceil(w+3.5);q++){
      const v=floor(p,q)-h;max=Math.max(max,v);min=Math.min(min,v);
      if(max>.094||min<-.85)break;
      if(waters.sample({x:p,y:v+h,z:q},0,.02))wet=true;
    }
    if(wet||max>.094||min<-.85)continue;
    let slope=0,cross=0;
    for(let e=-10;e<=10;e++){
      slope=Math.max(slope,Math.abs(floor(x,z+e+1)-floor(x,z+e)));
      cross=Math.max(cross,Math.abs(floor(x-3,z+e)-floor(x+3,z+e))/6);
      if(reserved(x,z+e,2.5)||waters.sample({x,y:floor(x,z+e),z:z+e},0,.02))wet=true;
    }
    if(!wet&&slope<.375&&cross<.24)
      found.push({offset:[i,j],center,min,max,cross,slope,score:(max-min)+slope+cross+Math.hypot(i,j)*.0025});
  }
  return found.sort((a,b)=>a.score-b.score);
}
