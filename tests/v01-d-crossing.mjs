// Integration-only test. Requires V01-A's isolated terrain and movement code,
// plus D's chart, with C's S4 tributary when the wet survey is supplied. No actor placement after the host's ordinary studio spawn.
import {readFileSync,writeFileSync,mkdirSync} from "node:fs";
import {createHash} from "node:crypto";
import assert from "node:assert/strict";
import {withBrowser} from "./browser.mjs";
import {pilot} from "./network-controls.mjs";
import {wetAtlas} from "./v01-f-wet-atlas.mjs";
const read=p=>JSON.parse(readFileSync(p,"utf8")), hash=x=>createHash("sha256").update(x).digest("hex"), digest=o=>hash(JSON.stringify(o));
const base=read(process.argv[2]), extra=read(process.argv[3]);
assert.equal(digest(base),"928ce5750be753d9886bc13ffe125608511c950004550ea55b5514970ea1b080");
const wet = !!extra[0]?.exterior?.tributary;
assert.equal(digest(extra),wet ? "e06b181a69b66f13a65305806a042c6dacaa91eb7bf6805b3b0367fa1d4c41ff" : "c747aec5fa5d5047bc411b9e68bf86057fa88ca18647a5afe61301dd869cefa8");
const root=process.env.V01_D_OUTPUT || (wet ? ".studio-build/f/crossing" : ".studio-build/v01-d");
mkdirSync(root,{recursive:true});
const receipt={
  status:"HOLD", kind:(wet ? "V01-F: A R4 + C + D " : "V01-A + D ") + "/?studio=2, local Chromium software WebGL. Keyboard Adventure tick + Rapier, pointer map controls.",
  base:digest(base),districts:digest(extra),start:[240,21.502866119241368,132,"L0"],stops:[],files:{},
  android:"NOT RUN",finalVillage:"NOT RUN",newRiver:"NOT RUN",coldStart:"NOT RUN",displayFPS:"NOT MEASURED",
};
const save=()=>writeFileSync(root+"/crossing.json",JSON.stringify(receipt,null,2)+"\n");
const store=(name,b)=>{writeFileSync(root+"/"+name+".png",b);receipt.files[name]=hash(b)};
const fromURL=data=>Buffer.from(data.split(",")[1],"base64");
const run=async page=>{
  page.setDefaultTimeout(120000);
  await page.addInitScript(cfg=>{
    sessionStorage.setItem("windstars.studio.trial.2",JSON.stringify(cfg));
    localStorage.setItem("windstars.save.2","isolated-control");
  },{id:"windstars-underground-review",districts:[...base,...extra],start:receipt.start,hour:10.5,weather:0});
  const {go,drive}=await pilot(page,{url:"/?studio=2",start:[240,132]});
  await drive(45);
  await page.evaluate(async()=>{
    const {game,p,phys,world}=debug;
    const {withinWorld}=await import("/src/cartography/active.ts");
    const trace={steps:0,air:0,warps:0,crossings:[],bad:0,maxStep:0,radar:[]};
    window.dTrace=trace;
    const warp=game.warp.bind(game),step=game.tick.bind(game);
    game.warp=(...args)=>{trace.warps++;return warp(...args)};
    game.tick=(...args)=>{
      const old=p.clone();step(...args);trace.steps++;
      trace.maxStep=Math.max(trace.maxStep,old.distanceTo(p));
      if(!phys.grounded) trace.air++;
      if(!withinWorld(p.x,p.z)||game.fly||game.climb||game.swim) trace.bad++;
      if((p.x>248)!==(old.x>248))trace.crossings.push({x:p.x,z:p.z,step:trace.steps,id:world.identify(p)});
    };
    // Observe real 2-D draw calls; don't replace paints or override the pose.
    const ctx=document.getElementById("radar").getContext("2d");
    const draw=ctx.drawImage.bind(ctx);
    ctx.drawImage=(image,...args)=>{
      if(image.width===510&&image.height===510){
        const t=ctx.getTransform();
        trace.radar.push({x:p.x,z:p.z,scale:t.a,err:Math.hypot(t.a*p.x+t.e-140,t.d*p.z+t.f-140)});
      }
      return draw(image,...args);
    };
  });
  const stop=async (name,screen=false)=>{
    const pt=await page.evaluate(()=>{
      tick(performance.now());
      const {world,p,phys,renderer}=debug;
      const info=renderer.info.render;
      const location=world.locate(p,0),back=world.restore(location);
      return {xyz:p.toArray(),id:location.region,layer:world.layer(p),name:document.getElementById("name").textContent,
        delta:back?.distanceTo(p)??null,ground:phys.grounded,calls:info.calls,triangles:info.triangles};
    });
    receipt.stops.push({name,...pt});save();
    assert(pt.ground && pt.layer==="L0" && pt.delta!==null && pt.delta<.05,JSON.stringify(pt));
    assert.equal(pt.id==="windstars.base.network.creekwind",pt.xyz[0]>248);
    if(screen) store(name,await page.screenshot({timeout:120000}));
  };
  await stop("approach",true);
  for(const [x,z] of [[246,132],[247.6,132],[248.6,132],[250,132],[260,132],[265,132],[282,126],[296,113],[315,94]]){
    await go(x,z,"L0");
    await stop("east-"+x,x===248.6||x===315);
  }
  const position=()=>page.evaluate(()=>debug.p.toArray());
  const before=await position();
  await page.tap("#map");
  assert.equal(await page.locator("#chartAll").getAttribute("aria-pressed"),"true");
  store("menu",await page.screenshot());
  const atlas=page.locator("#atlas");
  store("atlas",fromURL(await atlas.evaluate(c=>c.toDataURL())));
  store("radar",fromURL(await page.locator("#radar").evaluate(c=>c.toDataURL())));
  const pin=await atlas.evaluate((c,p)=>{
    // Independent projection from the surveyed bounds. Find actual red pin
    // pixels, then compare the unique colour's centroid to the expected X/Z.
    const k=466/(380+248);
    const px=510+2*k*(p[0]-66), py=510+2*k*p[2];
    const data=c.getContext("2d").getImageData(0,0,c.width,c.height).data;
    let sx=0,sy=0,n=0;
    for(let j=0;j<data.length;j+=4) if(data[j]===255&&data[j+1]===130&&data[j+2]===110){
      n++;sx+=(j/4)%c.width+.5;sy+=Math.floor(j/4/c.width)+.5;
    }
    return {expected:[px,py],actual:[sx/n,sy/n],pixels:n,errorPx:Math.hypot(px-sx/n,py-sy/n)};
  },before);
  receipt.pin=pin;save();assert(pin.pixels>10&&pin.errorPx<1,JSON.stringify(pin));
  if(wet){
    receipt.newRiver = await wetAtlas(page, extra[0].exterior.tributary, bytes=>store("zoom",bytes));
    save();
    for(const r of [receipt.newRiver.full,receipt.newRiver.panned]){
      for(const zone of ["old","apron","brook"]){
        assert(r[zone].count>0 && !r[zone].fieldMiss && !r[zone].chartMiss && r[zone].maxHeadError<.001, JSON.stringify(r[zone]));
      }
      assert(r.radar.count>0 && !r.radar.chartMiss, JSON.stringify(r.radar));
      assert(r.dry.every(s=>s.dry && !s.blue),JSON.stringify(r.dry));
      assert(r.pin.pixels>10 && r.pin.errorPx<1,JSON.stringify(r.pin));
    }
  }
  await page.tap("#wayFast");await page.tap("#chartAll");
  store("travel",fromURL(await atlas.evaluate(c=>c.toDataURL())));
  await page.tap("#close");assert.deepEqual(await position(),before);
  const top=await page.evaluate(async()=>{
    const T=await import("/node_modules/three/build/three.module.js");
    const {height}=await import("/src/land.ts");
    const {scene,camera,renderer,p,phys}=debug;
    const cv=renderer.domElement, h=196,w=h*cv.width/cv.height;
    // Diagnostic ortho view of the same running scene and terrain meshes.
    // No scene, material, fog or player replacement.
    const c=new T.OrthographicCamera(-w/2,w/2,h/2,-h/2,.1,400);
    c.position.set(281,143,66);c.up.set(0,0,-1);c.lookAt(281,0,66);
    c.layers.mask=camera.layers.mask;
    renderer.render(scene,c);renderer.getContext().finish();
    const data=cv.toDataURL();
    const ext=[];
    scene.traverse(o=>{if(o.name.startsWith("forge-exterior:")) ext.push(o)});
    const probes=[];
    for(const [x,z] of [[294,91],[301,110],[315,94],[327,99],[334,108]]){
      const ray=new T.Raycaster(new T.Vector3(x,180,z),new T.Vector3(0,-1,0));
      const hit=ray.intersectObjects(ext,false)[0];
      if(!hit)throw Error("No actual mesh under probe "+x+","+z);
      const cameraPoint=hit.point.clone().project(c);
      const pixel=[cv.width*(1+cameraPoint.x)/2,cv.height*(1-cameraPoint.y)/2];
      const fromView=[281+(pixel[0]/cv.width-.5)*w,66+(pixel[1]/cv.height-.5)*h];
      const y=height(x,z);
      probes.push({xz:[x,z],pixel,topErrorM:Math.hypot(x-fromView[0],z-fromView[1]),visualErrorM:Math.abs(hit.point.y-y),
        physicsErrorM:Math.abs(phys.surface(x,y,z)-y),radarPx:[140+(x-p.x)*1.75,140+(z-p.z)*1.75],
        atlasPx:[510+2*466/628*(x-66),510+2*466/628*z]});
    }
    renderer.render(scene,camera);
    return {data,probes,ortho:{centerXZ:[281,66],w,h,pixels:[cv.width,cv.height]},meshes:ext.length};
  });
  store("overhead",fromURL(top.data));delete top.data;
  receipt.top=top;save();
  assert(top.probes.every(p=>p.topErrorM<.001&&p.visualErrorM<.05&&p.physicsErrorM<.05),JSON.stringify(top.probes));
  for(const [x,z] of [[296,113],[282,126],[265,132],[260,132],[250,132],[248.6,132],[247.6,132],[246,132],[240,132]]){
    await go(x,z,"L0");await stop("west-"+x,x===240);
  }
  receipt.trace=await page.evaluate(()=>window.dTrace);
  receipt.slotIntact=await page.evaluate(()=>localStorage.getItem("windstars.save.2")==="isolated-control");
  const t=receipt.trace;
  save();
  assert.equal(t.warps+t.air+t.bad,0);
  assert(t.crossings.length===2 && t.maxStep<.3 && receipt.slotIntact);
  assert(t.radar.length===receipt.stops.length && t.radar.every(f=>f.scale===1.75&&f.err<.001));
};
save();
try{await withBrowser(run);receipt.status=wet?"PASS: A R4+C+D dry crossing with registered S4, map, touch zoom and water-centre pixels only":"PASS: A+D dry crossing + map only";}
catch (e){receipt.failure=String(e).slice(0,450);throw e}
finally{save()}
