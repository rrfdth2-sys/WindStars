// Replays only the wet/dry overlap of verified S4 and the west-valley patch.
// The separate boardwalk playthrough, elsewhere in the village and Android are not covered.
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {lstatSync,mkdirSync,mkdtempSync,readFileSync as read,readdirSync,rmSync,writeFileSync as write} from "node:fs";
import {join,resolve} from "node:path";
import {pathToFileURL} from "node:url";
import {createServer} from "vite";

assert.equal(process.argv.length,6,"<water-only source> <joint production output> <receipt dir> <source|browser>");
const [reference,payload,output]=process.argv.slice(2,5).map(x=>resolve(x));
const step=process.argv[5];
assert(["source","browser"].includes(step));
const base=resolve(".");
const origin="https://appassets.androidplatform.net", entry=origin+"/index.html";
const sha=b=>createHash("sha256").update(b).digest("hex"), hash=v=>sha(JSON.stringify(v));
const json=p=>JSON.parse(read(p));
const expected={water:"faece9770a2a147d323e2eab7f171b2142aec54c",
  terrain:"d74d485bb8d9ec1492ca80c8ffd6c1a965f24df4",driver:"f6d49f6440f311ce62d58ce4748ecb1d369ff4f233d37d6cb3f8131100e7164e",
  extension:"47f1c86bd5605bd794e6134624a39ff098246f1a4c58fb667ef2e914a176e75b"};
assert.equal(process.env.NODE_ENV,"production");
const meta=json(join(payload,"summary.json")), data=json(join(payload,"districts.json")), web=join(payload,"web");
const creek=data.find(q=>q.id==="creekwind"), p=creek.exterior.tributary.points, testFile=join(output,step+".json");
assert.deepEqual([meta.dev,meta.mode,meta.origin,meta.extension,meta.embedded,meta.loads,meta.admission],
  [false,"production",entry,expected.extension,hash(data),1,"HOLD"]);
assert.equal(hash([creek]),expected.extension);
assert.equal(sha(read(join(base,"src/cartography/water/map.ts"))),sha(read(join(reference,"src/cartography/water/map.ts"))));
assert.notEqual(sha(read(join(base,"src/land.ts"))),sha(read(join(reference,"src/land.ts"))));
const probes=[[253.5,15.12],[255.75,15.282],[255.999,15.301],[256,15.301],[256.001,15.301],[256.25,15.335],[259,15.71375]];
const dryProbes=[[248,34],[253.5,30],[256,29],[259,29],[281,49]];
const atBridge=[350,72];
const route={start:[258.9,-0.90,15.699025],yaw:Math.atan2(-4,.549),stopBeforeX:255.45};
const report={schema:"windstars.b25.valley-water-joint.1",part:step,status:"HOLD",release:"HOLD",android:"NOT RUN",expected,inputs:{districts:hash(data),web:meta.web}};
mkdirSync(output,{recursive:true,mode:0o700});
const flush=()=>write(testFile,JSON.stringify(report,null,2)+"\n",{mode:0o600});
flush();

