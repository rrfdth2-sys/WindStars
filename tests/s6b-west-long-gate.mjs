import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync,writeFileSync,existsSync } from "node:fs";
import { resolve } from "node:path";
import { withBrowser,manual,ready,steps } from "./browser.mjs";
const [archive,original,spec,candidate,prefix]=process.argv.slice(2);
if(!prefix)throw Error("WEST-LONG OLD-ROOT ORIGINAL-WEST-DISTRICTS PHASE-PLAN [--baseline|DISTRICTS] REPORT");
const root=process.cwd(), old=resolve(archive), dst=resolve(prefix);
const read=f=>JSON.parse(readFileSync(f,"utf8"));
const sha=o=>createHash("sha256").update(JSON.stringify(o)).digest("hex");
const plan=read(spec), prior=read(original);
assert.equal(sha(prior),"d35c5efb0230ec5716c307c3d48e4824490692d689c2a1b5be94b0afd098302c");
const stage=prior.find(d=>d.caveStudy), base=prior.filter(d=>!d.caveStudy);
const guard="west-long-original-slot-untouched";
async function observe(dir,data,id,fixture){
  let answer;
  process.chdir(dir);
  try{
    await withBrowser(async page=>{
      await manual(page);
      await page.addInitScript(({data,id,start,guard})=>{
        localStorage.setItem("windstars.save.2",guard);
        sessionStorage.setItem("windstars.studio.trial.2",JSON.stringify({districts:data,id,start,hour:10.5,weather:0}));
      },{data,id,start:plan.start,guard});
      await page.goto("/?studio=2");
      await ready(page);
      await steps(page,70);
      answer=await page.evaluate(async ({fixture,plan,guard,selection})=>{
        const {sections,mineX}=await import("/src/world/strata.ts");
        const {pool,baseWater}=await import("/src/cartography/water/map.ts");
        const {layout}=await import("/src/cartography/layout.ts");
        const {phys,scene,world,p,waters}=debug, V=(...xyz)=>p.clone().set(...xyz);
        const source=(d)=>{
          for(let i=1;i<sections.length;i++){
            const [a,h,w]=sections[i-1],[b,k,v]=sections[i];
            if(d<a||d>b)continue;
            const r=(d-a)/(b-a);
            return [h+(k-h)*r,w+(v-w)*r];
          }
        };
        const sampled=[],rays=[], water=[], unique=new Set(), tol=.000025;
        const sample=(kind,x,y,z)=>{
          const tag=[x,y,z].map(n=>n.toFixed(4)).join(",");
          if(unique.has(tag))return;
          unique.add(tag);
          const q=V(x,y,z),loc=world.locate(q,.775),old=world.restore(loc),
            w=pool(q,2), stand=phys.canStand(q,!!w&&y<w.surfaceY-.08);
          sampled.push([kind,q.toArray(),loc,stand,old?.toArray()??null]);
        };
        const witness=(x,y,z,a,b)=>{
          phys.stream(V(x,y,z));
          const t=phys.ray(V(x,y,z),V(a,0,b),6.8);
          const at=t<6.799999?source(-z-b*t):null;
          const g=t<6.799999?waters.sample(V(x+a*t,y,z+b*t),2,.14):null;
          rays.push([x,y,z,a,b,t,at?y-at[0]:null,g?y-g.surfaceY:null]);
        };
        const occupancy=(x,y,z)=>{
          const col=waters.sample(V(x,y,z),1.7,.15);
          water.push(col?[col.body.id,col.surfaceY,col.bedY,col.current.x,col.current.y,col.current.z]:null);
        };
        for(let s=0;s<=336;s++){
          const d=38+.5*s, a=source(d);
          if(!a)continue;
          const [y,w]=a;
          if(!fixture){
            const offsets=[-w-.13,-w+.11,-w+.245,-w+.305,-w+.39,-w+.50,-w*.65,-w*.33,0,w*.33,w*.65,w-.5,w-.39,w-.305,w-.245,w-.11,w+.13];
            for(const u of offsets)sample("section-foot",mineX+u,y,-d);
            if(d>=147&&d<=189){
              for(const u of [-9.91,-9.62,-8.53,-7.13,-5.5,-3.72,-1.54,0,1.87,3.39,5.18,7.56,8.95,9.66,9.95])
                for(const h of [y+.11,y+.43,y+1.3,y+2.32,-28.61,-27.58,-27.16,-26.98])
                  if(h>=y-.06 && h<-26.85)sample("wet-volume",mineX+u,h,-d);
            }
          }
          if(s%3===0){
            for(const u of [-w+.31,-w+.62,0,w-.62,w-.31])for(const h of [.62,1.67])
              for(const [dx,dz] of [[-1,0],[1,0],[0,-1],[0,1]])witness(mineX+u,y+h,-d,dx,dz);
            for(const dx of [-w+.34,-w*.39,0,w*.37,w-.29])
              for(const yy of [y+.16,y+.93,y+2.57,-29.24,-27.21,-26.92,-24.58])occupancy(mineX+dx,yy,-d);
          }
        }
        for(const s of [55.99,56.01,73.99,74.01,78.99,79.01,102.99,103.01,107.99,108.01,125.98,126.02,141.99,142.01,146.99,147.01,167.31,168.01,168.69,174.99,175.01,188.99,189.01,203.45,205.99]){
          const [y,w]=source(s);
          if(!fixture)for(const u of [-w+.313,-w*.39,0,w*.36,w-.314])
            for(const h of [y,-31.15,-29.2,-27.3])
              if(h>=y-.19&&h<=y+4.6)sample("old-seam",mineX+u,h,-s);
        }
        if(!fixture)for(const [x,y,z] of plan.checkpoints)sample("reference-portal",x,y,z);
        const faults=[],count={legal:0,negative:0,wetLegal:0,wetNegative:0}, max={all:0};
        for(const [kind,xyz,loc,stand,was] of fixture?.points??sampled){
          const q=V(...xyz), wet=pool(q,2), now=phys.canStand(q,!!wet&&q.y<wet.surfaceY-.08), out=world.restore(loc);
          was?count.legal++:count.negative++;
          if(kind==="wet-volume")was?count.wetLegal++:count.wetNegative++;
          const drift=was&&out?out.distanceTo(V(...was)):null;
          if(drift!==null)max.all=Math.max(max.all,drift);
          if(!!out!==!!was||now!==stand||out&&(drift>tol||world.identify(out)!==loc.region||world.layer(out)!==loc.layer||world.locate(out,loc.yaw).yaw!==loc.yaw))
            faults.push({kind,xyz,loc,stand,was,out:out?.toArray()??null,now,drift});
        }
        let mesh;
        scene.traverse(m=>{
          if(m.isMesh&&m.material?.uniforms?.originX?.value===-144&&m.geometry?.index&&m.geometry?.attributes?.color)mesh=m;
        });
        if(!mesh)throw Error("actual original West shell unavailable");
        const sums=async (a)=>[...new Uint8Array(await crypto.subtle.digest("SHA-256",a))].map(n=>n.toString(16).padStart(2,"0")).join("");
        const geom={pos:await sums(mesh.geometry.attributes.position.array),idx:await sums(new Uint32Array(mesh.geometry.index.array)),
          color:await sums(mesh.geometry.attributes.color.array),triangles:mesh.geometry.index.count/3};
        let bound=false;
        for(const c of phys.world.colliders.getAll()){
          const s=c.shape;
          if(c.translation().x===-144&&s.vertices?.length===mesh.geometry.attributes.position.count*3&&s.indices?.length===mesh.geometry.index.count)
            bound ||= (await sums(s.vertices))===geom.pos&&(await sums(s.indices))===geom.idx;
        }
        if(!bound)throw Error("West mesh and actual collider must share exact vertices/indices");
        const keep=[baseWater,layout,world.markers.map(m=>[m.id,m.layer,m.at.toArray()]),
          [...world.origins].filter(([id])=>!["windstars.base.network."+plan.area,"windstars.base.network.selenite-west-study"].includes(id)).map(([id,v])=>[id,v.toArray()]),
          phys.carriers.map(c=>c.line)];
        const oldShort=scene.getObjectByName("network/west-study");
        const short=oldShort?await sums(oldShort.geometry.attributes.position.array):null;
        if(localStorage.getItem("windstars.save.2")!==guard)throw Error("touched original slot");
        return {selection,points:sampled,rays,water,keep,geom,short,stats:mesh.userData.westSweep??null,faults,count,max};
      },{fixture,plan,guard,selection:id});
    });
  }finally {process.chdir(root);}
  return answer;
}
const shape=r=>({water:sha(r.water),wet:r.water.filter(Boolean).length,protected:sha(r.keep),geom:r.geom,short:r.short,stats:r.stats});
if(candidate==="--baseline"){
  const f=await observe(old,prior,stage.id,null), no=await observe(old,prior,base[0].id,null);
  assert.deepEqual(f.faults,[]);assert.deepEqual(no.faults,[]);
  const reference={phase:sha(plan),control:shape(no),active:shape(f),points:f.points,rays:f.rays,tallies:f.count};
  if(existsSync(dst+".fixture.json"))assert.deepEqual(reference,read(dst+".fixture.json"));
  else writeFileSync(dst+".fixture.json",JSON.stringify(reference)+"\n");
  console.log("FROZEN",sha(reference),JSON.stringify({points:f.points.length,rays:f.rays.length,water:f.water.length,old:reference.active,tallies:f.count}));
}else{
  const fixed=read(dst+".fixture.json"), data=read(candidate);
  assert.equal(fixed.phase,sha(plan));
  const off=await observe(root,data,base[0].id,null);
  assert.deepEqual(shape(off),fixed.control,"no current authored map selected");
  const v=await observe(root,data,plan.area,fixed);
  const hit={same:0,tiny:0,maxTiny:0,high:0,faults:[]};
  for(const [i,n] of v.rays.entries()){
    const o=fixed.rays[i];
    assert.deepEqual(n.slice(0,5),o.slice(0,5));
    const d=Math.abs(n[5]-o[5]);
    if(!d)hit.same++;
    else if(d<=.000025){hit.tiny++;hit.maxTiny=Math.max(d,hit.maxTiny)}
    else if((n[6]??Infinity)>=2.7&&(o[6]??Infinity)>=2.7 &&
      (n[7]??Infinity)>=2.23&&(o[7]??Infinity)>=2.23)hit.high++;
    else hit.faults.push({old:o,new:n,d});
  }
  const report={data:sha(data),fixture:sha(fixed),before:fixed.active,after:shape(v),footFaults:v.faults,max:v.max,counts:v.count,contacts:hit};
  writeFileSync(dst+".result.json",JSON.stringify(report,null,2)+"\n");
  assert.deepEqual(v.faults,[],"do not relocate old West feet");
  assert.deepEqual(hit.faults,[],"do not narrow old dry or wet lower envelope");
  assert.equal(v.short,fixed.active.short,"accepted older V2 west geometry unchanged");
  const newMask=shape(v);
  assert.equal(newMask.water,fixed.active.water);
  assert.equal(newMask.protected,fixed.active.protected);
  assert(v.stats&&v.geom.triangles>fixed.active.geom.triangles,"must actually generate the selected upper shell");
  console.log("PASS",JSON.stringify(report));
}
