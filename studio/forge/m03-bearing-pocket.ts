/** Geometry-only Forge recipe. Its inputs are measured; it cannot grant a
 * route, open a location, or declare the downstream collision test passed. */
export type Point3=readonly [number,number,number];
type Kind="deck"|"anchor"|"guard"|"side-guard";
type Part={id:Kind;position:Point3;size:Point3};
export function planBearingPocket(o:{
 start:Point3;end:Point3;widthM:number;
 bearing:(footRayOrigin:Point3)=>{y:number;upDot:number}|null;
 wet:(at:Point3)=>boolean;
}){
 const {start,end,widthM}=o,l=Math.hypot(end[0]-start[0],end[2]-start[2]);
 if(![...start,...end,widthM].every(Number.isFinite)||end[1]!==start[1]||l<1.35||l>2.8||widthM<1.08||widthM>1.6)
   throw Error("pocket requires a level surveyed bay, not a gangway");
 const f:Point3=[(end[0]-start[0])/l,0,(end[2]-start[2])/l],r:Point3=[-f[2],0,f[0]];
 const at=(s:number,x:number,y:number):Point3=>[start[0]+f[0]*s+r[0]*x,start[1]+y,start[2]+f[2]*s+r[2]*x];
 const parts:Part[]=[{id:"deck",position:at(l*.5,0,-.095),size:[l,.19,widthM]}];
 const anchors:Point3[]=[];
 for(const st of [.72,l-.20])for(const lateral of [-.35,.35]){
   const p=at(st,lateral,-.21),hit=o.bearing(p);
   if(!hit||!Number.isFinite(hit.y)||!Number.isFinite(hit.upDot)||hit.upDot<.84)
     throw Error("pocket lacks a load path to solid surveyed rock");
   const base:Point3=[p[0],hit.y-.07,p[2]],height=start[1]-.19-base[1];
   if(height<.28||height>1.90||[-.3,0,.3].some(t=>o.wet([base[0],base[1]+.4+t,base[2]])))
     throw Error("pocket footing is wet or outside survey depth");
   anchors.push(base);parts.push({id:"anchor",position:[base[0],base[1]+height/2+.02,base[2]],size:[.22,height+.04,.22]});
 }
 parts.push({id:"guard",position:at(l-.075,0,.49),size:[.08,.98,widthM]});
 for(const side of [-1,1])parts.push({id:"side-guard",position:at(l*.5,side*(widthM*.5-.02),.43),size:[l-.26,.86,.065]});
 return {parts,anchors,areaM2:l*widthM};
}