const col=q=>q && [q.body.id,q.surfaceY,q.bedY,q.depth,q.current.x,q.current.y,q.current.z];
const delta=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
function range(from,to,inc){return Array.from({length:1+Math.floor((to-from)/inc)},(_,i)=>from+i*inc);}
const distance=(x,z,a,b)=>{
  const dx=b[0]-a[0],dz=b[2]-a[2],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[2])*dz)/(dx*dx+dz*dz)));
  return Math.hypot(x-a[0]-t*dx,z-a[2]-t*dz);
};
async function profile(root){
  const districtPath=join(root,"src/cartography/districts.json"), old=root===reference;
  const server=await createServer({root,configFile:false,cacheDir:join(output,old?"vite-base":"vite-joint"),
    mode:"production",appType:"custom",logLevel:"error",define:{__WS_PRIVATE_CREEK__:"true"},
    server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true,include:[]},
    plugins:[{name:"reuse-exact-production-districts",enforce:"pre",load(id){if(id===districtPath)return JSON.stringify(data);}}]});
  globalThis.location={origin,pathname:"/index.html",search:"",hash:""};
  try {
    const active=await server.ssrLoadModule("/src/cartography/active.ts");
    const land=await server.ssrLoadModule("/src/land.ts");
    const {waters,surveyedBed}=await server.ssrLoadModule("/src/cartography/water/map.ts");
    const {createField}=await server.ssrLoadModule("/src/cartography/water/field.ts");
    assert.equal(active.trial,false);
    assert.equal(active.exteriorDistricts.length,1);
    assert.equal(!!land.riverPass,!old);
    assert.deepEqual(waters.exterior.map(q=>q.id),["creekwind-brook"]);
    assert.deepEqual(waters.ports.map(q=>[q.body.id,q.target.id]),[["creekwind-brook","ravine"]]);
    assert.throws(()=>createField(waters.plan,surveyedBed,[...waters.ports,...waters.ports]),/Duplicate tributary binding/);
    const impacted={old:[],extension:[]};
    const add=(row,x,z)=>{
      const f=waters.surface(x,z,3.14);
      row.push({x,z,y:land.height(x,z),col:col(f),
        swim:f?col(waters.sample({x,y:f.surfaceY-Math.min(f.depth/2,.33),z},3.14)):null});
    };
    // Only intersect the terrain patch, its old receiver, and the protected wet channel.
    for(const x of range(104,256,.25)) for(const off of range(-12,12,.25)) add(impacted.old,x,land.river(x)+off);
    for(const x of range(256.25,292,.25)) for(const z of range(1,50,.25))
      if(p.slice(1).some((q,i)=>distance(x,z,p[i],q)<=10.5)) add(impacted.extension,x,z);
    const joins=probes.map(([x,z])=>col(waters.surface(x,z,3.14)));
    const dry=dryProbes.map(([x,z])=>col(waters.surface(x,z,3.14)));
    return {impacted,dry,joins,bridge:col(waters.surface(...atBridge,3.14))};
  } finally {delete globalThis.location;await server.close();}
}
if(step==="source") {
  const before=await profile(reference), after=await profile(base);
  report.diffStats={};
  for(const kind of ["old","extension"]){
    const a=before.impacted[kind],b=after.impacted[kind];assert.equal(a.length,b.length);
    let wet=0,dry=0,wetDelta=0,dryTerrainChanges=0,diffs=0;
    const first=[];
    for(let n=0;n<a.length;n++){
      const A=a[n],B=b[n];
      assert(A.x===B.x&&A.z===B.z);
      if(A.col||B.col) {wet++;wetDelta=Math.max(wetDelta,Math.abs(A.y-B.y));}
      else {dry++;if(A.y!==B.y)dryTerrainChanges++;}
      if(JSON.stringify([A.col,A.swim])!==JSON.stringify([B.col,B.swim])){
        diffs++;if(first.length<8)first.push({before:A,after:B});
      }
    }
    report.diffStats[kind]={samples:a.length,wet,dry,wetDeltaM:wetDelta,dryTerrainChanges,s4Diffs:diffs,first};
  }
  report.joins=after.joins;report.dry=after.dry;report.bridge=after.bridge;flush();
  assert(Object.values(report.diffStats).every(q=>q.s4Diffs===0 && q.wetDeltaM===0));
  assert(report.diffStats.old.dryTerrainChanges>0,"test must overlap changed dry terrain");
  assert.deepEqual(after.dry,before.dry);assert(after.dry.every(q=>q===null));
  assert.deepEqual(after.joins,before.joins);
  assert.deepEqual(after.joins.map(q=>q?.[0]),["ravine","ravine","ravine","ravine","creekwind-brook","creekwind-brook","creekwind-brook"]);
  assert(after.joins.every(q=>q[3]>1 && q[4]<0));
  assert.deepEqual(after.bridge,before.bridge);
  assert(Math.abs(after.bridge[3]-1.43333333333333)<1e-8);
  report.status="PASS scoped source overlap";flush();
} else {
  assert.equal(json(join(output,"source.json")).status,"PASS scoped source overlap");
  const {nativeSession,frames,saveViaUI}=await import(pathToFileURL(resolve(process.env.WS_B25_QA_DRIVER)));
  assert.equal(sha(read(resolve(process.env.WS_B25_QA_DRIVER))),expected.driver);
  const inv=readdirSync(web,{recursive:true}).sort().flatMap(name=>{
    const stat=lstatSync(join(web,name));if(stat.isDirectory())return [];
    assert(stat.isFile() && !stat.isSymbolicLink());const bytes=read(join(web,name));
    return [{name,bytes:bytes.length,sha256:sha(bytes)}];
  });
  assert.equal(inv.length,71);assert.equal(hash(inv),meta.web.sha256);
  const names=readdirSync(join(web,"assets")).filter(name=>/^three-[\w-]+\.js$/.test(name));assert.equal(names.length,1);
  const raw=read(join(web,"assets",names[0]),"utf8");
  const klass=raw.match(/class ([$\w]+) extends [$\w]+\{constructor\(\)\{super\(\),this.isScene=!0/)[1];
  const alias=raw.slice(raw.lastIndexOf("export{")).match(new RegExp("\\b"+klass+" as ([$\\w]+)(?:,|})"))[1];
  const slot={worldId:"windstars",saveSchemaVersion:2,unlocked:["windstars.base.site.meadow","windstars.base.site.mirror"],
    stars:["windstars.base.star.006"],quests:[],items:[],visits:[],enabled:[],
    clock:{hour:10.16667,elapsed:109,seed:73491,mode:0,wet:0,snow:0,flow:false},
    prefs:{quality:0,volume:0,fps:0,adaptive:false,shake:false,blur:false,flash:false},
    position:{region:"windstars.base.network.creekwind",layer:"L0",xyz:route.start,yaw:route.yaw}};
  const profileDir=mkdtempSync(join(output,".browser-"));
  const n=await nativeSession(profileDir,web,{versionName:"0.4.0",versionCode:25},{deviceScaleFactor:.5});
  try {
    const page=n.p;
    await page.addInitScript(v=>{if(location.origin==="https://appassets.androidplatform.net"&&!localStorage.getItem("windstars.save.2"))localStorage.setItem("windstars.save.2",JSON.stringify(v));},slot);
    await page.addInitScript(({url,alias,probe})=>{
      const obs={frames:0,error:null};Object.defineProperty(window,"__jointWaterObs",{value:obs});
      import(url).then(m=>{
        const p=m[alias].prototype, parent=p.onAfterRender;
        p.onAfterRender=function(renderer,scene,camera){
          const r=parent.call(this,renderer,scene,camera);
          if(this!==scene||renderer.getRenderTarget()!==null||renderer.domElement?.id!=="world"||document.body.dataset.ready!=="1")return r;
          try{
            const waters=[];scene.traverse(o=>{if(o.name==="s4/lake-and-river")waters.push(o);});if(!waters.length)return r;
            const w=waters[0];obs.count=waters.length;obs.frames++;
            let player=scene.getObjectByName("Liora");while(player?.parent&&player.parent!==scene)player=player.parent;
            obs.pos=player?.position.toArray();
            if(!obs.mesh){
              const {position,channel}=w.geometry.attributes;
              const vert=position.array, ix=w.geometry.index.array, t=w.matrixWorld.elements[13];
              obs.mesh=probe.map(([x,z])=>{
                const hits=[];
                for(let i=0;i<ix.length;i+=3){
                  const [u,v,w]=[ix[i],ix[i+1],ix[i+2]], a=u*3,b=v*3,c=w*3;
                  if(x<Math.min(vert[a],vert[b],vert[c])-1e-7||x>Math.max(vert[a],vert[b],vert[c])+1e-7||z<Math.min(vert[a+2],vert[b+2],vert[c+2])-1e-7||z>Math.max(vert[a+2],vert[b+2],vert[c+2])+1e-7)continue;
                  const bx=vert[b]-vert[a],bz=vert[b+2]-vert[a+2],cx=vert[c]-vert[a],cz=vert[c+2]-vert[a+2],den=bx*cz-bz*cx;
                  if(Math.abs(den)<1e-11)continue;
                  const px=x-vert[a],pz=z-vert[a+2],q=(px*cz-pz*cx)/den,r=(bx*pz-bz*px)/den,s=1-q-r;
                  if(Math.min(q,r,s)<-1e-6)continue;
                  hits.push({y:t+vert[a+1]*s+vert[b+1]*q+vert[c+1]*r,depth:channel?channel.array[u*4+2]*s+channel.array[v*4+2]*q+channel.array[w*4+2]*r:null});
                }
                return {x,z,hits};
              });
            }
          }catch(e){obs.error=String(e);}
          return r;
        };
      }).catch(e=>{obs.error=String(e);});
    },{url:"/assets/"+names[0],alias,probe:[...probes,[259,29]]});
    await page.goto(entry,{waitUntil:"domcontentloaded"});
    await page.waitForFunction(()=>window.__jointWaterObs?.frames>=3 || window.__jointWaterObs?.error,null,{timeout:150000});
    const state=()=>page.evaluate(()=>({
      ...window.__jointWaterObs,place:document.querySelector("#name").textContent,
      layer:document.querySelector("#en").textContent,run:document.querySelector("#run").textContent,
      flags:[typeof window.debug,sessionStorage.getItem("windstars.studio.trial.2")],
    }));
    report.before=await state();flush();assert.equal(report.before.error,null);assert.equal(report.before.count,1);
    assert.deepEqual(report.before.flags,["undefined",null]);assert.deepEqual(n.faults,[]);
    assert(report.before.pos[0]>256 && delta(route.start,report.before.pos)<1.65);
    assert.equal(report.before.run,"潜水");assert(report.before.layer.includes("潜深"));
    assert(report.before.mesh.slice(0,probes.length).every(q=>q.hits.some(v=>Math.abs(v.y)<.12)));
    report.screenshots={before:sha(await page.screenshot({path:join(output,"joint-tributary.png")}))};flush();

    const ctl=await n.ctx.newCDPSession(page), box=await page.locator("#stick").boundingBox();
    assert(box);const sx=box.x+box.width/2,sy=box.y+box.height/2;
    const send=(type,p)=>ctl.send("Input.dispatchTouchEvent",{type,touchPoints:p?[{x:p[0],y:p[1],id:38}]:[]});
    await send("touchStart",[sx,sy]);
    try {
      await send("touchMove",[sx,sy-28]);
      await page.waitForFunction(x=>window.__jointWaterObs?.pos?.[0]<x,route.stopBeforeX,{timeout:25000});
    } finally {await send("touchEnd");await ctl.detach();}
    await frames(page,3);
    report.after=await state();report.saved=(await saveViaUI(page)).position;flush();
    assert.equal(report.after.run,"潜水");assert(report.after.layer.includes("潜深"));
    assert(report.after.pos[0]<256 && report.after.pos[0]>248 && report.saved.xyz[0]<256);
    assert.equal(report.saved.region,"windstars.base.network.creekwind");
    assert.equal(report.after.count,1);assert.deepEqual(n.faults,[]);
    report.screenshots.after=sha(await page.screenshot({path:join(output,"joint-old-river.png")}));
    report.touchDeltaM=delta(report.before.pos,report.after.pos);
    report.status="PASS scoped production tributary-to-ravine";
    flush();
  } catch(e){report.error=String(e.stack??e);flush();throw e;}
  finally {await n.ctx.close();rmSync(profileDir,{recursive:true,force:true});}
}
console.log(JSON.stringify({status:report.status,result:testFile,metrics:report.diffStats??{touchDeltaM:report.touchDeltaM}},null,2));
