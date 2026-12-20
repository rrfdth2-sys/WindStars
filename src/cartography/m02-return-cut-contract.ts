import {compileNorthBatchCuts} from "./m02-north-batch";

type XYZ=readonly [number,number,number];
type Cut={cell:[number,number];triangleIndex:0|1;replaceWith:XYZ[][]};
const fail=(s:string):never=>{throw Error("M02 full return terrain contract: "+s);};
/** Validates original terrain remainders, never writes terrain. A remaining
 * triangle must be a subset of the declared source half in the original
 * plane. Cut owner lists remain separate for applying project gates. */
export function prepareReturnTerrainParts(plans:readonly {owner:string;cuts:readonly Cut[]}[],height:(x:number,z:number)=>number){
 if(!plans.length||plans.length>14||new Set(plans.map(x=>x.owner)).size!==plans.length)fail("invalid cut owner groups");
 const seen=new Set<string>();
 let maxY=0,maxArea=0,replacementTriangles=0;
 const groups=plans.map(({owner,cuts})=>{
   if(!cuts.length||cuts.length>512)fail("empty or disproportionate scoped footprint: "+owner);
   const xs=cuts.map(q=>q.cell[0]),zs=cuts.map(q=>q.cell[1]);
   if(Math.max(...xs)-Math.min(...xs)>63||Math.max(...zs)-Math.min(...zs)>63)fail("cut scope exceeds one closed construction site: "+owner);
   for(const row of cuts){
     const [x,z]=row.cell,k=row.triangleIndex,key=[x,z,k].join(",");
     if(seen.has(key))fail("same original half-cell cannot have two construction owners: "+key);
     seen.add(key);
     const a=height(x,z),b=height(x,z+1),c=height(x+1,z),d=height(x+1,z+1);
     if(![a,b,c,d].every(Number.isFinite))fail("original terrain missing at "+key);
     let area=0;
     for(const tri of row.replaceWith){
       if(tri.length!==3||tri.some(q=>q.length!==3||!q.every(Number.isFinite)))fail("invalid original surface remainder: "+key);
       const [p,q,r]=tri,w=(q[0]-p[0])*(r[2]-p[2])-(q[2]-p[2])*(r[0]-p[0]);
       if(w>=-1e-10)fail("reversed or flat original surface remainder: "+key);
       area-=w/2;replacementTriangles++;
       for(const [tx,ty,tz] of tri){
         const u=tx-x,v=tz-z;
         if(u< -2e-7||v< -2e-7||u>1+2e-7||v>1+2e-7||(k===0?u+v>1+2e-7:u+v<1-2e-7))
           fail("remainder spills outside its source half-cell "+key);
         const actual=k===0?a+(c-a)*u+(b-a)*v:d+(b-d)*(1-u)+(c-d)*(1-v);
         const err=Math.abs(actual-ty);
         if(err>.003)fail("original surface no longer matches at "+key+" by "+err+"m");
         maxY=Math.max(err,maxY);
       }
     }
     if(area>.50001)fail("remainders overlap or exceed source half-area "+key);
     maxArea=Math.max(area,maxArea);
   }
   return {owner,...compileNorthBatchCuts(cuts)};
 });
 return {groups,cells:seen.size,maxY,maxArea,replacementTriangles,terrainApplied:false as const};
}
