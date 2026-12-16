// Stable setup/witness bytes across desktop Node and WebView V8 math
// implementations. One micrometre; not a physical gate relaxation.
export function serializeProtectedFootprint(x:unknown):string{
 const clean=(p:unknown):unknown=>{
  if(typeof p==="number"){
    if(!Number.isFinite(p))throw Error("Missing surveyed protected value");
    return Math.round(p*1_000_000)/1_000_000;
  }
  if(Array.isArray(p))return p.map(clean);
  if(p&&typeof p==="object")return Object.fromEntries(Object.entries(p).sort(([a],[b])=>a<b?-1:a>b?1:0).map(([k,v])=>[k,clean(v)]));
  return p;
 };
 return JSON.stringify(clean(x));
}

type WaterWitness={body:{id:string};depth:number;bedY:number;surfaceY:number};
export function surveyM02TerrainWaterRoad(
 grid:readonly number[],hour:number, height:(x:number,z:number)=>number,
 path:(x:number,z:number)=>number,water:(x:number,z:number,hour:number)=>WaterWitness|null|undefined,
){
 if(grid.length!==5||!grid.every(Number.isFinite)||!Number.isFinite(hour)||grid[4]<=0)throw Error("Invalid M02 protected survey grid");
 const [x0,x1,z0,z1,step]=grid,rows:unknown[]=[];
 if(x1<x0||z1<z0||(x1-x0+step)*(z1-z0+step)/step**2>50000)throw Error("Unbounded M02 protected survey grid");
 let wetSamples=0;
 for(let x=x0;x<=x1;x+=step)for(let z=z0;z<=z1;z+=step){
   const y=height(x,z),w=water(x,z,hour);
   if(w?.body.id==="moon-lake")wetSamples++;
   rows.push([y,path(x,z),w?[w.body.id,w.depth,w.bedY,w.surfaceY]:null]);
 }
 return {wetSamples,totalSamples:rows.length,canonical:serializeProtectedFootprint(rows)};
}
