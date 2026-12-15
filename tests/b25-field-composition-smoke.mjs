// Bounded browser pass for the exact private offline production composition.
// No player data, installed APK, or development trial used.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync as read,readdirSync,lstatSync,mkdirSync,mkdtempSync,writeFileSync as write,rmSync } from "node:fs";
import { join,resolve } from "node:path";
import { pathToFileURL } from "node:url";
assert.equal(process.argv.length,6,"<build> <court-only build> <court recipe> <new evidence folder>");
const [build,control,recipe,out]=process.argv.slice(2).map(x=>resolve(x));
const web=join(build,"web"),origin="https://appassets.androidplatform.net",entry=origin+"/index.html";
const sha=b=>createHash("sha256").update(b).digest("hex"), hash=v=>sha(JSON.stringify(v)), json=p=>JSON.parse(read(p));
const driver=resolve(process.env.WS_B25_QA_DRIVER);
assert.equal(sha(read(driver)),"f6d49f6440f311ce62d58ce4748ecb1d369ff4f233d37d6cb3f8131100e7164e");
const {nativeSession,saveViaUI,frames} = await import(pathToFileURL(driver));
const report={schema:"windstars.b25.field-composition-smoke.1",status:"HOLD",release:"HOLD",android:"NOT RUN",
  inputs:{source:["f4ba643d6a8d4dd2b92147e27fca481008488299","c98da85168ed543c4e700b64fe7124478e97cb35","a3756ecab6f923fe74ebdaa2980819c021601ce6","588a04de8e4e3eb036875d8d7c317fb4d983b8e7"],
    baseline:"49de70ae96217fb7c356bb05e28964af78568383",privateCourt:true,habitat:false}};
