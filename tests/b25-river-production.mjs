// Narrow production B25 bridge regression. The existing appassets test
// driver serves exact asset bytes. Only fixtures and render observations are
// added to the disposable Chrome profile, never to runtime or real storage.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync as read, writeFileSync as write, readdirSync,
  mkdirSync, mkdtempSync, rmSync, lstatSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const [orig, next, output, reuse] = process.argv.slice(2).map((x) => resolve(x));
assert((process.argv.length === 5 || process.argv.length === 6) && process.env.CHROMIUM && process.env.WS_B25_QA_DRIVER);
const digest = (b) => createHash("sha256").update(b).digest("hex");
const json = (p) => JSON.parse(read(p));
const origin = "https://appassets.androidplatform.net";
const entry = origin + "/index.html";
const before = "ad6dddd474e6c7fcc9b96c6bbfa19121eceb178d22dc265bb9a702d8ceab71e4";
const extension = "47f1c86bd5605bd794e6134624a39ff098246f1a4c58fb667ef2e914a176e75b";
const driver = resolve(process.env.WS_B25_QA_DRIVER);
assert.equal(digest(read(driver)), "f6d49f6440f311ce62d58ce4748ecb1d369ff4f233d37d6cb3f8131100e7164e");
const { nativeSession, frames, saveViaUI } = await import(pathToFileURL(driver));

function inventory(root) {
  return readdirSync(root, { recursive: true }).sort().flatMap((name) => {
    const path = join(root, name), stat = lstatSync(path);
    if (stat.isDirectory()) return [];
    assert(stat.isFile() && !stat.isSymbolicLink() && !name.includes(".."));
    const body = read(path);
    return [{ name, bytes: body.length, sha256: digest(body) }];
  });
}
const after = join(next, "web"), oldItems = inventory(orig), newItems = inventory(after);
const meta = json(join(next, "summary.json"));
assert.equal(digest(JSON.stringify(oldItems)), before);
assert.deepEqual(newItems, json(join(next, "inventory.json")));
assert.equal(digest(JSON.stringify(newItems)), meta.web.sha256);
assert.equal(meta.extension, extension);
assert.equal(meta.mode, "production");
assert.equal(meta.dev, false);
assert.equal(meta.origin, entry);
assert.equal(oldItems.length, 71);
assert.equal(newItems.length, 71);
const stable = (xs) => xs.filter((r) => !/^assets\/(index|settlement-trial)-/.test(r.name) && r.name !== "index.html");
assert.deepEqual(stable(oldItems), stable(newItems));
const all = json(join(next, "districts.json"));
const district = all.find((d) => d.id === "creekwind"), brook = district.exterior.tributary;
assert.equal(digest(JSON.stringify([district])), extension);
const bridge = district.ways.find((w) => w.id === "cw-brook-span");
assert(bridge.span.profile === "bank-truss-v1" && brook.id === "creekwind-brook");
const network = json("src/cartography/water/network.json");
const mouth = network.bodies.find((b) => b.id === brook.flowTo);
assert.deepEqual(brook.points.at(-1), mouth.points[0]);
const line = [...brook.points, mouth.points[1]];
const survey = [];
for (let i = 1; i < line.length; i++) {
  const [x, y, z] = line[i-1], [u, v, w] = line[i], n = Math.ceil(Math.hypot(u-x,w-z)*4);
  for (let j = i === 1 ? 0 : 1; j <= n; j++) {
    const a = j/n;
    survey.push([x+(u-x)*a, y+(v-y)*a, z+(w-z)*a]);
  }
}
for (let i=1;i<survey.length;i++) assert(survey[i-1][1] >= survey[i][1] - 1e-12);
const probes = { source: [358, 76], under: [350, 72], continuation: [334,64],
  inlet: [256,15.301], oldRiver: [247,18.5], dryBank: [327,74] };

