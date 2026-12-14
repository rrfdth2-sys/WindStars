import assert from "node:assert/strict";
import {readFileSync,writeFileSync} from "node:fs";
import {loadForge} from "../tools/forge-loader.mjs";
import {withBrowser,manual,ready} from "./browser.mjs";
const entry="/studio/forge/volume-continuous.ts";
const {compileContinuousTrialColumns:compile}=await loadForge(entry);
const U="p3-generated-ramp-upper",D="p3-generated-ramp-lower";
const round=x=>Math.round(x*1000)/1000;
function inputs(sets=[{id:U,layer:"L-1",bottom:-5,top:0,rise:.16},{id:D,layer:"L-2",bottom:-17,top:-12,rise:.16}],width=6,depth=4) {
 const cells=[],corners=new Map();
 for(let x=112;x<112+width;x++)for(let z=153;z<153+depth;z++){
   const intervals=[];
   for(const {id,layer,bottom,top,rise,ceilingRise=rise} of sets) {
     intervals.push({id,layer,floor:round(bottom+(x-111.5)*rise),ceiling:round(top+(x-111.5)*ceilingRise)});
     for(const [u,v] of [[x,z],[x+1,z],[x+1,z+1],[x,z+1]])corners.set([id,u,v].join(":"),
       {id,x:u,z:v,floor:round(bottom+(u-112)*rise),ceiling:round(top+(u-112)*ceilingRise)});
   }
   cells.push({x,z,intervals});
 }
 return [{schema:"windstars.lab.cave-columns.1",purpose:"isolated-dry-lab",cells},
         {schema:"windstars.lab.cave-corners.1",purpose:"isolated-dry-lab",corners:[...corners.values()]}];
}
const run=(pair)=>compile(...pair.map(x=>JSON.stringify(x)));
const trial=inputs(),res=await run(trial);
const flipped=structuredClone(trial);flipped[0].cells.reverse().forEach(c=>c.intervals.reverse());flipped[1].corners.reverse();
const same=await run(flipped);
assert.deepEqual(res.positions,same.positions);assert.deepEqual(res.indices,same.indices);
assert.equal(res.columnCount,24);assert.equal(res.cornerCount,70);assert.equal(res.seamPairs,76);
assert.equal(res.lookup(114.2,-9,154.5),null);
assert.equal(res.lookup(114.2,-16.3,154.5)?.layer,"L-2");
assert(Math.abs(res.lookup(114.2,-4.5,154.5)?.floor - (-5+.16*2.2))<.00001);
const edgeCounts=new Map();
for(let i=0;i<res.indices.length;i+=3) {
 const point=j=>res.positions.slice(j*3,j*3+3).join(",");
 const ring=res.indices.slice(i,i+3).map(point);
 for(let j=0;j<3;j++){
   const edge=[ring[j],ring[(j+1)%3]].sort().join("/");
   edgeCounts.set(edge,(edgeCounts.get(edge)??0)+1);
 }
}
assert([...edgeCounts.values()].every(n=>n===2),"closed volumes require exactly two owned faces per edge");
const flat=await run(inputs([{id:U,layer:"L-1",bottom:-5,top:0,rise:0},{id:D,layer:"L-2",bottom:-17,top:-12,rise:0}]));
assert.equal(flat.seamPairs,76);assert.equal(flat.lookup(114,-4.5,154.5)?.floor,-5);
const adjust=f=>{const q=structuredClone(trial);f(q);return q};
function mutateCorner(q,fn){fn(q[1].corners.find(r=>r.x===112&&r.z===153&&r.id===U));}
await assert.rejects(run(adjust(q=>q[1].corners.push({...q[1].corners[0],floor:-5.02}))),/CONTINUOUS_DUPLICATE_CORNER/);
await assert.rejects(run(adjust(q=>q[1].corners.pop())),/CONTINUOUS_MISSING_CORNER/);
await assert.rejects(run(adjust(q=>mutateCorner(q,c=>c.floor=-3))),/CONTINUOUS_CLEARANCE|CONTINUOUS_NONPLANAR/);
await assert.rejects(run(adjust(q=>mutateCorner(q,c=>c.floor=-2.1))),/CONTINUOUS_CLEARANCE/);
await assert.rejects(run(adjust(q=>mutateCorner(q,c=>c.floor=-8.001))),/CONTINUOUS_HEIGHT/);
await assert.rejects(run(adjust(q=>mutateCorner(q,c=>c.floor=-5.01))),/CONTINUOUS_NONPLANAR/);
await assert.rejects(run(inputs([{id:U,layer:"L-1",bottom:-5,top:0,rise:.25},{id:D,layer:"L-2",bottom:-17,top:-12,rise:.25}],2,1)),/CONTINUOUS_GRADE/);
await assert.rejects(run(inputs([{id:U,layer:"L-1",bottom:-5.4,top:-.4,rise:.2},{id:D,layer:"L-2",bottom:-16.85,top:-11.85,rise:-.2}],2,1)),/CONTINUOUS_ROCK_SEPARATOR/);
const pure={columns:res.columnCount,cornerCount:res.cornerCount,seamPairs:res.seamPairs,triangles:res.indices.length/3,
 watertightEdgeCount:edgeCounts.size,reverseDeterministic:true,flatCompatibility:true,negativeCases:8};
