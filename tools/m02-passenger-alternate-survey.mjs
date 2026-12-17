import {createServer} from 'vite';
import {readFileSync as read, readdirSync} from 'node:fs';
const D=JSON.parse(read(process.argv[2]));
globalThis.location={search:'?studio=2'};
globalThis.sessionStorage={getItem:()=>JSON.stringify({districts:D,id:'creekwind',start:D.find(x=>x.id==='creekwind').start})};
const v=await createServer({configFile:false,logLevel:'error',appType:'custom',server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]},define:{__WS_PRIVATE_CREEK__:'false',__WS_PRIVATE_FACADES__:'false'}});
try{
 const {height,path,reserved}=await v.ssrLoadModule('/src/land.ts');
 const {withinWorld}=await v.ssrLoadModule('/src/cartography/active.ts');
 const {waters}=await v.ssrLoadModule('/src/cartography/water/map.ts');
 const {plants,stones}=JSON.parse(read('src/world/plots.json'));
 const obstacles=[...plants.map(([x,z,d])=>[x,z,1.45*d+.35]),...stones.map(([x,z,d])=>[x,z,.85*d+.30])];

 const defines=[['northwest',-225,-35,-225,-105],['southwest',-220,-10,33,212],['southeast',10,217,35,205],['north-central',-40,100,-222,-70],['west-central',-160,5,-110,65]];
 const map=new Map();
 const at=(x,z)=>{const ix=Math.round(x),iz=Math.round(z),key=ix+','+iz;let p=map.get(key);
  if(!p){const road=path(ix,iz)<3.4;const wet=!!waters.surface(ix,iz,10.35);
    p={g:height(ix,iz),road,wet,res:!!reserved(ix,iz,1.6),asset:obstacles.some(([i,j,h])=>Math.abs(ix-i)<h+1.55&&Math.abs(iz-j)<h+1.55&&Math.hypot(ix-i,iz-j)<h+1.55),world:withinWorld(ix,iz)};map.set(key,p);}
  return p;
 };
 const plans=[]; let runs=0;
 for(const [site,x0,x1,z0,z1] of defines) {
  let best=[],fallback=[],representative=0;
  for(let x=x0;x<=x1;x+=6)for(let z=z0;z<=z1;z+=6){
   const start=at(x,z);if(start.road||start.res||start.wet||start.asset||!start.world)continue;
   for(let a=0;a<18;a++){
    const theta=a*Math.PI/18,dx=Math.cos(theta),dz=Math.sin(theta);
    for(const L of [150,160,175,190]){
     const end=at(x+L*dx,z+L*dz);
     if(end.road||end.res||end.wet||end.asset||!end.world)continue;
     for(const lateral of [-12,-6,0,6,12]){
      const strips=[];
      for(let s=0;s<=L+.01;s+=L/44){
       const q=Math.max(0,Math.min(1,(s-18)/(L-36))),j=lateral*Math.sin(Math.PI*q)**2;
       const X=x+dx*s-dz*j,Z=z+dz*s+dx*j;
       const tile=at(X,Z);if(!tile.world||tile.res||tile.asset){strips.length=0;break;}
       if((s<=12||s>=L-12)&&(tile.road||tile.wet)){strips.length=0;break;}
       strips.push({...tile,s,X,Z});
      }
      if(!strips.length)continue;
      runs++;
      for(const g of [-.025,-.015,0,.015,.025]) {
       const rise=s=>g*(s<=18?s*s/36:s>=L-18?L-18-(L-s)*(L-s)/36:s-9);
       const align=[];
       let lo=-Infinity,hi=Infinity,water=0,road=0;
       // Ordinary dry site support envelope permits only small dry ground cut and raised structure.
       // Old path may be crossed only from above, with a clear span; no pier or cut on it.
       for(const q of strips){
        const h=rise(q.s), end=q.s<=12||q.s>=L-12;
        const min=q.g+(q.road?3.8:q.wet?2.5:end?.30:-.6)-h;
        const max=q.g+(end?2.35:9.0)-h;
        lo=Math.max(lo,min);hi=Math.min(hi,max);road+=q.road;water+=q.wet;
        align.push({...q,h,min,max});
       }
       const base=Math.min(lo,hi), def=Math.max(0,lo-hi), score=def*20+road*.17+water*.45;
       const entry={site,x,z,L,theta,dx,dz,lateral,g,base,lo,hi,def,score,road,water,worstLow:align.find(q=>q.min===lo),worstHigh:align.find(q=>q.max===hi)};
       if(def<=1e-8)best.push(entry);
       if(fallback.length<3||score<fallback.at(-1).score){fallback.push(entry);fallback.sort((a,b)=>a.score-b.score);fallback=fallback.slice(0,3);}
      }
     }
    }
   }
  }
  best.sort((a,b)=>a.score-b.score||b.L-a.L);
  plans.push({site,coarseOK:best.length,best:best.slice(0,8),fallback});
 }

 const {compileFixedRailLane}=await v.ssrLoadModule('/src/cartography/rail-line.ts');
 const tracks=[];
 for(const f of readdirSync('studio/examples/m02').filter(x=>x.endsWith('.route.json'))){
  for(const r of JSON.parse(read('studio/examples/m02/'+f)).map?.runs??[]){
   const l=compileFixedRailLane('main',r.edges,.18,2.5,0);
   for(let s=0;s<=l.lengthM;s+=.65)tracks.push({file:f,p:l.at(s).position});
  }
 }
 const result=[];
 for(const seed of plans.flatMap(x=>[...x.best,...x.fallback])){
  for(const shift of [-3,-1.5,0,1.5,3])for(const turn of [-.055,-.028,0,.028,.055]){
   const {L,lateral,g}=seed,angle=seed.theta+turn,dx=Math.cos(angle),dz=Math.sin(angle),x=seed.x-dz*shift,z=seed.z+dx*shift, core=L-36;
   const h=s=>s<18?g*s*s/36:s>L-18?g*(L-18-(L-s)*(L-s)/36):g*(s-9);
   const slope=s=>g*Math.max(0,Math.min(1,s/18,(L-s)/18));
   const at=s=>{const u=Math.max(0,Math.min(1,(s-18)/core)),o=lateral*Math.sin(Math.PI*u)**2;return [x+dx*s-dz*o,h(s),z+dz*s+dx*o]};
   const dd=s=>{const u=Math.max(0,Math.min(1,(s-18)/core)),o=lateral*Math.PI*Math.sin(2*Math.PI*u)/core;return [dx-dz*o,slope(s),dz+dx*o]};
   const cuts=[0,18,18+core/3,18+2*core/3,L-18,L],edges=cuts.slice(1).map((s,i)=>{const b=cuts[i],dt=(s-b)/3,p=at(b),q=at(s),u=dd(b),v=dd(s);return {id:'m02.passenger.long.e'+i,points:[p,p.map((x,i)=>x+dt*u[i]),q.map((x,i)=>x-dt*v[i]),q]};});
   let lane;try{lane=compileFixedRailLane('main',edges,.04,40,8,5)}catch{continue}
   let lo=-Infinity,hi=Infinity,old=Infinity,maxCut=0,n=0,protectedHits=0,firstBlocked=null,worstLo=null,worstHi=null;
   const bands=[], violation={asset:0,reserved:0,world:0,rail:0,waterStation:0};
   const siteObjects=obstacles.filter(([a,b,r])=>Math.hypot(a-x,b-z)<L+18);
   for(let s=0;s<lane.lengthM;s+=.55){
    const {position:[x,y,z],tangent:[dx,,dz]}=lane.at(s),end=s<12||s>lane.lengthM-12;
    let span=false;
    for(const off of [-1.61,-.82,0,.82,1.61]){
      const X=x-dz*off,Z=z+dx*off,ground=height(X,Z),rd=path(X,Z)<3.3,wt=!!waters.surface(X,Z,10.35);
      const obj=siteObjects.some(([x,z,r])=>(X-x)**2+(Z-z)**2<(r+.18)**2);
      const rs=!!reserved(X,Z,1.5),wl=!withinWorld(X,Z);
      const l=ground-y+(rd?3.85:wt?2.65:end?.29:-.58),u=ground-y+(end?2.35:8.8);
      span ||= rd||wt;
      const pts={s,X,Z,ground,l,u,rd,wt,obj,rs,wl}; if(l>lo){lo=l;worstLo=pts;}if(u<hi){hi=u;worstHi=pts;}
      if(obj||rs||wl||(end&&(wt||rd))){protectedHits++;firstBlocked??=pts;}
      violation.asset+=obj;violation.reserved+=rs;violation.world+=wl;violation.waterStation+=end&&(wt||rd);
      n++;
    }
    if(span)bands.push(s);
   }
   const centerY=(lo+hi)/2;
   for(let s=0;s<lane.lengthM;s+=.55){
    const {position:[x,y,z]}=lane.at(s);
    for(const {p:[X,Y,Z]} of tracks)if(Math.abs(Y-y-centerY)<3.2){const d=Math.hypot(x-X,z-Z);if(d<old)old=d;}
   }
   if(old<3.5)violation.rail++;
   const gap=Math.max(lo-hi,0);
   const score=protectedHits*.3+(old<3.5?20:0)+gap*12;
   result.push({site:seed.site,arc:lane.lengthM,shift,turn,x,z,angle,lateral,g,L,lo,hi,gap,centerY,old,protectedHits,n,violation,firstBlocked,worstLo,worstHi,score,
   roadBands:bands.reduce((a,s)=>{if(a.length&&s-a.at(-1)[1]<.56)a.at(-1)[1]=s;else a.push([s,s]);return a;},[]),edges});
  }
 }
 const sorted=result.sort((a,b)=>a.score-b.score||b.arc-a.arc);const feasible=sorted.filter(x=>x.score===0);
 console.log(JSON.stringify({plans,runs,cached:map.size,fullCount:sorted.length,feasible:feasible.slice(0,6),nearest:sorted.slice(0,18)},null,2));
 
}finally{await v.close()}
