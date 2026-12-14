import {approveVolumeWorldTrial} from "./volume-authoring";
type Layer = "L-1" | "L-2";
type Corner = {id:string;x:number;z:number;floor:number;ceiling:number};
type Candidate = {schema:"windstars.lab.cave-corners.1";purpose:"isolated-dry-lab";corners:Corner[]};
type CornerSet=[Corner,Corner,Corner,Corner];
const minRock=6500, minHead=3000, maxRise=220;
const box = (x:number,z:number)=>x+":"+z;
const point = (id:string,x:number,z:number)=>id+":"+box(x,z);
const strict = (v:unknown,keys:string[]):v is Record<string,unknown> =>
  !!v&&typeof v==="object"&&!Array.isArray(v)&&Object.keys(v).sort().join(",")===keys.slice().sort().join(",");
const meters=(v:unknown):v is number=>typeof v==="number"&&Number.isFinite(v)&&Math.abs(Math.round(v*1000)-v*1000)<1e-8;
const dirs=[
 {dx:-1,dz:0,c0:0,c1:1},{dx:1,dz:0,c0:2,c1:3},
 {dx:0,dz:-1,c0:3,c1:0},{dx:0,dz:1,c0:1,c1:2},
] as const;

function readCorners(raw:string|null):Candidate{
 if(raw===null)throw Error("CONTINUOUS_MISSING");
 if(raw.length>18_000||new TextEncoder().encode(raw).length>18_000)throw Error("CONTINUOUS_SIZE");
 let data:unknown;
 try{data=JSON.parse(raw);}catch{throw Error("CONTINUOUS_JSON");}
 if(!strict(data,["schema","purpose","corners"])||data.schema!=="windstars.lab.cave-corners.1"||
    data.purpose!=="isolated-dry-lab"||!Array.isArray(data.corners)||data.corners.length<4||data.corners.length>144)
    throw Error("CONTINUOUS_CONTRACT");
 for(const c of data.corners)
  if(!strict(c,["id","x","z","floor","ceiling"])||typeof c.id!=="string"||
     !Number.isInteger(c.x)||!Number.isInteger(c.z)||!meters(c.floor)||!meters(c.ceiling))
    throw Error("CONTINUOUS_CORNER");
 return data as unknown as Candidate;
}

/** Opt-in geometry feasibility proof. Derived from the same approved closed
 * trial columns; no production query, restore, water or entrance integration.
 * Inputs are globally shared corner elevations, not independently warped cells. */
export async function compileContinuousTrialColumns(columnRaw:string|null,cornerRaw:string|null){
 const {contract,regions,stamp:flatStamp}=await approveVolumeWorldTrial(columnRaw);
 const byId=new Map(regions.map(r=>[r.id,r.layer as Layer]));
 const vertices=new Map<string,Corner>();
 for(const source of readCorners(cornerRaw).corners){
   const layer=byId.get(source.id);
   if(!layer||source.x<112||source.x>119||source.z<151||source.z>159)throw Error("CONTINUOUS_CORNER_SCOPE");
   const floor=Math.round(source.floor*1000),ceiling=Math.round(source.ceiling*1000);
   if(layer==="L-1"?floor< -8000||ceiling>1000:floor< -24000||ceiling> -11000)
     throw Error("CONTINUOUS_HEIGHT");
   if(ceiling-floor<minHead)throw Error("CONTINUOUS_CLEARANCE");
   const k=point(source.id,source.x,source.z);
   if(vertices.has(k))throw Error("CONTINUOUS_DUPLICATE_CORNER");
   vertices.set(k,{...source,floor,ceiling});
 }
 // Also check diagonally shared corners. A high-level sole neighbor cannot
 // leave an unsafe slit into a lower interval just because no voxel has both.
 for(const c of vertices.values())if(c.id===regions[0].id){
   const lower=vertices.get(point(regions[1].id,c.x,c.z));
   if(lower&&c.floor-lower.ceiling<minRock)throw Error("CONTINUOUS_ROCK_SEPARATOR");
 }
 const used=new Set<string>(),cells=new Map<string,{id:string;layer:Layer;corners:CornerSet}[]>();
 for(const {x,z,intervals} of contract.columns){
   const cornerXZ=[[x,z],[x,z+1],[x+1,z+1],[x+1,z]];
   cells.set(box(x,z),intervals.map(r=>{
     const corners=cornerXZ.map(([u,v])=>{
       const k=point(r.id,u,v),hit=vertices.get(k);
       if(!hit)throw Error("CONTINUOUS_MISSING_CORNER");
       used.add(k);return hit;
     }) as CornerSet;
     for(const what of ["floor","ceiling"] as const){
       const [a,b,c,d]=corners.map(p=>p[what]);
       if(a+c!==b+d)throw Error("CONTINUOUS_NONPLANAR");
       if(Math.hypot(a-b,a-d)>maxRise)throw Error("CONTINUOUS_GRADE");
       if(a+b+c+d!==Math.round(r[what]*1000)*4)throw Error("CONTINUOUS_NOMINAL_MISMATCH");
     }
     return {id:r.id,layer:r.layer,corners};
   }));
 }
 if(used.size!==vertices.size)throw Error("CONTINUOUS_UNUSED_CORNER");

 const positions:number[]=[],indices:number[]=[];
 let seams=0;
 const quad=(pts:CornerSet,ys:("floor"|"ceiling")[])=>{
   const start=positions.length/3;
   for(const [i,p] of pts.entries())positions.push(p.x,p[ys[i]]/1000,p.z);
   indices.push(start,start+1,start+2,start,start+2,start+3);
 };
 for(const {x,z} of contract.columns)for(const interval of cells.get(box(x,z))??[]){
   const [a,b,c,d]=interval.corners;
   quad([a,b,c,d],["floor","floor","floor","floor"]);
   quad([a,d,c,b],["ceiling","ceiling","ceiling","ceiling"]);
   for(const {dx,dz,c0,c1} of dirs){
     // A same-layer neighbor references the *same* global corner objects
     // at the edge. Never add a riser/side face between the paired cells.
     if(cells.get(box(x+dx,z+dz))?.some(n=>n.id===interval.id)){seams++;continue;}
     const p=interval.corners[c0],q=interval.corners[c1];
     quad([p,p,q,q],["floor","ceiling","ceiling","floor"]);
   }
 }
 function lookup(x:number,y:number,z:number){
   if(![x,y,z].every(Number.isFinite))return null;
   const ix=Math.floor(x),iz=Math.floor(z),u=x-ix,v=z-iz;
   for(const row of cells.get(box(ix,iz))??[]){
     const [a,b,,d]=row.corners;
     const evalY=(k:"floor"|"ceiling")=>(a[k]+u*(d[k]-a[k])+v*(b[k]-a[k]))/1000;
     const floor=evalY("floor"),ceiling=evalY("ceiling");
     if(y>=floor&&y<ceiling)return {id:row.id,layer:row.layer,floor,ceiling};
   }
   return null;
 }
 return {positions,indices,lookup,regions,flatStamp,seamPairs:seams/2,cornerCount:used.size,columnCount:cells.size};
}
