// Production module resolution with the same embedded Forge payload and
// origin choice. No separate water implementation or session-storage trial.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync as read } from "node:fs";
import { resolve,join } from "node:path";
import { createServer } from "vite";
const [before,after,compiled] = process.argv.slice(2).map(x=>resolve(x));
assert.equal(process.argv.length,5);
assert.equal(process.env.NODE_ENV,"production");
const districts=JSON.parse(read(compiled));
const wet = districts.find(d=>d.id==="creekwind");
const hash = b=>createHash("sha256").update(b).digest("hex");
assert.equal(hash(JSON.stringify([wet])),"47f1c86bd5605bd794e6134624a39ff098246f1a4c58fb667ef2e914a176e75b");
const replacement={...wet,exterior:{...wet.exterior,tributary:structuredClone(wet.exterior.tributary)}};
replacement.exterior.tributary.points[1][1]=16.05; // reverse head; deliberately invalid
replacement.exterior.tributary.sections[1][2]=3.2;
const malformed=districts.map(d=>d===wet?replacement:d);
const pact={origin:"https://appassets.androidplatform.net",pathname:"/index.html",search:"",hash:""};
async function entry(root, enabled, data=districts){
  const target=join(root,"src/cartography/districts.json");
  const server=await createServer({configFile:false,root,mode:"production",appType:"custom",logLevel:"error",
    define:{__WS_PRIVATE_CREEK__:JSON.stringify(enabled)},
    server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true,include:[]},
    plugins:[{name:"pinned-production-district-input",enforce:"pre",load(id){
      if(id===target) return JSON.stringify(data);
    }}],
  });
  globalThis.location=pact;
  try{
    const cfg=await server.ssrLoadModule("/src/cartography/active.ts");
    const {waters}=await server.ssrLoadModule("/src/cartography/water/map.ts");
    assert.equal(cfg.trial,false);
    assert.equal(cfg.exteriorDistricts.length,enabled?1:0);
    const old=[];
    for(let x=-248;x<=248;x+=6)for(let z=-248;z<=248;z+=6){
      const p=waters.sample({x,y:0,z},3.14);
      old.push(p?[p.body.id,p.surfaceY,p.bedY,p.depth,p.current.x,p.current.z]:null);
    }
    for(const b of waters.plan.bodies)for(const [x,y,z] of b.points){
      if(Math.max(Math.abs(x),Math.abs(z))>248)continue;
      for(const d of [0,-.12,-.8,-1.6,-5]){
        const p=waters.sample({x,y:y+d,z},3.14);
        old.push(p?[p.body.id,p.surfaceY,p.bedY,p.depth,p.current.x,p.current.z]:null);
      }
    }
    const [cx,cz]=[350,72], probe=waters.surface(cx,cz,3.14);
    const channel={count:0,miss:0,minDepthM:null,maxHeadErrorM:null,minAlongMs:null};
    const points=wet.exterior.tributary.points;
    const cols=[];
    for(let i=1;i<points.length;i++){
      const [x,y,z]=points[i-1], [a,b,c]=points[i], length=Math.hypot(a-x,c-z), n=Math.ceil(length*4);
      for(let j=i===1?0:1;j<=n;j++){
        const s=j/n, X=x+s*(a-x),Y=y+s*(b-y),Z=z+s*(c-z);
        const f=waters.surface(X,Z,3.14), sample=waters.sample({x:X,y:Y-.2,z:Z},3.14);
        const owner=i===points.length-1&&j===n?"ravine":"creekwind-brook";
        channel.count++;
        if(f?.body.id!==owner || sample?.body.id!==owner){channel.miss++;continue;}
        assert(!waters.sample({x:X,y:Y+.2,z:Z},3.14));
        assert(!waters.sample({x:X,y:f.bedY-.21,z:Z},3.14));
        cols.push({depth:f.depth,error:Math.abs(Y-f.surfaceY),v:(f.current.x*(a-x)+f.current.z*(c-z))/length});
      }
    }
    if(cols.length)Object.assign(channel,{minDepthM:Math.min(...cols.map(p=>p.depth)),
      maxHeadErrorM:Math.max(...cols.map(p=>p.error)),minAlongMs:Math.min(...cols.map(p=>p.v))});
    const dry=[[345,50],[358,92],[344,85],[327,74]].map(([x,z])=>({x,z,wet:!!waters.surface(x,z)}));
    assert(dry.every(q=>!q.wet));
    return {exteriors:cfg.exteriorDistricts.length,trial:cfg.trial,ports:waters.ports.length,old:{samples:old.length,sha256:hash(JSON.stringify(old))},
      channel,under:probe?{body:probe.body.id,bedY:probe.bedY,surfaceY:probe.surfaceY,depth:probe.depth,current:probe.current}:null,dry};
  } finally {delete globalThis.location;await server.close();}
}
const report={schema:"windstars.b25.creek-s4-module-profile.1",
  before:await entry(before,true),fixed:await entry(after,true),ordinary:await entry(after,false),
  scope:"Production entry/module contract from exact embedded district bytes; source water query, not installed Android."};
assert.equal(report.before.ports,0);
assert.equal(report.before.under,null);
assert.equal(report.fixed.ports,1);
assert.equal(report.fixed.under.body,"creekwind-brook");
assert(report.fixed.under.depth>1 && report.fixed.under.surfaceY<16 && report.fixed.under.surfaceY>15);
assert.equal(report.fixed.channel.miss,0);
assert(report.fixed.channel.minDepthM>.9 && report.fixed.channel.maxHeadErrorM<=1e-7 && report.fixed.channel.minAlongMs>0);
assert.equal(report.ordinary.ports,0);
assert.deepEqual(report.before.old,report.fixed.old);
assert.deepEqual(report.before.old,report.ordinary.old);
await assert.rejects(entry(after,true,malformed),/Reverse or invalid tributary/);
report.negative="Rejects bad upstream head at real production adapter initialization.";
report.status="PASS scoped";
report.android="NOT RUN";
console.log(JSON.stringify(report,null,2));
