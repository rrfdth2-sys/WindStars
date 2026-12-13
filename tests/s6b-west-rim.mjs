// Preserve V1's full old West shell, contacts and its current water field.
// This test is entirely synthetic; no user's save is loaded or moved.
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { resolve } from "node:path";
import { withBrowser, manual } from "./browser.mjs";
import {loadForge} from "../tools/forge-loader.mjs";

const [archive,proof,newFile,report]=process.argv.slice(2);
if(!report)throw Error("s6b-west-rim.mjs PRIOR-ARCHIVE PRIOR-DISTRICTS [--baseline|CANDIDATE-DISTRICTS] REPORT");
const here=process.cwd(), sealed=resolve(archive), dest=resolve(report);
const json=f=>JSON.parse(readFileSync(f,"utf8"));
const digest=value=>createHash("sha256").update(JSON.stringify(value)).digest("hex");
const prior=json(proof);
assert.equal(digest(prior),"4733dae48ba5e6d8c95f595e7d91c0b3c2f610c528630f0d2a0e9af6d1dd111f");
const next=newFile==="--baseline" ? null : json(newFile);
if(next) {
  const {westRoofOccludes: test}=await loadForge("/src/cartography/west-rim.ts");
  const cave={x:-142.28,y:-7.12,z:-90.7};
  assert.equal(test(cave,{x:-141.33743,y:0,z:-93.23768}),true,"measured ceiling witness");
  assert.equal(test(cave,{x:-134.57,y:0,z:-96.24}),true,"enclosed upper-wall witness");
  assert.equal(test(cave,{x:-121,y:0,z:-96.24}),false,"past the closed walls");
  assert.equal(test({x:-8.75,y:7.95,z:65.4},{x:14.5,y:0,z:44.1}),false,"upper lake");
  assert.equal(test({x:17.15,y:-2.07,z:47.7},{x:19.2,y:0,z:49.2}),false,"underside lake");
  assert.equal(test({x:-84,y:-29.21,z:-176},{x:-85,y:0,z:-179}),false,"east dive");
  assert.equal(test(cave,{x:-148.6,y:-9.729,z:-96}),false,"shallow West water under its own ceiling");
}
const guard="windstars-west-art-fixture-private-slot-unchanged";
async function collect(cwd, data, style) {
  let receipt;
  process.chdir(cwd);
  try {
    await withBrowser(async page=>{
      await manual(page);
      const chosen=data.find(d=>d.caveStudy?.west);
      const payload={id:chosen.id,districts:data,start:chosen.start,hour:10.5,weather:0};
      await page.addInitScript(({payload,guard})=>{
        sessionStorage.setItem("windstars.studio.trial.2",JSON.stringify(payload));
        localStorage.setItem("windstars.save.2",guard);
      },{payload,guard});
      await page.goto("/?studio=2");
      await page.waitForFunction(()=>window.debug&&window.tick,null,{timeout:120000});
      await page.evaluate(()=>tick(0));
      await page.waitForFunction(()=>document.body.dataset.ready==="1");
      const result=await page.evaluate(async(style)=>{
        const {scene,phys,p,world,waters}=debug;
        const { sections }=await import("/src/world/strata.ts");
        const { baseWater }=await import("/src/cartography/water/catalog.ts");
        const old=scene.getObjectByName("network/west-study");
        let west=null;
        scene.traverse(o=>{
          if(o.isMesh&&o.geometry?.attributes?.color&&o.material?.uniforms?.originX?.value===-144)west=o;
        });
        if(!old||!west)throw Error("Missing two West shell pieces");
        const sha=async(a)=>[...new Uint8Array(await crypto.subtle.digest("SHA-256",a))].map(b=>b.toString(16).padStart(2,"0")).join("");
        const visible=async(mesh)=>({
          positions:await sha(mesh.geometry.attributes.position.array),
          indices:await sha(new Uint32Array(mesh.geometry.index.array)),
          colors:await sha(mesh.geometry.attributes.color.array),
        });
        const hashes=[await visible(west),await visible(old)];
        const signatures=[];
        phys.world.forEachCollider(c=>{
          const ix=c.shape?.indices;
          if(ix?.length===west.geometry.index.count||ix?.length===old.geometry.index.count)
            signatures.push(c);
        });
        if(signatures.length!==2)throw Error("Could not identify original and preserved treatment collision faces: "+signatures.length);
        const collision=[];
        for(const c of signatures)
          collision.push([
            await sha(c.vertices()),await sha(c.indices()),
            [c.translation().x,c.translation().y,c.translation().z],
          ]);
        const tmp=(x,y,z)=>p.clone().set(x,y,z);
        const say=(a)=>Math.round(a*1e7)/1e7;
        const ceiling=[], sides=[], water=[];
        for(let i=0;i<=136;i++){
          const d=74.1+i*0.246,z=-d;
          const j=sections.findIndex(([depth])=>depth>=d);
          const [a,y,w]=sections[j-1], [b,vT,v]=sections[j];
          const s=(d-a)/(b-a),width=w+s*(v-w),base=y+(vT-y)*s;
          for (const q of [-.96,-.85,-.68,-.44,-.17,0,.17,.44,.68,.85,.96]){
            const x=-144+q*width;
            const rise=phys.ray(tmp(x,base+.184,z),tmp(0,1,0),18);
            const foot=phys.ray(tmp(x,base+.16,z),tmp(0,-1,0),.26);
            const identify=world.locate(tmp(x,base+.15,z),.731);
            ceiling.push([say(rise),say(foot),identify.region,identify.layer]);
          }
          for(const h of [.14,.43,.88,1.73,2.08,2.23,2.7,3.21,4.9,6.4,8.1,10.2])
            for(const s of [-1,1])for(const along of [0,.32]){
              const ray=phys.ray(tmp(-144,base+h,z),tmp(Math.sqrt(1-along*along)*s,0,along),15);
              sides.push(say(ray));
            }
          for(const x of [-152,-151.5,-151,-150.5,-150,-149.5,-149,-148.5,-148,-147.5,-147,-146,-144,-139,-135])
            for(const y of [-10.05,-9.9,-9.73,-9.67,-8.75])
              for(const time of [0.13,3.8,16.5]){
                const col=waters.sample(tmp(x,y,z),time);
                if(col)water.push([col.body.id,say(col.surfaceY),say(col.bedY),say(col.current.x),say(col.current.y),say(col.current.z)]);
                else water.push(null);
              }
        }
        const paint=west.material.userData.westRim===true;
        const mirror=scene.getObjectByName("s4/lake-and-river");
        if(paint!==style||(mirror.material.userData.westRoofClip===true)!==style)
          throw Error("Style or visual lake guard selection mismatch");
        const state={
          publicWater:baseWater,
          ids:[...world.origins].map(([k,v])=>[k,v.toArray()]),
          marks:world.markers.map(m=>[m.id,m.at.toArray(),m.layer]),
          carriers:phys.carriers.map(c=>[c.line?.id,c.line?.points]),
        };
        return {hashes,collision,ceiling,sides,water,state,paint,
          guard:localStorage.getItem("windstars.save.2")};
      },style);
      assert.equal(result.guard,guard);
      receipt={
        visibleVertexIndexColor:result.hashes,
        collisionMesh:result.collision,
        ceilingFootPoints:result.ceiling.length, ceilingAndFloor:digest(result.ceiling),
        lateralRayCount:result.sides.length, sideRays:digest(result.sides),
        waterProbes:result.water.length, wetSamples:result.water.filter(Boolean).length, waterCurrents:digest(result.water),
        identityAndTransit:digest(result.state),
      };
    });
  } finally {process.chdir(here);}
  return receipt;
}
const old=await collect(sealed,prior,false);
assert(old.wetSamples>0,"must really test shallow water, not only dry probes");
console.log("West rim truth surface / physics baseline",JSON.stringify(old));
if(next){
  const frozen=json("checks/s6b/west-rim-baseline.json");
  assert.deepEqual(old,frozen);
  assert.deepEqual(await collect(here,prior,false),frozen,"V1 remains unchanged with new runtime");
  const fresh=await collect(here,next,true);
  assert.deepEqual(fresh,frozen,"cannot pass West paint with altered wall, roof, wet boundary, route or save frame");
  console.log("PASS V1 and revised West exact original collision triangles, vertical/lateral ray contacts, whole shallow stream samples, identity and transit (style only)");
  writeFileSync(dest,JSON.stringify({candidate:digest(next),audit:fresh},null,2)+"\n",{flag:"wx"});
} else writeFileSync(dest,JSON.stringify(old,null,2)+"\n",{flag:"wx"});
