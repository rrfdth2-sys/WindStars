import assert from "node:assert/strict";
import {readFileSync,writeFileSync} from "node:fs";
import {loadForge} from "../tools/forge-loader.mjs";
import {withBrowser,manual,ready} from "./browser.mjs";
const {compiler,assertReady}=await loadForge();
const districts=assertReady(compiler()(JSON.parse(readFileSync("studio/examples/mountain-volume-lab.json","utf8"))));
const base=districts[0];
const fixture={
  x:[112,132], z:[153,159], minRock:6.5, maxWidth:6,
  intervals:[{id:"p3-stack-upper",layer:"L-1",floor:-5,ceiling:0},
             {id:"p3-stack-lower",layer:"L-2",floor:-17,ceiling:-12}],
};
await withBrowser(async page=>{
 await manual(page);
 await page.addInitScript(({base,fixture})=>{
   localStorage.setItem("windstars.save.2","two-interval-original-slot-guard");
   sessionStorage.setItem("windstars.studio.trial.2",JSON.stringify({districts:[base],id:base.id,start:base.start,hour:12,weather:0}));
   const inColumn=p=>p.x>=fixture.x[0]&&p.x<fixture.x[1]&&p.z>=fixture.z[0]&&p.z<fixture.z[1];
   const setColumns=(rows)=>{
     const sorted=rows.slice().sort((a,b)=>a.floor-b.floor);
     for(const [i,c] of sorted.entries()){
       if(!Number.isFinite(c.floor)||!Number.isFinite(c.ceiling)||c.ceiling-c.floor<3)throw Error("invalid interval");
       if(i&&c.floor-sorted[i-1].ceiling<fixture.minRock)throw Error("insufficient rock cover");
     }
     window.p3TestOnlyInterval=p=>{
       if(!inColumn(p))return undefined;
       const c=sorted.find(c=>p.y>=c.floor-.04&&p.y<c.ceiling);
       return c?{id:c.id,layer:c.layer,floor:()=>c.floor,height:c.ceiling-c.floor,open:false}:null;
     };
   };
   window.p3TestOnlySetColumns=setColumns;
   setColumns(fixture.intervals);
 },{base,fixture});
 // One disposable browser response seam; tracked production modules remain byte-identical.
 // If module shape changes, fail rather than silently testing an unrelated resolver.
 let patched=0;
 await page.route(url=>url.pathname==="/src/cartography/cells.ts",async route=>{
   const response=await route.fetch();
   const original=await response.text();
   const marker="export function underground(p) {";
   assert.equal(original.split(marker).length,2);
   const body=original.replace(marker,`${marker}
    const p3TestOnly = globalThis.p3TestOnlyInterval?.(p);
    if (p3TestOnly !== undefined) return p3TestOnly;
   `);
   patched++;
   await route.fulfill({response,body});
 });
 await page.goto("/?studio=2"); await ready(page);
 assert.equal(patched,1);
 const result=await page.evaluate(async fixture=>{
   const {V,mesh}=await import("/src/art.ts");
   const {BoxGeometry}=await import("/node_modules/.vite/deps/three.js");
   const {underground}=await import("/src/cartography/cells.ts");
   const {phys,scene,world}=debug;
   const [xmin,xmax]=fixture.x,[zmin,zmax]=fixture.z;
   const cx=(xmin+xmax)/2,cz=(zmin+zmax)/2,w=xmax-xmin,d=zmax-zmin;
   const box=(x,y,z,a,b,c,color)=>{
    phys.box(x,y,z,a,b,c);
    const art=mesh(scene,new BoxGeometry(a,b,c),color);art.position.set(x,y,z);
   };
   const upper=fixture.intervals[0],lower=fixture.intervals[1];
   const gap=upper.floor-lower.ceiling;
   // Solid intervening rock volume, not a duplicated floor-paper or diagonal stair.
   box(cx,lower.floor-.25,cz,w,.5,d,0x6f6561);
   box(cx,lower.ceiling+gap/2,cz,w,gap,d,0x716866);
   box(cx,upper.ceiling+.4,cz,w,.8,d,0x746965);
   for(const row of fixture.intervals)for(const edge of [zmin,zmax])
     box(cx,(row.floor+row.ceiling)/2,edge,w,row.ceiling-row.floor,.3,0x6a6762);
   phys.world.updateSceneQueries();
   const verify=(rows)=>rows.flatMap(c=>[116.5,122.5,128.5].flatMap(x=>[-1.6,0,1.6].map(dz=>{
     const z=cz+dz,p=new V(x,c.floor+.02,z);
     const stand=phys.canStand(p),floor=phys.surface(x,c.floor,z);
     const head=phys.ray(new V(x,c.floor+.10,z),new V(0,1,0),8)+.10;
     const view=world.locate(p,0);
     return {id:c.id,expectedFloor:c.floor,expectedLayer:c.layer,x,z,stand,floor,head,
             moduleId:underground(p)?.id??null,actualLayer:view.layer,actualRegion:view.region};
   })));
   const direct=verify(fixture.intervals);
   window.p3TestOnlySetColumns(fixture.intervals.slice().reverse());
   const reordered=verify(fixture.intervals);
   let reject=false;
   try{window.p3TestOnlySetColumns([upper,{...lower,ceiling:-11}]);}catch(e){reject=String(e).includes("insufficient rock");}
   const divider=[];
   for(const x of [116.5,122.5,128.5]){
    const insideRock=new V(x,(upper.floor+lower.ceiling)/2,cz);
    const downFromUpper=phys.ray(new V(x,upper.floor+.4,cz),new V(0,-1,0),21);
    divider.push({x,lowerCeiling:lower.ceiling,upperFloor:upper.floor,downFromUpper,
     resolverIsNull:underground(insideRock)===null,colliderRefusesStand:!phys.canStand(insideRock)});
   }
   const outside=new V(xmin-1,upper.floor+.02,cz);
   return {direct,reordered,divider,gap,overlapRejected:reject,outsideNoNewRegion:!world.identify(outside).includes("p3-stack"),
     oldSavePreserved:localStorage.getItem("windstars.save.2")==="two-interval-original-slot-guard"};
 },fixture);
 assert.deepEqual(result.direct,result.reordered);
 assert(result.direct.length===18&&result.direct.every(r=>r.stand&&Math.abs(r.floor-r.expectedFloor)<.02&&Math.abs(r.head-5)<.02&&r.moduleId===r.id&&r.actualRegion.endsWith(r.id)&&r.actualLayer===r.expectedLayer),JSON.stringify(result.direct));
 assert(result.divider.every(r=>r.resolverIsNull&&r.colliderRefusesStand&&Math.abs(r.downFromUpper-.4)<.02));
 assert(result.gap===7&&result.overlapRejected&&result.outsideNoNewRegion&&result.oldSavePreserved);
 const receipt={scope:"temporary browser-only resolver adapter and real game collision fixtures; no production cell/shell/navigation/save changes",originalTrialReplayed:false,...result};
 console.log(JSON.stringify(receipt,null,2));
 if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(receipt,null,2)+"\n");
},{viewport:{width:760,height:420},isMobile:false,hasTouch:false});
