// Frozen west adit survey; authored cross-sections, NOT the east metre grid.
// Active overlay and disabled control share the exact old title, IDs, floors,
// dimension checks, and invented dry-foot fixtures. No saved user record.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { withBrowser, manual, ready, steps } from "./browser.mjs";
const hash=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
const read=f=>JSON.parse(readFileSync(f));
const [baseline, oldDistricts, selection, output]=process.argv.slice(2);
if (!output) throw Error("usage: s6b-west.mjs OLD-ROOT OLD-DISTRICTS (--baseline|NEW-DISTRICTS) REPORT");
const workdir=process.cwd(), dest=resolve(output), oldDir=resolve(baseline);
const controls=read(oldDistricts).filter(d=>!d.caveStudy);
assert.equal(hash(controls),"f66bbf1ceefa49b7f9b2aaac699fcee6c9c8ec2bd388cd4a7c9377cbe1603173");
const fresh=selection==="--baseline"?null:read(selection), sceneGuard="protected-original-west";
const fences=[
  {id:"selenite-fan", nz:[74.65,78.35], original:[74,79,3,10], preset:"natural"},
  {id:"selenite-throat",nz:[103.65,107.35],original:[103,108,10,4],preset:"abandoned"},
];
async function survey(cwd, districts, pick, fixture) {
  let done;
  process.chdir(cwd);
  try {
    await withBrowser(async page=>{
      await manual(page);
      const mounted=!!pick.caveStudy;
      await page.addInitScript(({id,districts,guard})=>{
        localStorage.setItem("windstars.save.2",guard);
        sessionStorage.setItem("windstars.studio.trial.2",JSON.stringify({
          id,districts,start:[-144,-9.7,-76.5,"L-1"],hour:10.5,weather:0
        }));
      },{id:pick.id,districts,guard:sceneGuard});
      await page.goto("/?studio=2");
      await ready(page);
      await steps(page,70);
      done=await page.evaluate(async ({fences,mounted,fixture})=>{
        const {phys,p,world,scene,waters}=debug;
        const {sections}=await import("/src/world/strata.ts");
        const {layout}=await import("/src/cartography/layout.ts");
        const {baseWater}=await import("/src/cartography/water/catalog.ts");
        const {studies}=await import("/src/cartography/active.ts");
        const oldShell=scene.getObjectByName("network/rock");
        const slice=scene.getObjectByName("network/west-study");
        let priorWest=null;
        scene.traverse(o=>{
          if(o.isMesh && o.material?.uniforms?.originX?.value === -144 &&
            o.geometry?.attributes?.color && o.geometry?.index)
            priorWest=o.geometry;
        });
        if(!priorWest)throw Error("Original west shell unavailable");
        async function arrayHash(bytes) {
          return [...new Uint8Array(await crypto.subtle.digest("SHA-256",bytes))]
            .map(x=>x.toString(16).padStart(2,"0")).join("");
        }
        const oldWestHash={
          position:await arrayHash(priorWest.attributes.position.array),
          index:await arrayHash(new Uint32Array(priorWest.index.array)),
          color:await arrayHash(priorWest.attributes.color.array),
        };
        if (!!slice!==mounted || studies.length!==Number(mounted)) throw Error("Wrong overlay selection");
        const make=(x,y,z)=>p.clone().set(x,y,z);
        const round=(v)=>Math.round(v*1e7)/1e7, rows=[], safe=[];
        const failures=[];
        const source={
          sections,
          baseWater,
          geometry:[
            oldShell.geometry.attributes.position.array.length,
            oldShell.geometry.index.array.length
          ],
          origins:[...world.origins].filter(([k])=>k!=="windstars.base.network.selenite-west-study")
            .map(([k,v])=>[k,v.toArray()]).sort((a,b)=>a[0].localeCompare(b[0])),
          markers:world.markers.map(m=>[m.id,m.layer,m.at.toArray()]),
          routes:phys.carriers.map(c=>[c.line?.id,c.line?.points]),
          layout
        };
        const count={};
        let max=0;
        function take(id,x,z,label) {
          const hint=make(x,-9.7,z);
          const loc=world.locate(hint,.731);
          if(loc.region!=="windstars.base.selenite"||loc.layer!=="L-1")
            return; // an old opening is not part of this dry region
          if(waters.sample(hint)) throw Error("protected dry test contacted water: "+hint.toArray());
          const stand=phys.canStand(hint), back=world.restore(loc);
          const xyz=hint.toArray(), got=back?.toArray().map(round)??null;
          rows.push({id,label,xyz,loc,old:got,stand});
          if(back&&stand) safe.push([id,label,xyz]);
        }
        function tally(id,label,ok,row) {
          const k=id+"/"+label;
          count[k]??={pass:0,fail:0};
          count[k][ok?"pass":"fail"]++;
          if(!ok)failures.push(row);
        }
        if(!fixture) {
          for(const f of fences) {
            // Test across both sides of isolation bounds, actual old vertical
            // panel contact, and walking strip. All heights from the old sections.
            const [a,b,l,r]=f.original, [from,to]=f.nz;
            for(let i=0;i<=23;i++) {
              const h=from-.28+(to-from+.56)*i/23;
              const width=l+(r-l)*(h-a)/(b-a);
              for(let j=-32;j<=32;j++)take(f.id,-144+j*(width-.26)/32,-h,"interior");
              for(const o of [.17,.23,.27,.289,.300,.312,.36,.44,.50])
                for(const s of [-1,1])take(f.id,-144+s*(width-o),-h,"rim");
            }
          }
        }
        for(const entry of fixture??rows) {
          const {id,label,xyz,loc,old,stand}=entry;
          const q=make(...xyz);
          const is=phys.canStand(q), moved=world.restore(loc);
          const stable=moved?world.locate(moved,loc.yaw):null;
          const wrong=world.restore({...loc,layer:"L-2"});
          const error=moved&&old?moved.distanceTo(make(...old)):null;
          if(error!==null)max=Math.max(max,error);
          const ok=is===stand && !wrong && (!!moved===!!old)
            &&(!moved || (error<.000025 && phys.canStand(moved)
              && stable.region===loc.region && stable.layer===loc.layer && stable.yaw===loc.yaw));
          tally(id,label+(old?"-legal":"-negative"),ok,{expected:entry,actual:moved?.toArray()??null,stand:is,stable,error});
        }
        let mesh=null;
        if(slice) {
          const position=slice.geometry.attributes.position.array;
          const ix=slice.geometry.index.array;
          const worldShape=[];
          phys.world.forEachCollider(c=>{if(c.shape?.indices?.length===ix.length)worldShape.push(c);});
          if(worldShape.length!==1)throw Error("Missing unique exact west solid mesh");
          const s=worldShape[0],key=new Map();
          function tri(p,j,w) {
            for(let i=0;i<j.length;i+=3) {
              const a=[j[i],j[i+1],j[i+2]].map(k=>[...p.slice(k*3,k*3+3)].join(":")).sort().join("|");
              const n=(key.get(a)??0)+w;
              if(n===0)key.delete(a); else key.set(a,n);
            }
          }
          tri(position,ix,1);
          tri(s.vertices(),s.indices(),-1);
          let rayMatches=0;
          for(const {xyz,old} of fixture) if(old){
            const [x,y,z]=xyz;
            const down=phys.ray(make(x,y+.31,z),make(0,-1,0),.41);
            if(Math.abs(y+.31-down-old[1])<.000025)rayMatches++;
          }
          mesh={
            three:ix.length/3,rapier:s.indices().length/3,mismatch:key.size,rayMatches,
            draw:slice.userData.survey
          };
        }
        return {rows,safe,source,max,count,failures,mesh,oldWestHash,guard:localStorage.getItem("windstars.save.2")};
      },{fences,mounted,fixture});
      assert.equal(done.guard,sceneGuard);
    });
  } finally {
    process.chdir(workdir);
  }
  return done;
}
const old=await survey(oldDir,controls,controls[0],null);
assert.equal(old.failures.length,0);
const receipt={
  gates:census(old),input:hash(old.rows),protected:hash(old.source),
  maxBaselineOldRayDiff:old.max,
};
function census(s){return {byType:s.count,legal:Object.entries(s.count).filter(([k])=>k.endsWith("-legal")).reduce((a,[,v])=>a+v.pass+v.fail,0),
  negative:Object.entries(s.count).filter(([k])=>k.endsWith("-negative")).reduce((a,[,v])=>a+v.pass+v.fail,0)};}
