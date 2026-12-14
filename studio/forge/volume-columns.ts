/** Closed, dry, experimental metre columns. Isolated authoring only; never
 * selected by the formal compiler or game. */
export type VolumeInterval = {id:string; layer:"L-1"|"L-2"; floor:number; ceiling:number};
export type VolumeCell = {x:number; z:number; intervals:VolumeInterval[]};
export type VolumeContract = {schema:"windstars.lab.cave-columns.1";purpose:"isolated-dry-lab";cells:VolumeCell[]};
type Face = {kind:"floor"|"ceiling"|"wall";x:number;z:number;a:number;b:number;side?:"west"|"east"|"north"|"south"};
const rockM=6.5,minHeight=3;
const key=(x:number,z:number)=>x+":"+z;
const dirs=[{dx:-1,dz:0,side:"west"},{dx:1,dz:0,side:"east"},{dx:0,dz:-1,side:"north"},{dx:0,dz:1,side:"south"}] as const;
function canonical(input:readonly VolumeInterval[]) {
  if(input.length<1||input.length>8)throw Error("COLUMN_INTERVAL_COUNT");
  const rows=input.map(v=>{
    if(!v||!/^[a-z][a-z0-9-]{1,60}$/.test(v.id)||(v.layer!=="L-1"&&v.layer!=="L-2")||
       !Number.isFinite(v.floor)||!Number.isFinite(v.ceiling)||v.floor< -32||v.ceiling>20||v.ceiling<=v.floor||
       Math.abs(Math.round(v.floor*1000)-v.floor*1000)>1e-8||Math.abs(Math.round(v.ceiling*1000)-v.ceiling*1000)>1e-8)
       throw Error("INVALID_COLUMN_INTERVAL");
    return {id:v.id,layer:v.layer,floor:v.floor,ceiling:v.ceiling};
  }).sort((a,b)=>a.floor-b.floor||a.ceiling-b.ceiling||a.id.localeCompare(b.id));
  const out:VolumeInterval[]=[];
  for(const c of rows){
    const prev=out.at(-1);
    if(prev&&c.floor<=prev.ceiling){
      if(prev.id!==c.id||prev.layer!==c.layer)throw Error("AMBIGUOUS_COLUMN_INTERVAL");
      prev.ceiling=Math.max(prev.ceiling,c.ceiling);
    }else{
      if(prev&&c.floor-prev.ceiling<rockM)throw Error("INSUFFICIENT_COLUMN_ROCK");
      out.push(c);
    }
  }
  for(const c of out)if(c.ceiling-c.floor<minHeight)throw Error("COLUMN_HEADROOM");
  return out;
}
function opaque(floor:number,ceiling:number,neighbors:readonly VolumeInterval[]){
  const spans:[number,number][]=[];
  let cursor=floor;
  for(const n of neighbors){
    const a=Math.max(floor,n.floor),b=Math.min(ceiling,n.ceiling);
    if(b<=a)continue;
    if(a>cursor)spans.push([cursor,a]);
    cursor=Math.max(cursor,b);
  }
  if(cursor<ceiling)spans.push([cursor,ceiling]);
  return spans;
}
export function compileVolumeColumns(raw:VolumeContract){
  if(!raw||raw.schema!=="windstars.lab.cave-columns.1"||raw.purpose!=="isolated-dry-lab"||
     !Array.isArray(raw.cells)||raw.cells.length<1||raw.cells.length>512)
     throw Error("ISOLATED_COLUMN_CONTRACT_REQUIRED");
  const byCell=new Map<string,VolumeCell>();
  for(const c of raw.cells){
    if(!c||!Number.isInteger(c.x)||!Number.isInteger(c.z)||Math.abs(c.x)>247||Math.abs(c.z)>247||
       !Array.isArray(c.intervals))throw Error("INVALID_COLUMN_CELL");
    const k=key(c.x,c.z);
    if(byCell.has(k))throw Error("DUPLICATE_COLUMN_CELL");
    byCell.set(k,{x:c.x,z:c.z,intervals:canonical(c.intervals)});
  }
  const columns=[...byCell.values()].sort((a,b)=>a.x-b.x||a.z-b.z);
  const lookup=(x:number,y:number,z:number)=>{
    if(![x,y,z].every(Number.isFinite))return null;
    return byCell.get(key(Math.floor(x),Math.floor(z)))?.intervals.find(r=>r.floor<=y&&y<r.ceiling)??null;
  };
  const faces:Face[]=[];
  for(const {x,z,intervals} of columns)for(const c of intervals){
    faces.push({kind:"floor",x,z,a:c.floor,b:c.floor},{kind:"ceiling",x,z,a:c.ceiling,b:c.ceiling});
    for(const {dx,dz,side} of dirs)
      for(const [a,b] of opaque(c.floor,c.ceiling,byCell.get(key(x+dx,z+dz))?.intervals??[]))
        faces.push({kind:"wall",x,z,a,b,side});
  }
  return {columns,lookup,faces};
}
/** Same indexed shell, inward air-facing winding, for rendering and Rapier. */
export function volumeColumnMesh(faces:ReturnType<typeof compileVolumeColumns>["faces"]){
  const vertices:number[]=[],indices:number[]=[];
  for(const f of faces){
    const {x,z,a,b,side}=f,k=vertices.length/3;
    if(f.kind==="floor")vertices.push(x,a,z,x,a,z+1,x+1,a,z+1,x+1,a,z);
    else if(f.kind==="ceiling")vertices.push(x,a,z,x+1,a,z,x+1,a,z+1,x,a,z+1);
    else if(side==="west")vertices.push(x,a,z,x,b,z,x,b,z+1,x,a,z+1);
    else if(side==="east")vertices.push(x+1,a,z+1,x+1,b,z+1,x+1,b,z,x+1,a,z);
    else if(side==="north")vertices.push(x+1,a,z,x+1,b,z,x,b,z,x,a,z);
    else if(side==="south")vertices.push(x,a,z+1,x,b,z+1,x+1,b,z+1,x+1,a,z+1);
    else throw Error("UNORIENTED_COLUMN_WALL");
    indices.push(k,k+1,k+2,k,k+2,k+3);
  }
  return {vertices,indices};
}
