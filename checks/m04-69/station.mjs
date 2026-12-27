// Original strict R8 station scenario with the visual modules mounted. No moving departure.
import assert from "node:assert/strict"
import {readFileSync as read,writeFileSync as write,existsSync,mkdirSync} from "node:fs"
import {resolve,join} from "node:path"
import {pathToFileURL} from "node:url"
import {createHash} from "node:crypto"
import {spawnSync} from "node:child_process"
process.umask(0o077)
const [checks,stage,donor,driver,web,rec,seed,out]=process.argv.slice(2).map(x=>resolve(x))
assert(out&&!existsSync(out),"CHECKS57 STAGE M04_06 STRICT67_RIDE WEB_TOUR REC SEED54 NEW_OUTPUT")
const pin=(p,h)=>{const b=read(p);assert.equal(createHash("sha256").update(b).digest("hex"),h,p);return b.toString()}
const lib=join(checks,"inputs.mjs")
pin(lib,"a2430837ec2f331132e46f5c5d8099816e08228e881c7d255349cad56bbb3262")
const {baseEnv,sub,source,webInventory,json,save}=await import(pathToFileURL(lib))
const root=join(stage,"coach"),current=source(root),manifest=webInventory(web).manifest
assert.equal(current.sha256,json(join(stage,"stage.json")).candidate)
assert.equal(manifest.sha256,"c31c63591750b8ad8c40ad9c1b1fa4aa50005fad67406600d59c72d14632e55b")
const donorFile=join(donor,"checks/m04-ab/manifest.json")
const m=JSON.parse(pin(donorFile,"96bc2452a8efa9ac522ac4b5f9b7ea900fdcba5a081481a4ae87844e8c5be568"))
const plan=json(join(root,"checks/m04-a/receipts/pair/habitat.plan.json"))
const hash=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex")
assert.equal(hash(m.sites),m.sitesSHA256);assert.equal(hash(plan),m.planSHA256)
const file=k=>join(out,k)
let code=pin(join(driver,"yard.mjs"),"700f9ed51522777ff4faccbe20b03babd39fc92d52205c5b63dfaaa291ae8d3a")
const edit=(before,after)=>code=sub(code,before,after)
edit("d310977ee054925ca7608f2a5bbb91c2ad0ceac30c3ae60be991dc331221b406",manifest.sha256)
edit("87aa56313129457671257ca308a2fafa9a08ff3c3e49364aa21604533746c82f",current.sha256)
edit("  (await mod('land')).beginLandmarks();","  (await mod('land')).terrain(scene)(0);\n  (await mod('land')).beginLandmarks();")
edit("    { scenery } = await mod('world/scenery'),", "    { scenery } = await mod('world/scenery'),\n    { bloom } = await mod('world/bloom'),")
edit("  const lod = scenery(scene, phys, collection);", "  const lod = scenery(scene, phys, collection);\n  bloom(scene);")
edit("  await world.cavern.artsReady;",`  await world.cavern.artsReady;
  (await mod("batch")).batch(scene);
  (await mod("render")).paintWorld(scene,new T.Texture(),collection,0);
  const countM=()=>[phys.world.colliders.len(),phys.world.bodies.len()];
  report.beforeM=countM();
  const m04b=(await mod("cartography/m04b-lamina.local")).mountRelief(scene,${JSON.stringify(m.sites)});
  const m04a=(await mod("cartography/m04-a-surface")).mountHabitat(scene,collection,${JSON.stringify(plan)});
  assert.deepEqual(report.beforeM,countM());`)
edit("  io = controls(game, rail);",`  io = controls(game, rail);
  const origCount=countM();
  const m04d=(await mod("preview/m04-d/ridge")).mountRidge(
    {scene,collection,height,world,toast:noop,clearance:(o,d,l)=>lod.clearance(o,d,phys.ray(o,d,l))},
    {visual:true,discovery:true},canvas.dataset);
  const m04tour=(await mod("preview/m04-tour/guide")).makeTour(()=>world.layer(game.p),canvas.dataset,
    {ridge:()=>m04d.visit.snapshot().phase,star:()=>!!m04d.base.session.snapshot().collected.length},noop);
  assert.deepEqual(origCount,countM());
  report.m04={entryCounts:origCount,tilesA:m04a.tiles.length,tilesB:m04b.tiles.length,ridge:!!m04d.visit,
    guide:m04tour.snapshot()};`)
edit("      world.tick(game.p);",`      world.tick(game.p);
      const foot=!rail.busy()&&phys.grounded&&!game.air&&!game.climb&&!game.glide&&!game.fly&&!game.swim;
      m04d.step(game.p,foot);
      if(m04tour.active())m04tour.step(game.p,foot,io.read().yaw,rail.busy());
      assert(!m04tour.active());`)
edit("    note(label,{position:pos()", "    note(label,{worldCount:countM(),position:pos()")
mkdirSync(out)
for(const [k,p] of [["host.ts","ec3698a99b01d1c6524917e3342c70f653506d7b13c0cc9814f253b4599770ef"],["input.json","490c5db22ec7ac2588ca9def9423b325d71fcd6d05c278e2fe74b3f579d719a6"]])
  write(file(k),pin(join(driver,k),p),{flag:"wx"})
write(file("yard.mjs"),code,{flag:"wx"})
const result=spawnSync(process.execPath,[file("yard.mjs"),root,web,join(rec,"field-habitat-v1/districts.json"),join(rec,"flora.json"),seed],
  {cwd:root,env:baseEnv(),encoding:"utf8",stdio:["ignore","pipe",2],maxBuffer:16*1024*1024})
assert.equal(result.status,0)
const full=JSON.parse(result.stdout.split("C03_REPORT ").at(-1))
const {state,ticks,events,audit67,dock67,state67,final67,path,beforeM,m04}=full
assert.equal(state,"PASS_RIDE");assert.equal(ticks,2444)
assert(m04.tilesA===2&&m04.tilesB===2&&m04.ridge)
assert.equal(state67,"20ab1a36324a88694a5363da1c1b056a7ed308466c3e44da81f81bd8755fe632")
assert.equal(path.trace,"504c25047bf3a5175d1a1195855d8441013008f48fdd3a167c2343dfdbf479f0")
assert.equal(path.coachTrace,"504c887451206737cff25f2125aaa4d5678ac2df13dcf6389db8f317a6d2cebb")
assert.equal(audit67.pairHash,"1847a971d4d653e63bd80c3b41b55ea857636328a48f564f4721f5e8f192ddf3")
assert(audit67.penetrations===0&&audit67.checks===8992&&audit67.removed===15)
assert(events.find(e=>e.s==="ordinary-reload").legacy===8&&events.find(e=>e.s==="seated").queue===0)
assert(!final67.fallback&&dock67.opens===1&&dock67.closes===1&&dock67.refusals===2)
const milestones=events.map(({s,tick,grounded,worldCount,legacy,queue,p0})=>({s,tick,grounded,worldCount,legacy,queue,p0}))
const proof={status:"PASS",scope:"Native, synthetic approach only, 69 strict controls + M04 mounted. No GPU, moving passenger or departure.",
  state,ticks,source:current.sha256,web:manifest.sha256,originalStateAndContactMatch:true,
  beforeM,m04,audit67,dock67,state67,final67,path,milestones}
save(file("station.json"),proof)
console.log(state,ticks,state67,path,audit67,dock67)