console.log("Frozen west L-1",JSON.stringify(receipt));
if(!fresh) {
  writeFileSync(dest,JSON.stringify(receipt,null,2)+"\n",{flag:"wx"});
} else {
  assert.deepEqual(receipt,read("checks/s6b/west-baseline.json"));
  const d=fresh.find(d=>d.caveStudy?.west?.length);
  assert(d,"missing dry West recipe");
  const off=await survey(workdir,fresh,controls[0],old.rows);
  assert.equal(off.failures.length,0);
  assert.equal(hash(off.source),receipt.protected,"disabled old global data differs");
  assert.deepEqual(off.oldWestHash,old.oldWestHash,"disabled overlay changed actual original west shell");
  console.log("PASS disabled unchanged complete old West vertex/index/color SHA-256",JSON.stringify(off.oldWestHash));
  const after=await survey(workdir,fresh,d,old.rows);
  assert.equal(hash(after.source),receipt.protected,"live old global data differs");
  assert.equal(after.mesh.mismatch,0);
  assert.equal(after.mesh.three,after.mesh.rapier);
  assert.equal(after.mesh.rayMatches,receipt.gates.legal);
  console.log("West candidate",hash(fresh), JSON.stringify(census(after)),
    "max original restore displacement (m)",after.max,"geometry",JSON.stringify(after.mesh));
  writeFileSync(dest,JSON.stringify({receipt,candidate:hash(fresh),after:{...after,rows:undefined,safe:undefined,source:undefined}},null,2)+"\n",{flag:"wx"});
  if(after.failures.length) {
    console.error("BLOCKED, stop expansion",JSON.stringify(after.failures.slice(0,6)));
    process.exitCode=2;
  }
}
