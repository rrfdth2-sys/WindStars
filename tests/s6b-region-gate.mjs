import assert from "node:assert/strict";
import { readFileSync,writeFileSync,existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { resolve } from "node:path";
import { withBrowser, manual, ready, steps } from "./browser.mjs";

// Freeze original geometry and invented location records before running ANY
// candidate. The fixture never reads real saves, resets storage or migrates.
const [root,control,recipe,target,prefix]=process.argv.slice(2);
if (!prefix) throw Error("s6b-region-gate ROOT ORIGINAL-DISTRICTS PHASE [--baseline|DISTRICTS] OUTPUT");
const read=f=>JSON.parse(readFileSync(f,"utf8"));
const sha=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
const home=process.cwd(), oldRoot=resolve(root), base=read(control).filter(d=>!d.caveStudy);
const phase=read(recipe), dest=resolve(prefix);
const targetIds=phase.zones.map(z=>z.target), one=phase.start;
assert.equal(sha(base),"f66bbf1ceefa49b7f9b2aaac699fcee6c9c8ec2bd388cd4a7c9377cbe1603173");
const fixture= target==="--baseline" ? null : read(dest+".fixture.json");
if(fixture) {
  assert.equal(fixture.phase,sha(phase),"survey geometry/phase parameters must match the frozen fixture");
  assert.equal(fixture.control,sha(base));
  assert.deepEqual(read(target).filter(d=>!d.caveStudy),base);
}
const guard=JSON.stringify({id:"private-old-position-untouched",slot:"prior",progress:[17,1,2]});

async function observe(dir, districts, id, rows=null) {
  let answer;
  process.chdir(dir);
  try {
    await withBrowser(async page=>{
      await manual(page);
      await page.addInitScript(({districts,id,start,guard})=>{
        localStorage.setItem("windstars.save.2",guard);
        sessionStorage.setItem("windstars.studio.trial.2",JSON.stringify({districts,id,start,hour:10.5,weather:0}));
      },{districts,id,start:one,guard});
      await page.goto("/?studio=2");
      await ready(page);
      await steps(page,75);
      answer=await page.evaluate(async ({rows,targetIds,probes,guard,selection,phase})=>{
        const {cells,cellAt,openJoin}=await import("/src/cartography/cells.ts");
        const {layout}=await import("/src/cartography/layout.ts");
        const {baseWater}=await import("/src/cartography/water/catalog.ts");
        const {pool}=await import("/src/cartography/water/map.ts");
        const {studies}=await import("/src/cartography/active.ts");
        const {phys,p,scene,world,waters,game}=debug, V=(...xyz)=>p.clone().set(...xyz);
        const epsilon=.000025;
        const sampled=[], unique=new Set(), shore=new Set(), tallies={};
        const area=phase.area, selected=studies.some(d=>d.id===area), marker=world.markers.map(m=>[m.id,m.title,m.layer,m.at.toArray()]);
        if(localStorage.getItem("windstars.save.2")!==guard)throw Error("old slot touched");
        const origins=[...world.origins].filter(([k])=>k!=="windstars.base.network."+area).map(([k,v])=>[k,v.toArray()]);
        const transit=phys.carriers.map(c=>[
          c.line?.id,c.line?.kind,c.line?.points,c.stops?.map(s=>[s.position?.toArray?.(),s.yaw,s.safe?.toArray?.()]),
        ]);
        const protectedState=[marker,origins,layout,baseWater,transit];
        function add(c,x,z,kind){
          if(cellAt(x,z)!==c)return;
          const hash=x.toFixed(4)+","+z.toFixed(4);
          if(unique.has(hash))return;
          unique.add(hash);
          const xyz=[x,c.floor(x,z),z],q=V(...xyz),
            loc=world.locate(q,0.613), back=world.restore(loc),
            stand=phys.canStand(q);
          sampled.push([kind,c.id,xyz,loc,stand,back?.toArray()??null]);
        }
        function addWetColumn(c,x,z) {
          if(cellAt(x,z)!==c)return;
          const bed=c.floor(x,z), w=waters.sample(V(x,bed+.25,z),2,.1)??waters.sample(V(x,bed+1.15,z),2,.1);
          if(!w||w.depth<.6)return;
          const heights=[bed+.13,bed+.34,bed+.68,bed+1.23,bed+2.13,w.surfaceY-.75,w.surfaceY-.234,w.surfaceY-.113,w.surfaceY+.06];
          for(const y of heights){
            if(y<bed||y>w.surfaceY+.1||y>=bed+c.height-.12)continue;
            const key=x.toFixed(4)+","+y.toFixed(4)+","+z.toFixed(4);
            if(unique.has(key))continue;
            unique.add(key);
            const q=V(x,y,z),loc=world.locate(q,0.714), wet=pool(q,2),swim=!!wet&&y<wet.surfaceY-.08;
            const stand=phys.canStand(q,swim),back=world.restore(loc);
            sampled.push(["water-column",c.id,q.toArray(),loc,stand,back?.toArray()??null]);
          }
        }
        const dirs=[[-1,0],[1,0],[0,-1],[0,1]];
        let touchedCells=0;
        for(const c of cells.values()){
          const x=c.x+.5,z=c.z+.5;
          if(!targetIds.includes(c.id)||c.open||c.shaft||c.exit)continue;
          touchedCells++;
          if(!rows){
            add(c,x,z,"center");
            if(phase.stage==="C")for(const dx of [-.468,-.241,0,.241,.468])for(const dz of [-.468,-.241,0,.241,.468]){
              if(dx===0||dz===0||Math.abs(dx)===Math.abs(dz))addWetColumn(c,x+dx,z+dz);
            }
            for(const u of [.13,.32,.475]) {
              for(const [dx,dz] of dirs)add(c,x+u*dx,z+u*dz,"edge");
              for(const dx of [-u,u])for(const dz of [-u,u])add(c,x+dx,z+dz,"corner");
            }
          }
          for(const [dx,dz] of dirs){
            const peer=cellAt(x+dx,z+dz),below=peer && peer.layer!==c.layer;
            if(!peer||peer.id!==c.id||below){
              if(!rows)for(const off of (peer?[.011,.038,.14,.32]:[.015,.18,.28,.295,.31,.37,.43]))for(const side of [-.36,0,.36]){
                const r=.5-off;
                add(c,x+dx*r-dz*side,z+dz*r+dx*side,below?"layer-boundary":peer||openJoin(c,dx)?"old-seam":"old-wall");
                if(peer)add(peer,x+dx*(.5+off)-dz*side,z+dz*(.5+off)+dx*side,"adjacent-original");
              }
            }
          }
          if(c.x%3===0||c.z%4===0)shore.add(c);
        }
        if(!rows)for(const [x,y,z] of probes){
          const q=V(x,y,z),loc=world.locate(q,.718),back=world.restore(loc);
          const wet=waters.sample(q,2,.1);
          sampled.push([wet?"wet-edge":"protected-route",loc.region,q.toArray(),loc,phys.canStand(q,!!wet && y<wet.surfaceY-.08),back?.toArray()??null]);
        }
        const faults=[];
        let maxDiff=0,priorMax=0;
        for(const [kind,zone,xyz,loc,stand,before] of rows??sampled) {
          const q=V(...xyz), got=world.restore(loc), wet=kind==="water-column"?pool(q,2):kind==="wet-edge"?waters.sample(q,2,.1):null,
            now=phys.canStand(q,!!wet && q.y<wet.surfaceY-.08);
          const key=kind+":"+(before?"legal":"reject");
          tallies[key]=(tallies[key]??0)+1;
          if(before&&got)maxDiff=Math.max(maxDiff,got.distanceTo(V(...before)));
          if(before)priorMax=Math.max(priorMax,q.distanceTo(V(...before)));
          if(!!got!==!!before || now!==stand || (got&&(
            got.distanceTo(V(...before))>epsilon ||
            world.identify(got)!==loc.region || world.layer(got)!==loc.layer ||
            world.locate(got,loc.yaw).yaw!==loc.yaw ||
            world.restore(world.locate(got,loc.yaw))?.distanceTo(got)>epsilon
          ))) faults.push({kind,zone,xyz,loc,stand,now,before,got:got?.toArray()??null});
        }
        const side=[],sideDetails=[],water=[];
        for(const c of shore){
          const x=c.x+.5,z=c.z+.5,y=c.floor(x,z);
          phys.stream(V(x,y,z));
          for(const h of [.42,1.05,1.66])for(const [a,b] of dirs){
            const ray=phys.ray(V(x,y+h,z),V(a,0,b),5.75);
            side.push(ray);
            const ex=x+a*ray,ez=z+b*ray,cell=cellAt(ex-a*.0001,ez-b*.0001)??cellAt(ex,ez);
            sideDetails.push([x,y+h,z,a,b,ray,ray<5.749999&&cell ? y+h-cell.floor(ex,ez):null]);
          }
          for(const d of [-.28,0,.28])for(const [dx,dz] of [[d,-d],[d,d]]) {
            const a=x+dx,b=z+dz,f=c.floor(a,b);
            for(const h of [-.3,0,.45,1.2,3.8]){
              const w=waters.sample(V(a,f+h,b),1.5,.12);
              water.push(w ? [w.body.id,w.surfaceY,w.bedY,w.depth,w.current.x,w.current.y,w.current.z] : null);
            }
          }
        }
        for(const [x,y,z] of probes)for(const dx of [-.52,-.17,.19,.51])for(const dy of [-.4,-.1,0,.4]) {
          const w=waters.sample(V(x+dx,y+dy,z),3.0,.12);
          water.push(w ? [w.body.id,w.surfaceY,w.bedY,w.depth,w.current.x,w.current.y,w.current.z] : null);
        }
        const shell=scene.getObjectByName("network/rock");
        const digest=async xs=>[...new Uint8Array(await crypto.subtle.digest("SHA-256",xs))].map(b=>b.toString(16).padStart(2,"0")).join("");
        const mesh={positions:await digest(shell.geometry.attributes.position.array),indices:await digest(new Uint32Array(shell.geometry.index.array)),
          colors:await digest(shell.geometry.attributes.color.array),triangles:shell.geometry.index.count/3};
        let same;
        for (const c of phys.world.colliders.getAll()) {
          const shape=c.shape;
          if(!shape.vertices || shape.vertices.length!==shell.geometry.attributes.position.array.length||!shape.indices||shape.indices.length!==shell.geometry.index.count)continue;
          if(await digest(shape.vertices)===mesh.positions&&await digest(shape.indices)===mesh.indices)same=true;
        }
        if(!same)throw Error("primary cave shell not byte-identical to actual Rapier mesh");
        const rise=Date.now();
        for(let i=0;i<90;i++)debug.simulate(1/60);
        if(localStorage.getItem("windstars.save.2")!==guard)throw Error("old slot changed during actual walking simulation");
        return {
          selection,selected,info:shell.userData.regionalShell??null,touchedCells,protectedState,
          samples:sampled,side,sideDetails,water,tallies,maxDiff,priorMax,faults,mesh,colliders:phys.world.colliders.len(),
          physicsCpu90ms:Date.now()-rise,
        };
      },{rows,targetIds,probes:phase.probes,guard,selection:id,phase});
    });
  } finally { process.chdir(home); }
  return answer;
}
const fingerprint=s=>({
  wet:s.water.filter(r=>r!==null).length,dry:s.water.filter(r=>r===null).length,water:sha(s.water),
  side:sha(s.side),sideCount:s.side.length,protect:sha(s.protectedState),areas:s.touchedCells,
});
if(!fixture){
  const s=await observe(oldRoot,base,base[0].id);
  assert.equal(s.selected,false);
  assert.deepEqual(s.faults,[],"old runtime repeated self-check");
  const rec={phase:sha(phase),control:sha(base),same:fingerprint(s),original:s.mesh,points:s.samples,tallies:s.tallies};
  if(existsSync(dest+".fixture.json"))assert.deepEqual(rec,read(dest+".fixture.json"),"refusing to overwrite frozen old points");
  else writeFileSync(dest+".fixture.json",JSON.stringify(rec)+"\n");
  const rays={sideSha:rec.same.side,rays:s.sideDetails};
  if(existsSync(dest+".rays.json"))assert.deepEqual(rays,read(dest+".rays.json"));
  else writeFileSync(dest+".rays.json",JSON.stringify(rays)+"\n");
  console.log("FROZEN",sha(rec),JSON.stringify({phase:phase.stage,areas:targetIds,...rec.same,tallies:s.tallies}),"old simulation CPU (ms):",s.physicsCpu90ms);
} else {
  const candidates=read(target);
  const disabled=await observe(home,candidates,base[0].id,fixture.points);
  assert.equal(disabled.selected,false);
  assert.deepEqual(disabled.mesh,fixture.original,"default game changed");
  assert.deepEqual(fingerprint(disabled),fixture.same,"protected old state changed while disabled");
  assert.deepEqual(disabled.faults,[]);
  const active=await observe(home,candidates,phase.area,fixture.points);
  const diff={old:fixture.same,new:fingerprint(active),oldMesh:fixture.original,activeMesh:active.mesh};
  const frozenRays=read(dest+".rays.json");
  assert.equal(frozenRays.sideSha,fixture.same.side);
  assert.equal(sha(frozenRays.rays.map(r=>r[5])),fixture.same.side);
  const rayCmp={count:frozenRays.rays.length,floating:0,upperChanges:0,maxLowerDrift:0,largestUpper:0,protectedFailures:[]};
  for(const [i,s] of active.sideDetails.entries()){
    const p=frozenRays.rays[i];
    assert.deepEqual(p.slice(0,5),s.slice(0,5));
    const drift=Math.abs(p[5]-s[5]);
    if(drift<=.000025){
      if(drift)rayCmp.floating++;
      rayCmp.maxLowerDrift=Math.max(rayCmp.maxLowerDrift,drift);
    }else if((s[6]??Infinity)>=2.7 && (p[6]??Infinity)>=2.7 && (s[6]!==null||p[6]!==null)){
      rayCmp.upperChanges++;
      rayCmp.largestUpper=Math.max(rayCmp.largestUpper,drift);
    }else rayCmp.protectedFailures.push({before:p,after:s,drift});
  }
  const result={phase:phase.stage,candidate:sha(candidates),fixture:sha(fixture),tallies:active.tallies,
    maxDiff:active.maxDiff,priorMax:active.priorMax,faults:active.faults,info:active.info,
    borrowed:active.colliders-disabled.colliders, cpuDisabledMs:disabled.physicsCpu90ms,cpuScopedMs:active.physicsCpu90ms,rayCmp,...diff};
  writeFileSync(dest+".result.json",JSON.stringify(result,null,2)+"\n");
  assert(active.selected && active.info,"the candidate actually mounts regional shell");
  assert.deepEqual(result.faults,[],"original old location changed, NO rollout");
  assert.deepEqual(rayCmp.protectedFailures,[],"genuine old lower wall contact moved");
  assert.deepEqual({...diff.new,side:diff.old.side},diff.old,"water or stable marker/route changed");
  assert.notDeepEqual(active.mesh,disabled.mesh,"must actually generate an upper shell");
  assert.equal(active.colliders,disabled.colliders,"reused original compound collider");
  console.log("PASS",JSON.stringify({phase:phase.stage,points:fixture.points.length,tallies:result.tallies,...diff.new,maxDiff:active.maxDiff,
    priorMax:active.priorMax,rays:rayCmp,triangles:[disabled.mesh.triangles,active.mesh.triangles],stats:active.info,sim90ms:[disabled.physicsCpu90ms,active.physicsCpu90ms]}));
}