function getLens(root) {
  const names = readdirSync(join(root,"assets")).filter(n => /^three-[\w-]+\.js$/.test(n));
  assert.equal(names.length,1);
  const raw = read(join(root,"assets",names[0])).toString();
  const klass = raw.match(/class ([$\w]+) extends [$\w]+\{constructor\(\)\{super\(\),this.isScene=!0/)[1];
  const tail = raw.slice(raw.lastIndexOf("export{"));
  const alias = tail.match(new RegExp("\\b"+klass+" as ([$\\w]+)(?:,|})"))[1];
  return { url:"/assets/"+names[0], alias };
}
function meterLens({url,alias,probes}) {
  const info = { frames: 0, errors: [] };
  Object.defineProperty(window,"__b25WaterCheck",{value:info});
  import(url).then(m => {
    const p=m[alias].prototype, orig=p.onAfterRender;
    p.onAfterRender=function(renderer,scene,camera) {
      const result=orig.call(this,renderer,scene,camera);
      if (this!==scene || renderer.getRenderTarget()!==null || renderer.domElement?.id!=="world") return result;
      if(document.body.dataset.ready !== "1") return result;
      const w=scene.getObjectByName("s4/lake-and-river");
      if (!w) return result;
      info.frames++;
      try {
        const hero=scene.getObjectByName("Liora");
        let root=hero;
        while(root?.parent && root.parent!==scene)root=root.parent;
        info.position=root?.position.toArray();
        info.camera={ xyz: camera.position.toArray(), rotation: camera.quaternion.toArray() };
        info.draws=renderer.info.render.calls;
        info.tris=renderer.info.render.triangles;
        if(!info.vector)info.vector=()=> {
          const data=w.geometry.attributes.position.array.slice();
          const channel=w.geometry.attributes.channel?.array.slice();
          const index=w.geometry.index.array.slice();
          const matrix=w.matrixWorld.elements.slice();
          return {data:Array.from(data),channel:channel?Array.from(channel):null,index:Array.from(index),matrix,
            s4:w.geometry.userData.s4??null};
        };
        info.onScreen=Object.fromEntries(Object.entries(probes).map(([key,[x,z]])=>{
          const value=camera.position.clone().set(x,key==="under"?15.64:key==="source"?16:14.9,z).project(camera);
          const {clientWidth,clientHeight}=renderer.domElement;
          return [key,[(value.x+1)*clientWidth/2,(1-value.y)*clientHeight/2,value.z]];
        }));
      } catch(e) { info.errors.push(String(e)); }
      return result;
    };
  }).catch(e=>{info.errors.push(String(e));});
}
// Query the actual water mesh emitted by the host. Use barycentric triangle
// intersection, including the legacy closure, instead of assuming projected water.
function at(mesh,x,z) {
  const {data,index,matrix,channel}=mesh, t=matrix[13], out=[];
  assert.deepEqual(matrix.slice(0,13),[1,0,0,0,0,1,0,0,0,0,1,0,0]);
  assert.equal(matrix[14],0);
  for (let i=0;i<index.length;i+=3) {
    const [u,v,w]=index.slice(i,i+3), a=u*3,b=v*3,c=w*3;
    if (x<Math.min(data[a],data[b],data[c])-1e-7 || x>Math.max(data[a],data[b],data[c])+1e-7 ||
        z<Math.min(data[a+2],data[b+2],data[c+2])-1e-7 || z>Math.max(data[a+2],data[b+2],data[c+2])+1e-7) continue;
    const bx=data[b]-data[a], bz=data[b+2]-data[a+2], cx=data[c]-data[a], cz=data[c+2]-data[a+2],
     px=x-data[a], pz=z-data[a+2], den=bx*cz-bz*cx;
    if (Math.abs(den)<1e-11) continue;
    const q=(px*cz-pz*cx)/den, r=(bx*pz-bz*px)/den, s=1-q-r;
    if (Math.min(q,r,s)<-1e-6) continue;
    const depth=channel?(channel[u*4+2]*s+channel[v*4+2]*q+channel[w*4+2]*r):null;
    out.push({y:t+data[a+1]*s+data[b+1]*q+data[c+1]*r,depth});
  }
  return out;
}
function grade(mesh) {
  const all=survey.map(([x,y,z])=>({x,z,y,hit:at(mesh,x,z)}));
  const newReach=all.filter(p=>p.x>256), oldReach=all.filter(p=>p.x<=256);
  const status=(a)=>{
    const yes=a.filter(v=>v.hit.length);
    return {samples:a.length,hits:yes.length,
      maxErrorM:yes.length?Math.max(...yes.map(v=>Math.min(...v.hit.map(s=>Math.abs(s.y-v.y))))):null,
      minDerivedDepthM:yes.length&&yes.some(v=>v.hit.some(s=>s.depth>=0))?
        Math.min(...yes.flatMap(v=>v.hit.filter(s=>s.depth>=0).map(s=>s.depth))):null};
  };
  return { newReach:status(newReach), outerBeyondOldPlane:status(newReach.filter(p=>p.x>260)),oldReach:status(oldReach),
    probes:Object.fromEntries(Object.entries(probes).map(([k,[x,z]])=>[k,at(mesh,x,z)])), geometry:mesh.s4 };
}
const fixture=(xyz,yaw) => ({
  worldId:"windstars",saveSchemaVersion:2,
  unlocked:["windstars.base.site.meadow","windstars.base.site.mirror"],
  stars:["windstars.base.star.006","windstars.base.star.021"],
  quests:[],items:[],visits:[],enabled:[],
  clock:{hour:10+10/60,elapsed:109,seed:73491,mode:0,wet:0,snow:0,flow:false},
  prefs:{quality:0,volume:0,fps:0,adaptive:false,shake:false,blur:false,flash:false},
  position:{region:"windstars.base.network.creekwind",layer:"L0",xyz,yaw}
});
mkdirSync(output,{mode:0o700,recursive:false});
const report={schema:"windstars.b25.river-production.1",baseline:before,candidate:meta.web.sha256,
  extension,route:"B25 real production entry, exact extracted shipped assets; synthetic save fixtures, no DEV; Chromium SwiftShader, not Android",
  fixtures:"Bank camera estimated from actual Android minimap; before and after use same untouched camera coordinates, not an exact device camera reconstruction",
  runs:[],status:"HOLD",android:"NOT RUN",release:"HOLD"};
const flush=()=>write(join(output,"result.json"),JSON.stringify(report,null,2)+"\n");
flush();
async function instance(label,root,where,xyz,yaw) {
  const row={label,where,from:xyz,yaw};report.runs.push(row);flush();
  const profile=mkdtempSync(join(output,".browser-"));
  let ctx;
  try {
    const n=await nativeSession(profile,root,{versionName:"0.4.0",versionCode:25},{deviceScaleFactor:.5});
    ctx=n.ctx;const page=n.p;
    await page.addInitScript((v)=>{
      if(location.origin==="https://appassets.androidplatform.net" && !localStorage.getItem("windstars.save.2"))
        localStorage.setItem("windstars.save.2",JSON.stringify(v));
    },fixture(xyz,yaw));
    await page.addInitScript(meterLens,{...getLens(root),probes});
    await page.goto(entry,{waitUntil:"domcontentloaded"});
    await page.waitForFunction(()=>document.body.dataset.ready==="1" && window.__b25WaterCheck?.frames>=5,null,{timeout:180000});
    if (where==="bank") {
      const ctl=await ctx.newCDPSession(page);
      const send=(type,p)=>ctl.send("Input.dispatchTouchEvent",{type,touchPoints:p?[{x:p[0],y:p[1],id:77}]:[]});
      assert.equal(await page.evaluate(()=>document.elementFromPoint(423,150).id),"world");
      await send("touchStart",[423,150]);
      try { await send("touchMove",[423,208]); }
      finally { await send("touchEnd");await ctl.detach(); }
    }
    await frames(page,5);
    const raw=await page.evaluate(()=>{
      const q=window.__b25WaterCheck;
      return {geometry:q.vector(),position:q.position,camera:q.camera,screen:q.onScreen,draws:q.draws,triangles:q.tris,errors:q.errors,
        flags:[typeof window.debug,sessionStorage.getItem("windstars.studio.trial.2")],
        place:document.getElementById("name").textContent,
        layer:document.getElementById("en").textContent,run:document.getElementById("run").textContent};
    });
    assert.deepEqual(raw.errors,[]);assert.deepEqual(raw.flags,["undefined",null]);
    if(where==="bank" || label==="restored") assert.equal(raw.place,"溪风村");
    row.dryFallback=raw.place==="风语草原";
    const {geometry,...view}=raw;
    Object.assign(row,view);
    assert.deepEqual(n.faults,[]);
    if(where==="bank") {
      row.mesh=grade(geometry);
      const file=label+"-bank.png";
      row.image={file,sha256:digest(await page.screenshot({path:join(output,file)}))};
      assert.equal(row.run,"奔跑");
    } else {
      row.wetHud=row.run==="潜水" && row.layer.includes("潜深");
      const file=label+"-under.png";
      row.image={file,sha256:digest(await page.screenshot({path:join(output,file)}))};
      // Traverse with the real touch joystick, not debug or test-time stepping.
      if(row.wetHud) {
        const ctl=await ctx.newCDPSession(page), box=await page.locator("#stick").boundingBox();
        const sx=box.x+box.width/2, sy=box.y+box.height/2;
        const send=(type,p)=>ctl.send("Input.dispatchTouchEvent",{type,touchPoints:p?[{x:p[0],y:p[1],id:17}]:[]});
        const aim=await page.locator("#run").textContent();assert.equal(aim,"潜水");
        await send("touchStart",[sx,sy]);
        try {
          await send("touchMove",[sx,sy-23]);
          await frames(page,10);
        } finally { await send("touchEnd");await ctl.detach(); }
        await frames(page,5);
        row.afterTouch=await page.evaluate(()=>({p:window.__b25WaterCheck.position,run:document.querySelector("#run").textContent, layer:document.querySelector("#en").textContent}));
        assert(row.afterTouch.run==="潜水" && row.afterTouch.layer.includes("潜深"));
        row.touchMoveM=Math.hypot(row.afterTouch.p[0]-row.position[0],row.afterTouch.p[2]-row.position[2]);
        assert(row.touchMoveM>.30 && row.touchMoveM<9);
      }
      row.saved=(await saveViaUI(page)).position;
      assert.equal(row.saved.region,row.dryFallback?"windstars.base.site.meadow":"windstars.base.network.creekwind");
    }
    assert.deepEqual(n.faults,[]);
    assert.equal([...n.names].filter(n=>n.startsWith("v01f/")).length,38);
    flush();
  } catch(e) { row.error=String(e.stack??e).slice(0,1100);flush();throw e; }
  finally { await ctx?.close();rmSync(profile,{recursive:true,force:true}); }
}
const swimYaw = Math.atan2(brook.points[1][0]-brook.points[0][0],brook.points[0][2]-brook.points[1][2]);
if(reuse) {
  // Resume a bounded follow-up without restarting the three unchanged
  // browser observations. The old cross-channel swim exited on the bank.
  const prior=json(join(reuse,"result.json"));
  assert(prior.baseline===before && prior.candidate===meta.web.sha256 && prior.extension===extension);
  assert(prior.runs.length===4 && prior.runs[3].afterTouch?.run==="奔跑");
  const keep=prior.runs.slice(0,3);
  assert.deepEqual(keep.map(r=>[r.label,r.where]),[["shipped","bank"],["shipped","under"],["restored","bank"]]);
  for(const row of keep) {
    assert(!row.error && /^[a-z-]+\.png$/.test(row.image.file));
    const bytes=read(join(reuse,row.image.file));
    assert.equal(digest(bytes),row.image.sha256);
    write(join(output,row.image.file),bytes,{mode:0o600,flag:"wx"});
  }
  report.runs.push(...keep);flush();
  report.resume="Reused the three verified browser scenes from the same payloads. Repeated only the fixed-centerline stroke; earlier outward stroke became normal wading.";
  await instance("restored",after,"under",[350,15.30,72],swimYaw);
} else {
  for(const [label,root] of [["shipped",orig],["restored",after]]) {
    await instance(label,root,"bank",[327,18.228,74],1.20);
    await instance(label,root,"under",[350,15.30,72],swimYaw);
  }
}
const [oldBank,oldWet,newBank,newWet]=report.runs;
assert.equal(oldBank.mesh.outerBeyondOldPlane.hits,0);
assert.equal(newBank.mesh.newReach.hits,newBank.mesh.newReach.samples);
assert(newBank.mesh.newReach.maxErrorM<.035 && newBank.mesh.newReach.minDerivedDepthM>.70);
assert.equal(oldBank.mesh.oldReach.hits,oldBank.mesh.oldReach.samples);
assert.equal(newBank.mesh.oldReach.hits,newBank.mesh.oldReach.samples);
assert(oldBank.mesh.oldReach.maxErrorM<.035 && newBank.mesh.oldReach.maxErrorM<.035);
assert.equal(oldBank.mesh.probes.under.length,0);
assert(newBank.mesh.probes.under.some(q=>q.depth>1));
assert.equal(newBank.mesh.probes.dryBank.length,0);
assert.equal(oldWet.wetHud,false);assert(oldWet.dryFallback);
assert.equal(newWet.wetHud,true);
const dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
report.bankCameraDeltaM=dist(oldBank.camera.xyz,newBank.camera.xyz);
assert(report.bankCameraDeltaM<.04);
assert(dist(oldBank.camera.rotation,newBank.camera.rotation)<.005);
report.status="PASS scoped shipped-vs-restored S4 production";
flush();
console.log(JSON.stringify({
  before:oldBank.mesh,after:newBank.mesh,
  oldUnder:oldWet.layer,afterUnder:newWet.layer,touchM:newWet.touchMoveM,
  cameraDeltaM:report.bankCameraDeltaM,
}));