mkdirSync(out,{mode:0o700});
const flush=()=>write(join(out,"browser.json"),JSON.stringify(report,null,2)+"\n",{mode:0o600});
flush();
const a=json(join(control,"summary.json")), b=json(join(build,"summary.json"));
const districts=read(join(build,"districts.json")), court=json(recipe);
assert(districts.equals(read(join(control,"districts.json"))));
assert.equal(b.embedded, hash(JSON.parse(districts)));
assert.deepEqual([b.origin,b.mode,b.dev,b.admission,b.contract.count,b.frontFiles,b.e10b],[entry,"production",false,"HOLD",38,3,12]);
assert.deepEqual([b.embedded,b.baseline,b.extension,b.tracked,b.contract],[a.embedded,a.baseline,a.extension,a.tracked,a.contract]);
const inventory=dir=>readdirSync(dir,{recursive:true}).sort().flatMap(name=>{
  const st=lstatSync(join(dir,name));if(st.isDirectory())return [];
  assert(st.isFile()&&!st.isSymbolicLink());const f=read(join(dir,name));
  return [{name,bytes:f.length,sha256:sha(f)}];
});
const current=inventory(web), before=inventory(join(control,"web"));
assert.equal(hash(current),b.web.sha256);assert.equal(hash(before),a.web.sha256);
const blobs=rows=>rows.filter(q=>q.name!=="index.html"&&!q.name.startsWith("assets/"));
assert.deepEqual(blobs(current),blobs(before));
report.inputs.authoredResourceFiles=blobs(current).length;
report.inputs.web=b.web;
report.inputs.districts=b.embedded;
report.inputs.privateSetManifest=b.contract.manifest;
flush();
const stage=mkdtempSync(join(out,"profile-"));
const n=await nativeSession(stage,web,{versionName:"0.4.0",versionCode:25},{deviceScaleFactor:.5});
try {
  const page=n.p;
  const name=readdirSync(join(web,"assets")).find(f=>/^three-[\w-]+\.js$/.test(f));
  assert(name);
  const three=read(join(web,"assets",name),"utf8");
  const scene=three.match(/class ([$\w]+) extends [$\w]+\{constructor\(\)\{super\(\),this.isScene=!0/)[1];
  const alias=three.slice(three.lastIndexOf("export{")).match(new RegExp("\\b"+scene+" as ([$\\w]+)(?:,|})"))[1];
  const fixture={worldId:"windstars",saveSchemaVersion:2,unlocked:["windstars.base.site.meadow","windstars.base.site.mirror"],
    stars:["windstars.base.star.006","windstars.base.star.021"],quests:[],items:[],visits:[],enabled:[],
    clock:{hour:10.166666666666666,elapsed:109,seed:73491,mode:0,wet:0,snow:0,flow:false},
    prefs:{quality:0,volume:0,fps:0,adaptive:false,shake:false,blur:false,flash:false},
    position:{region:"windstars.base.network.creekwind",layer:"L0",xyz:[343.59064139162194,17.52268614981994,107.40395590803236],yaw:-.9883558430829165}};
  await page.addInitScript(v=>{if(location.origin==="https://appassets.androidplatform.net"&&!localStorage.getItem("windstars.save.2"))localStorage.setItem("windstars.save.2",JSON.stringify(v));},fixture);
  await page.addInitScript(({url,alias,court})=>{
    const o={frames:0,drawn:{},err:[],dc:[],root:[]};Object.defineProperty(window,"__fieldObs",{value:o});
    import(url).then(m=>{
      const p=m[alias].prototype, orig=p.onAfterRender, tracked=new WeakSet();
      let stamp=0;
      p.onAfterRender=function(renderer,scene,camera){
        const result=orig.call(this,renderer,scene,camera);
        if(this!==scene||renderer.getRenderTarget()!==null||renderer.domElement?.id!=="world"||document.body.dataset.ready!=="1")return result;
        try{
          const water=[],wake=[],facades=[],courtRoots=[];
          scene.traverse(v=>{
            if(v.name==="s4/lake-and-river")water.push(v);
            if(v.name==="s4/interaction/wake")wake.push(v);
            if(v.name.startsWith("facade:"))facades.push(v);
            if(v.name===court)courtRoots.push(v);
          });
          if(!water.length||!courtRoots.length)return result;
          if(!o.root.length) {
            o.root=[...facades,...courtRoots].map(v=>v.name).sort();
            for(const root of [...facades,...courtRoots])root.traverse(v=>{
              if(!v.isMesh||tracked.has(v))return;tracked.add(v);
              const prev=v.onAfterRender;
              v.onAfterRender=function(r,...args){
                if(r.getRenderTarget()===null&&r.domElement?.id==="world")o.drawn[root.name]=(o.drawn[root.name]??0)+1;
                return prev.call(this,r,...args);
              };
            });
          }
          o.frames++;
          o.water=water.length;o.wake=wake.length;o.channel=water[0]?.geometry?.userData?.s4;
          o.camera={xyz:camera.position.toArray(),rotation:camera.quaternion.toArray()};
          if(o.dc.length<12&&stamp!==renderer.info.render.frame)o.dc.push([renderer.info.render.calls,renderer.info.render.triangles]);
          stamp=renderer.info.render.frame;
        }catch(e){o.err.push(String(e));}
        return result;
      };
    }).catch(e=>o.err.push(String(e)));
  },{url:"/assets/"+name,alias,court:court.id});
  await page.goto(entry,{waitUntil:"domcontentloaded"});
  await page.waitForFunction(()=>window.__fieldObs?.frames>=4||window.__fieldObs?.err?.length,null,{timeout:150000});
  report.initial=await page.evaluate(()=>({obs:window.__fieldObs,place:document.querySelector("#name").textContent,
    move:document.querySelector("#run").textContent,dev:[typeof window.debug,sessionStorage.getItem("windstars.studio.trial.2")]}));flush();
  assert.deepEqual(n.faults,[]);assert.equal(report.initial.place,"溪风村");assert.equal(report.initial.move,"奔跑");
  assert.deepEqual(report.initial.dev,["undefined",null]);assert.deepEqual(report.initial.obs.err,[]);
  assert.equal(report.initial.obs.water,1);assert.equal(report.initial.obs.wake,1);assert.equal(report.initial.obs.channel.channelTriangles,3040);
  assert.equal(report.initial.obs.root.filter(x=>x.startsWith("facade:")).length,3);
  assert(report.initial.obs.drawn[court.id]>0,"whole shared court not rendered at witness camera");
  report.photos={court:sha(await page.screenshot({path:join(out,"court.png")}))};
  const first=await saveViaUI(page);
  await page.tap("#map");await page.tap("#chartIndex");
  const selector='[data-poi^="atlas/creekwind/foundation/"]';
  report.atlas={L0:await page.locator(selector).evaluateAll(nodes=>nodes.map(n=>n.dataset.poi).sort())};
  assert.equal(new Set(report.atlas.L0).size,5);
  report.photos.atlas=sha(await page.screenshot({path:join(out,"atlas.png")}));
  await page.tap('[data-layer="L-1"]');
  report.atlas.Lminus1=await page.locator(selector).count();assert.equal(report.atlas.Lminus1,0);
  await page.tap("#close");
  const final=await saveViaUI(page);
  for(const key of ["worldId","saveSchemaVersion","stars","quests","items","visits","unlocked","enabled","prefs"])
    assert.deepEqual(first[key],final[key],key);
  assert.equal(final.position.region,fixture.position.region);
  assert.equal(final.position.layer,fixture.position.layer);
  report.saved={region:final.position.region,layer:final.position.layer,
    driftM:Math.hypot(...final.position.xyz.map((x,i)=>x-first.position.xyz[i]))};
  assert(report.saved.driftM<.05);
  report.versionReads=n.metadataReads();assert(report.versionReads===1);
  assert.deepEqual(n.faults,[]);
  report.loadedCandidateAssets=[...n.names].filter(n=>/^v01f\//.test(n)).length;
  assert.equal(report.loadedCandidateAssets,41);
  report.status="PASS scoped combined production host";flush();
}catch(e){report.error=String(e.stack??e);report.faults=n.faults;flush();throw e;}
finally {await n.ctx.close();rmSync(stage,{recursive:true,force:true});}
console.log(JSON.stringify({status:report.status,web:report.inputs.web,atlas:report.atlas,saved:report.saved},null,2));
