// Passive production Vite observer. No transformed code is returned.
import assert from "node:assert/strict";
import {readFileSync as read,writeFileSync as write} from "node:fs";
import {resolve,join} from "node:path";
import {pathToFileURL} from "node:url";
import {createRequire} from "node:module";
import {createHash} from "node:crypto";
import {execFileSync} from "node:child_process";
const [out,opts,kind]=process.argv.slice(2), flags=JSON.parse(read(opts)),b=kind==="B";
const req=createRequire(resolve("package.json")),h=x=>createHash("sha256").update(x).digest("hex");
const {build}=await import(pathToFileURL(join(req.resolve("vite/package.json"),"../dist/node/index.js")));
const stamp={mode:kind,flags:{},mounts:{},owners:{},chunks:0};
const subtests=JSON.parse(execFileSync(process.execPath,["tests/u01-v2-scope.mjs"]));
assert.equal(subtests.status,"PASS");assert.equal(subtests.cases.length,30);
stamp.storageTests=subtests.cases.length;
const cfg={
  name:"observe-unified-physical-entry",enforce:"pre",
  configResolved(c){
    const one=c.plugins.filter(p=>p.name==="private-m04-69");
    assert.equal(one.length,1);stamp.m04Plugins=one.length;
    assert.equal(c.mode,"production");assert.equal(c.build.target,"es2022");assert.equal(c.base,"./");
    const actual=Object.fromEntries(Object.entries(c.env).filter(([k])=>k.startsWith("VITE_WS_")));
    for(const [key,val] of Object.entries(c.define)){
      if(key.startsWith("import.meta.env.VITE_WS_")){
        const name=key.slice(16);
        actual[name]=JSON.parse(val);
      }
    }
    for(const [k,v] of Object.entries(flags)){
      const name=k.startsWith("VITE_")?k:"VITE_"+k.replace(/_OPTIN$/,"");
      assert.equal(actual[name],v,k);stamp.flags[k]=actual[name];
    }
    assert.deepEqual(Object.keys(actual).filter(k=>k.startsWith("VITE_WS_PRIVATE_")).sort(),
      Object.keys(flags).filter(k=>k.startsWith("VITE_")).sort());
    assert.equal(actual.VITE_WS_M02_UNIFIED,"1");
    assert.equal(actual.VITE_WS_M02_WORLD,"1");
    assert.equal(actual.VITE_WS_M02_MINI_FRAME_METER,"");
    assert.equal(c.define.__WS_PRIVATE_CREEK__,"true");
    assert.equal(c.define.__WS_PRIVATE_FACADES__,"true");
    stamp.effective=Object.fromEntries(Object.entries(actual).filter(([k,v])=>v!=="").sort());
    stamp.target=c.build.target;
    stamp.config=h(read(c.configFile));
  },
  transform(code,id){
    if(id!==resolve("src/main.ts"))return null;
    stamp.mainVisits=(stamp.mainVisits??0)+1;
    stamp.transformedMain=h(code);
    for(const expr of ["mountM04B(","mountHabitat(",".mountRidge(","makeM04Tour(","m04d.step(","m04tour.step(","m04tour.observe("]){
      stamp.mounts[expr]=code.split(expr).length-1;
      assert.equal(stamp.mounts[expr],1,expr);
    }
    return null;
  }
};
const result=await build({configFile:resolve("vite.m02-world.config.ts"),mode:"production",logLevel:"warn",plugins:[cfg],
  build:{outDir:join(out,"web"),copyPublicDir:false,emptyOutDir:false}});
