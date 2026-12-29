// Isolated native scene comparison builder. Never placed in the game bundle.
const fs=require("node:fs"),assert=require("node:assert/strict"),crypto=require("node:crypto")
const {resolve,join}=require("node:path"),{createRequire}=require("node:module")
const out=resolve(process.argv[2]),code=join(out,"coach"),req=createRequire(join(code,"package.json"))
const read=p=>fs.readFileSync(p),write=(p,b)=>{
 const dest=join(out,p)
 if(fs.existsSync(dest)){assert(read(dest).equals(Buffer.from(b)));return}
 fs.writeFileSync(dest,b,{mode:0o600,flag:"wx"})
}
const sha=bytes=>crypto.createHash("sha256").update(bytes).digest("hex")
const observed=JSON.parse(read(join(out,"observed.json")))
const inputs=resolve(process.argv[3])
const pins={
 "districts.json":["field-habitat-v1/districts.json","5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4"],
 "surface-flora-compiled.json":["flora.json","6dfcb5e33583a30bc7e730e3010c4a9a2188f3e94e620caf76ce272f26685b5c"]
}
// This offline Node exporter supplies the two build-time catalogs and the offline
// origin for the terrain module. It never opens a profile or runs a game session.
;(async()=>{
const built=await req("esbuild").build({alias:{"@dimforge/rapier3d-compat":join(code,"node_modules/@dimforge/rapier3d-compat/rapier.es.js")},plugins:[{name:'catalogs',setup(b){
 b.onResolve({filter:/^\.\/(districts|surface-flora-compiled)\.json$/},a=>{
   const [file,hash]=pins[a.path.slice(2)],path=join(inputs,file)
   assert.equal(sha(read(path)),hash)
   return {path}
 })
}}],stdin:{resolveDir:code,loader:"ts",contents:read(join(__dirname,"plate.ts")).toString()},
 define:{"import.meta.env":JSON.stringify({...observed.effective,PROD:true,DEV:false}),FOOT:JSON.stringify(JSON.parse(read(join(out,"native-walk.json"))).watch.xyz),
 __WS_PRIVATE_CREEK__:"true",__WS_PRIVATE_FACADES__:"true"},bundle:true,format:"iife",platform:"browser",write:false})
 write("plate.private.js",built.outputFiles[0].contents)
 console.log('plate',sha(built.outputFiles[0].contents))

})().catch(err=>{console.error(err);process.exitCode=1})
