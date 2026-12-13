// The West adit isn't rasterised. Replace only the old sectional shell's
// upper panels; the caller keeps original floors, portals, beams and its
// single Rapier constructor. Survey scopes apply to exact existing sections.
import { mineX,poolY,sections } from "../world/strata";
import type { WestBand } from "./geology";
type XYZ=[number,number,number];
type Mark=[number,number,number];
type Section={a:number;b:number;h:number;k:number;w:number;v:number;H:number;K:number};
type Patch={p:XYZ[];mark?:Mark[]};
const clamp=(x:number,a=0,b=1)=>Math.min(b,Math.max(a,x));
const ease=(x:number)=>{const t=clamp(x);return t*t*(3-2*t)};
const blend=(a:number,b:number,t:number)=>a+(b-a)*t;
const bounds={
  "low-adit":[58.8,73.2,"adit"],
  "copper-slope":[109.25,140.75,"vault"],
  "night-bank":[143.05,165.05,"erosion"],
  "abyss-north":[171.15,203.75,"erosion"],
} as const;
export function assertWestBands(bands:WestBand[]){
  if(!Array.isArray(bands)||!bands.length||bands.length>4)throw Error("Invalid West sectional scope size");
  const seen=new Set();
  for(const b of bands){
    const limits=Object.hasOwn(bounds,b.id)?bounds[b.id]:undefined;
    if(!limits||seen.has(b.id)||b.profile!==limits[2]||
       !Number.isFinite(b.from+b.to+b.relief)||b.relief<.05||b.relief>1||
       b.from<limits[0]||b.to>limits[1]||b.to-b.from<1.2)throw Error("原西廊改造区超出核准边界");
    seen.add(b.id);
  }
}
// The original ceiling steps exported as data for Studio and the single host
// shell writer. At d=56 the separate lintel remains exactly as it was.
export const westCap=(d:number)=>d<=56?5.6:d<=108?1:-15;
export const hostWestSegments:Section[]=sections.slice(1).map(([b,k,v],i)=>{
  const [a,h,w]=sections[i];
  return {a,b,h,k,w,v,H:a<56?8.3:westCap(a),K:a<56?8.3:westCap(b)};
});
export function westSection(d:number):{floor:number;width:number;layer:"L-1"|"L-2"}|undefined {
  for(let i=1;i<sections.length;i++){
    const [a,h,w]=sections[i-1],[b,k,v]=sections[i];
    if(d>=a&&d<=b){const t=(d-a)/(b-a);return {floor:blend(h,k,t),width:blend(w,v,t),layer:d<126?"L-1":"L-2"};}
  }
}
const style={adit:1,vault:2,erosion:4} as const;
export function sculptWest(bands:WestBand[],seed:number){
  assertWestBands(bands);
  const facts={ranges:bands.map(b=>[b.id,b.from,b.to]),roofFaces:0,wallFaces:0,
    minCutCeiling:Infinity,minWetCeiling:Infinity,maxCrownOffset:0,wetRaisedAir:0};
  const hits=(a:number,b:number)=>bands.some(w=>w.from<b&&w.to>a);
  function ranges(c:Section){
    const raw=bands.flatMap(w=>[w.from,w.to]).filter(d=>d>c.a&&d<c.b);
    const knots=[c.a,...raw.sort((a,b)=>a-b),c.b];
    return knots.slice(1).flatMap((b,i)=>{
      const a=knots[i],chosen=bands.find(w=>(a+b)/2>=w.from&&(a+b)/2<=w.to);
      const n=chosen?Math.ceil((b-a)/1.16):1;
      return Array.from({length:n},(_,j)=>({a:blend(a,b,j/n),b:blend(a,b,(j+1)/n),chosen}));
    });
  }
  function survey(c:Section,d:number,u:number,b?:WestBand){
    const phase=seed*.0000237,t=(d-c.a)/(c.b-c.a), y=blend(c.h,c.k,t),ceiling=blend(c.H,c.K,t);
    const x=u*blend(c.w,c.v,t);
    if(!b)return {floor:y,top:ceiling,x,w:0,band:y+2.73,style:0,water:false,relief:0} as const;
    const water=b.profile==="erosion";
    let w=ease(Math.min(d-b.from,b.to-d)/2.05);
    // Keep the original layer boundary and the old north lateral opening.
    w*=ease((Math.abs(d-126)-.42)/1.1);
    if(water&&d>185.7&&u>.45)w*=1.-ease((u-.45)/.55)*ease((d-185.7)/2.2);
    const band=water?Math.max(y+2.87,poolY+2.43):y+2.78;
    const lift=ease((ceiling-band-.42)/1.05);
    const s=b.relief*w*lift;
    const fold=.46+.27*Math.sin(d*.67+phase)+.22*Math.cos(u*3.8+d*.37+.2*phase);
    const strata=water?.26+1.72*Math.pow(Math.abs(u),2.4)+.61*fold:
       b.profile==="adit"?.10+1.2*Math.abs(u)**2.45+.37*fold:
       .24+1.43*Math.abs(u)**2.1+.18*(1+Math.cos(d*1.42+phase))+.35*fold;
    const top=Math.min(ceiling,Math.max(band+.4,ceiling-strata*s));
    if(w>.02&&ceiling-top>1e-4) {
      facts.minCutCeiling=Math.min(facts.minCutCeiling,top-y);
      if(water)facts.minWetCeiling=Math.min(facts.minWetCeiling,top-poolY);
      facts.maxCrownOffset=Math.max(facts.maxCrownOffset,ceiling-top);
    }
    return {floor:y,top,x,w,band,style:style[b.profile],water,relief:s};
  }
  const point=(d:number,x:number,y:number):XYZ=>[x,y,-d];
  const mark=(p:ReturnType<typeof survey>):Mark=>[p.w,p.style,p.water?poolY:0];
  function highFloor(c:Section):Patch[] {
    const out:Patch[]=[];
    for(const {a,b,chosen} of ranges(c)){
      const n=chosen?8:1;
      for(let i=0;i<n;i++){
        const u0=-1+2*i/n,u1=-1+2*(i+1)/n,
          args=[[a,u0],[b,u0],[b,u1],[a,u1]];
        const corners=args.map(([d,u])=>survey(c,d,u,chosen));
        const p:XYZ[]=corners.map((s,j)=>point(args[j][0],s.x,s.top));
        out.push({p,mark:chosen?corners.map(mark):undefined});
        if(chosen)facts.roofFaces+=2;
      }
    }
    return out;
  }
  function side(c:Section,sign:number):Patch[] {
    const out:Patch[]=[];
    for(const {a,b,chosen} of ranges(c)){
      const L=survey(c,a,sign,chosen),R=survey(c,b,sign,chosen);
      const ash=chosen?[0,.27,.39,.61,.80,1]:[0,1];
      function edge(t:number,d:number,p:ReturnType<typeof survey>):XYZ {
        if(t===0)return point(d,p.x,p.floor);
        if(t===1)return point(d,p.x,p.top);
        if(t===.27)return point(d,p.x,p.band);
        const z=(t-.27)/(1-.27), lip=(.44+.23*Math.sin(d*.68+sign+seed*.00012+z*4.44))*Math.sin(z*Math.PI)*p.relief;
        return point(d,p.x-sign*Math.max(0,lip),blend(p.band,p.top,z));
      }
      if(chosen && L.water)facts.wetRaisedAir++;
      for(let i=1;i<ash.length;i++){
        const s=ash[i-1],t=ash[i];
        const p=[edge(s,a,L),edge(s,b,R),edge(t,b,R),edge(t,a,L)];
        const tags=[mark(L),mark(R),mark(R),mark(L)];
        if(sign===-1){p.reverse();tags.reverse()}
        out.push({p,mark:chosen?tags:undefined});
        if(chosen)facts.wallFaces+=2;
      }
    }
    return out;
  }
  return {hits,highFloor,side,stats:()=>({...facts,
    minCutCeiling:Number.isFinite(facts.minCutCeiling)?facts.minCutCeiling:null,
    minWetCeiling:Number.isFinite(facts.minWetCeiling)?facts.minWetCeiling:null})};
}