assert.equal(stamp.mainVisits,1);
const chunks=result.output.filter(f=>f.type==="chunk");
stamp.chunks=chunks.length;
for(const name of ["main","preview/m04-d/ridge","preview/m04-tour/guide","cartography/m04-a-surface","cartography/m04b-lamina.local",
  "cartography/m02-coach-service.local","cartography/m02-transfer-native-fixture","cartography/m02-unified-yard.local",
  "world/p0-owner53","world/local-index","world/p0-coach67","world/p0-dock55","world/sealed-cells","world/p0-motion83","animation/actions","animation/powerGrip"]){
  const owners=chunks.filter(chunk=>Object.keys(chunk.modules).some(x=>x===resolve("src/"+name+".ts")));
  stamp.owners[name]=owners.length;
  assert.equal(owners.length,name==="world/p0-motion83"?+b:1,name);
}
const graph=new Set([read(join(out,"web/index.html"),"utf8").match(/<script\b[^>]*\bsrc=["'](?:\.\/|\/)?(assets\/index-[\w-]+\.js)["']/)?.[1]]);
let js="";
for(const name of graph){
  assert(chunks.some(c=>c.fileName===name));
  const body=read(join(out,"web",name),"utf8");js+=body+"\n";
  for(const m of body.matchAll(/(?:\bfrom\s*|\bimport\s*(?:\(\s*)?)["']\.\/([\w.-]+\.js)["']/g))graph.add("assets/"+m[1]);
}
assert.equal(graph.size,chunks.length);stamp.reachable=graph.size;
for(const token of ["召唤客车","靠窗落座","m02Coach","windstars.u01-g-m02-unified-copy-v2.","https://appassets.androidplatform.net",
  "KHR_parallel_shader_compile","playerPath58","s43-leaf-edit:","m04-six-walks","m04-a/L0/","windstars/m04b/dry-wall",
  "windcomb","petalshade","mica-brow","copper-slit","沿大石西侧下坡","new-attachment","unproved coach"])assert(js.includes(token),token);
for(const k of ["m02-dual-entry","m02-unified-yard.local","m02-forge-p054.local","p0-owner53","sealed-cells","p0-query56","p0-terrain59","p0-warm59","dock-sweep"])
  assert.equal([...graph].filter(s=>s.startsWith("assets/"+k+"-")).length,1,k);
for(const k of ["m02-forge-cold-cohort.local","m02-forge-co-install-recovery.local"])
  assert(![...graph].some(s=>s.startsWith("assets/"+k+"-")));
stamp.hooks={};
for(const id of ["__p0Query56","__p0Dock55","__p0Guard53","__p0Motion83","__p0Cabin85"]){
  const n=[...js.matchAll(/Object\.defineProperty\([^,]+,"(__p0\w+)",\{value:/g)].filter(m=>m[1]===id).length;
  assert.equal(n,id.endsWith("83")||id.endsWith("85")?+b:1,id);stamp.hooks[id]=n;
}
assert.equal(js.split("m04-six-walks").length-1,1);
assert.equal(js.includes("cabin85-"),b);
assert(!js.includes("VITE_WS_PRIVATE_P0_MOTION_83")&&!js.includes("VITE_WS_PRIVATE_P0_CABIN_85"));
const bundle=req("esbuild").buildSync({entryPoints:["src/core/u01-v2-copy.ts"],bundle:true,write:false,format:"esm",platform:"node",
  define:{"import.meta.env":JSON.stringify(stamp.effective)}});
const {prepareV2Copy,copyPrefix}=await import("data:text/javascript;base64,"+Buffer.from(bundle.outputFiles[0].contents).toString("base64"));
assert.equal(copyPrefix,"windstars.u01-g-m02-unified-copy-v2.");
const reads=[],blank={length:0,getItem:k=>{reads.push(k);return null},setItem:()=>assert.fail("premature write")};
const origin="https://appassets.androidplatform.net";
const reject=["http://127.0.0.1:4747/","http://127.0.0.1:4848/",origin+"/",origin+"/index.html?x=1",origin+"/index.html#x",origin+"/preview.html"];
for(const url of reject)assert.throws(()=>prepareV2Copy(blank,url),/存档保护/);
assert.equal(reads.length,0);assert(prepareV2Copy(blank,origin+"/index.html").book.writable);
stamp.rejectedBeforeRead=reject.length;
write(join(out,"observed.json"),JSON.stringify(stamp,null,2)+"\n",{flag:"wx"});
console.log("OBSERVED",kind,stamp.mainVisits,stamp.chunks,stamp.hooks);