console.log(JSON.stringify({pure}));
if(process.argv.includes("--pure"))process.exit(0);
const {compiler,assertReady}=await loadForge();
const districts=assertReady(compiler()(JSON.parse(readFileSync("studio/examples/mountain-volume-lab.json","utf8"))));
await withBrowser(async page=>{
 await manual(page);
 await page.addInitScript(d=>{
  localStorage.setItem("windstars.save.2","continuous-lab-preserve-other-slot");
  sessionStorage.setItem("windstars.studio.trial.2",JSON.stringify({districts:d,id:d[0].id,start:d[0].start,hour:12,weather:0}));
 },districts);
 await page.goto("/?studio=2");await ready(page);
 const receipt=await page.evaluate(async({entry,trial})=>{
  const {compileContinuousTrialColumns}=await import(/* @vite-ignore */ entry);
  const {BufferGeometry,Float32BufferAttribute}=await import("/node_modules/.vite/deps/three.js");
  const {mesh,V}=await import("/src/art.ts");
  const {scene,phys,world}=debug;
  const q=await compileContinuousTrialColumns(...trial.map(x=>JSON.stringify(x)));
  const g=new BufferGeometry();g.setAttribute("position",new Float32BufferAttribute(q.positions,3));g.setIndex(q.indices);g.computeVertexNormals();
  const draw=mesh(scene,g,0x70675f);draw.name="p3-test/continuous-column-shell";
  phys.shell(q.positions,q.indices,0);phys.world.updateSceneQueries();
  const faces=[];
  for(const y of [-5,-17])for(const x of [113.98,114,114.02,115.98,116,116.02]){
   const z=154.5,floor=y+(x-112)*.16;
   const p=new V(x,floor+.02,z),shape=q.lookup(x,floor+.02,z);
   faces.push({x,z,nominalY:floor,actualY:phys.surface(x,floor,z),stand:phys.canStand(p),
     head:phys.ray(new V(x,floor+.09,z),new V(0,1,0),7)+.09,layer:shape?.layer??null,native:world.layer(p)});
  }
  const paths=[];
  for(const y of [-5,-17]){
   const z=154.5,start=112.6,p=new V(start,y+(start-112)*.16+.02,z);phys.warp(p);
   let ticks=0,loss=0,closedAir=true,maxError=0;
   for(;ticks<180&&p.x<117.3;ticks++){
    phys.move(p,new V(2.35,-.2,0),ticks/60);
    maxError=Math.max(maxError,Math.abs(p.y-(y+(p.x-112)*.16)));
    closedAir&&=q.lookup(p.x,p.y,p.z)?.layer===(y===-5?"L-1":"L-2");
    if(!phys.grounded)loss++;
   }
   paths.push({y,ticks,loss,closedAir,maxError,end:p.toArray(),ground:phys.grounded});
  }
  const open=phys.ray(new V(113.5,-5+.24+1.4,154.5),new V(1,0,0),6);
  return {faces,paths,open,divider:q.lookup(114,-8,154.5)===null,meshVisible:draw.visible,
     preserveOldSlot:localStorage.getItem("windstars.save.2")==="continuous-lab-preserve-other-slot",
     physicalTriangles:g.index.count/3};
 },{entry,trial});
 assert(receipt.faces.every(p=>p.stand&&Math.abs(p.nominalY-p.actualY)<.02&&Math.abs(p.head-5)<.02&&p.layer===(p.nominalY> -10?"L-1":"L-2")),JSON.stringify(receipt.faces));
 assert(receipt.paths.every(p=>p.ticks<180&&p.ground&&p.closedAir&&p.maxError<.09&&p.end[0]>=117.3),JSON.stringify(receipt.paths));
 assert(Math.abs(receipt.open-4.5)<.02);assert(receipt.divider&&receipt.meshVisible&&receipt.preserveOldSlot&&receipt.physicalTriangles===pure.triangles);
 const out={scope:"isolated geometry only; same Three/Rapier shell; native region/save unchanged and no formal road",pure,...receipt};
 console.log(JSON.stringify(out,null,2));
 if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(out,null,2)+"\n");
},{viewport:{width:760,height:420},isMobile:false,hasTouch:false});
