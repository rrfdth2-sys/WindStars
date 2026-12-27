// Generate the native test only. No writes to game files, Web assets, profiles or running game state.
import assert from 'node:assert/strict'
import {readFileSync as read,writeFileSync as write,mkdirSync,existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {execFileSync as run} from 'node:child_process'
process.umask(0o077)
const [refs,combined,adapter,out]=process.argv.slice(2,6).map(k=>resolve(k)),test=process.argv[6]
assert(out&&!existsSync(out)&&['station','ride'].includes(test))
const sha=b=>createHash('sha256').update(b).digest('hex')
function pin(p,h){const b=read(p);assert.equal(sha(b),h,p);return b.toString()}
const entry=join(refs,'48/inputs.mjs')
pin(entry,'519ecfc8a2f86ad49782135b2206d92e4a1c19706721701ff4c06a4c12a784a1')
const {source,sub}=await import(pathToFileURL(entry))
const stage=JSON.parse(pin(join(refs,'stage.json'),'f127849ba8c080ac06bc75b186978480c9f9b0f008834ec9edda6fee9638ed60'))
const root=join(combined,'coach'),subject=source(root)
assert.equal(subject.sha256,stage.candidate)
assert.equal(subject.count,852)
const driver=join(adapter,'50')
let code=pin(join(driver,'yard.mjs'),'9e0bb863735946a4a316b64db4d84fc6b17072ea5b6d49bd8963dc18896a48da')
const host=pin(join(driver,'host.ts'),'ec3698a99b01d1c6524917e3342c70f653506d7b13c0cc9814f253b4599770ef')
const fixture=pin(join(driver,'input.json'),'490c5db22ec7ac2588ca9def9423b325d71fcd6d05c278e2fe74b3f579d719a6')
const sceneSource=pin(join(root,'tools/m04-a/native-host.mjs'),'c77807c23b4cbe4eea52cc1a68457a2257d3606e7d0890c7d229a9a5f0b41b13')
const replace=(a,b,n)=>{code=sub(code,a,b,n)}
function segment(txt,a,b){const i=txt.indexOf(a),j=txt.indexOf(b,i+1);assert(i>=0&&j>i,a);return txt.slice(i,j)}
const deltas=Object.fromEntries(stage.deltas.map(d=>[d.file,d.after]))
replace('809381dba46ef1643a5ef86352706da4e96d5b29323122f6156e4eb4979e592a','6306e2c92ceeb58afcafb48e907a004604f6ceb8d1e72b531671c0e893af7d56')
replace('c2b450c4da6da32c73ddd0527d7e95f69133e4d8b05be9b4452778aa74aa4588',stage.model)
replace(segment(code,'const report = {lane,source:', '  scope: field'),
 'const report = {lane,caseName:'+JSON.stringify(test)+',source:'+JSON.stringify(stage.candidate)+',changes:'+JSON.stringify(deltas)+',\n')
replace('R8-69 + M02-50','R8-69 Unified D + tour + terminal slope')
replace("const note = (s, details = {}) => {",[
 "import {appendFileSync as append,writeFileSync as write,renameSync as rename} from 'node:fs';",
 "const local=k=>fileURLToPath(new URL(k,import.meta.url));",
 "const flush=(name,data)=>{write(local(name+'.tmp'),JSON.stringify(data)+'\\n',{flush:true});rename(local(name+'.tmp'),local(name))};",
 "const saveRaw=()=>flush('partial.local.json',report);",
 "const note = (s, details = {}) => {"
].join('\n'))
replace("  report.events.push({ s, tick: report.ticks, ...details });",[
 "  report.events.push({ s, tick: report.ticks, ...details });",
 "  append(local('milestones.local.jsonl'),JSON.stringify(report.events.at(-1))+'\\n',{flush:true});saveRaw();"
].join('\n'))
replace("  console.log('C03_REPORT ' + JSON.stringify(report));","  saveRaw();flush('complete.local.json',report);console.log('FINISH',report.state,report.ticks,report.error??'');")
replace('  phys?.world.free();','  saveRaw();phys?.world.free();')
replace('  assert(initial&&old.length===8);', "  assert(initial&&old.length===8);assert.equal(sha(here('input.json')),'490c5db22ec7ac2588ca9def9423b325d71fcd6d05c278e2fe74b3f579d719a6');report.legacyInput=sha(JSON.stringify(old));")
// The stationary case uses the eight exact R8-92 controls. The ride keeps both M02-48 control values.
if(test==='station')replace('+SLOT,JSON.stringify(fixture)]','+SLOT,seed]',2)
replace('  const scene = new T.Scene(),', '  const land=await mod("land"),{waters}=await mod("cartography/water/map"),quality=2;\n  const scene = new T.Scene(),')
replace(segment(code,"  (await mod('land')).beginLandmarks();",'  const { starCourt }'),"  sky.quality(quality);\n"+segment(sceneSource,'    const terrain=land.terrain(scene);','    const zone=').replace('terrain(0)','terrain(quality)'))
replace("  loader.register(() => ({ name: 'TEST_RIG_ONLY', loadTexture: async () => new T.Texture() }));",'  // Decode assets through the M04 Node image adapter.')
replace("  const world = new WorldCore(", "  const {CaveGuide}=await mod('exploration/wayfinding'),{bloom}=await mod('world/bloom'),{diveOptics}=await mod('water/optics');\n  const world = new WorldCore(")
replace('  starCourt(scene, phys);','  new CaveGuide(scene,world,phys);\n  starCourt(scene, phys);')
replace('  falls(scene, phys, collection);','  bloom(scene);falls(scene, phys, collection);diveOptics(scene,sky);')
replace('  await world.cavern.artsReady;',[
 '  await world.cavern.artsReady;',
 segment(sceneSource,'    (await mod("batch")).batch(scene);','    const canvas=new UI()').replace('collection,0)','collection,quality)'),
 '  const sites=JSON.parse(read(join(root,"checks/m04-ab/manifest.json"))).sites, plan=JSON.parse(read(join(root,"checks/m04-a/receipts/pair/habitat.plan.json")));',
 '  assert.equal(sha(JSON.stringify(sites)),"17089d61919e401b4993d8bb7e2f5fe218099f75073603283bc1b203c2258352");',
 '  assert.equal(sha(JSON.stringify(plan)),"cdb16a24f8fc63b2d5c414e1c81296d9e0a61d9e7bb8b14240b6ce20ebff6a54");',
 '  const counts=()=>[phys.world.colliders.len(),phys.world.bodies.len()];const beforeVisual=counts();',
 '  const relief=(await mod("cartography/m04b-lamina.local")).mountRelief(scene,sites);',
 '  const meadow=(await mod("cartography/m04-a-surface")).mountHabitat(scene,collection,plan);',
 '  assert.deepEqual(counts(),beforeVisual);'
].join('\n'))
replace('  io = controls(game, rail);',[
 '  io = controls(game, rail);',
 '  const beforeRidge=counts();',
 '  const ridge=(await mod("preview/m04-d/ridge")).mountRidge({scene,collection,height,world,toast:noop,clearance:(o,d,l)=>lod.clearance(o,d,phys.ray(o,d,l))},{visual:true,discovery:true},canvas.dataset);',
 '  const guide=(await mod("preview/m04-tour/guide")).makeTour(()=>world.layer(game.p),canvas.dataset,{ridge:()=>ridge.visit?.snapshot().phase??"idle",star:()=>!!ridge.base.session?.snapshot().collected.length},noop);',
 '  assert.deepEqual(counts(),beforeRidge);assert(!guide.active()&&ridge.visit&&ridge.base.session);',
 '  report.tour={quality,initial:guide.snapshot(),beforeVisual,beforeRidge,collisionDelta:0};'
].join('\n'))
replace("segment(main, 'const commands: Record<string, string>', '    world.tick(p);') + '\\n}'","segment(main, 'const commands: Record<string, string>', '    world.tick(p);') + '\\nreturn transported;\\n}'")
replace('      io.simulate(step);','      const carried=io.simulate(step);')
replace('      school.tick(step, game.p, 1);',[
 '      const foot=!carried&&!rail.busy()&&phys.grounded&&!game.air&&!game.climb&&!game.glide&&!game.fly&&!game.swim;',
 '      ridge.step(game.p,foot);if(guide.active())guide.step(game.p,foot,io.read().yaw,rail.busy());',
 '      school.tick(step,game.p,quality);'
].join('\n'))
// Capture the original seven meshes and deck before arming; no protected-world enumeration.
replace('  (await mod("world/sealed-cells")).armSealedCells(phys,canvas);',[
 '  phys.stream(game.p);phys.world.updateSceneQueries();scene.updateMatrixWorld(true);',
 '  const fixedNames=[...Array.from({length:7},(_,i)=>"exit."+i),"board"];',
 '  const pieces=fixedNames.map(id=>scene.getObjectByName("m02.ridge-tide.exchange."+id));assert(pieces.every(Boolean));',
 '  const supportNames=new Map(),terminal=[];',
 '  phys.world.forEachCollider(c=>{',
 '    const pos=c.translation();const i=pieces.findIndex(o=>o.position.distanceTo(pos)<.00005);if(i<0)return;',
 '    assert(c.isEnabled()&&!c.isSensor()&&!c.parent());supportNames.set(c.handle,fixedNames[i]);if(i===6)terminal.push(c);',
 '  });',
 '  assert.equal(supportNames.size,8);',
 '  (await mod("world/sealed-cells")).armSealedCells(phys,canvas);'
].join('\n'))
replace('  phys.world.forEachCollider(c=>{if(board.position.distanceTo(c.translation())<.00005)candidates.push(c)});','  for(const c of terminal)if(board.position.distanceTo(c.translation())<.00005)candidates.push(c);')
if(test==='station'){
 replace(segment(code,"        click('depart');","        click('stand');"),"        assert(q().legs===1&&q().v===0&&q().fixed&&q().door&&q().seat.phase==='seated');\n")
 replace('        for(const m of Object.values(metres))assert(Math.abs(m-18.73928985)<.001);', '        assert(Math.abs(metres.calling-18.73928985)<.001&&!metres.outbound&&!metres.inbound);')
 replace("  report.state='PASS_'+lane.toUpperCase();","  report.state='PASS_STATION';")
}
replace('  let section=null;',[
 '  let section=null;',
 '  const reads=report.reads={checked:0,low:Infinity,high:0,firstFallback:null,fullTicks:0,bufferFailures:0,legacy:8,clicks:[],guardReasons:[],contactTicks:{},changes:[],tread:[],lastGround:null};',
 '  const ledger=createHash("sha256");let rows="",seenState="",part=0;',
 '  function checkpoint(){if(!rows)return;const file="steps-"+String(++part).padStart(3,"0")+".local.jsonl";write(local(file),rows,{flag:"wx",flush:true});ledger.update(rows);rows="";saveRaw()}',
 '  function sampleNative(s){',
 '    const n=report.ticks,c=q(),guard=canvas.__p0Guard53(),k=phys.controller,busy=rail.busy(),p=game.p;',
 '    assert.equal(n,worldSteps);assert.equal(n,s.steps-begin.steps);assert(s.buffers.length===2&&s.buffers.every(Boolean));',
 '    assert(s.total===7784&&guard.vehicles===5&&guard.lifts===2&&guard.owned===7784&&game.health===100);',
 '    assert.equal(phys.capsule.isEnabled(),!busy);assert(!game.swim&&!game.fly);',
 '    if(s.fallback)assert.equal(s.active,7784);',
 '    if((s.fallback||guard.fallbacks)&&!reads.firstFallback)reads.firstFallback={tick:n,reason:s.fallback||guard.reason,active:s.active,phase:c?.phase,seat:c?.seat.phase};',
 '    if(s.fallback&&!reads.guardReasons.includes(s.fallback))reads.guardReasons.push(s.fallback);',
 '    reads.low=Math.min(reads.low,s.active);reads.high=Math.max(reads.high,s.active);reads.fullTicks+=+(s.active===7784);reads.checked++;',
 '    const label=section?.label||"",hits=[];',
 '    if(section){',
 '      const plate=c?.door?scene.getObjectByName(site.map.id+".boarding-plate"):null;',
 '      for(let j=0;j<k.numComputedCollisions();j++){',
 '        const h=k.computedCollision(j),v=h?.collider;if(!v)continue;',
 '        const name=supportNames.get(v.handle)??(plate&&plate.position.distanceTo(v.translation())<.00005?"plate":v.parent()?"body":"other");',
 '        const dy=round(h.witness1.y-last.y);hits.push([name,round(h.normal1.y),dy,round(h.witness1.y-p.y),v.isEnabled(),v.isSensor()]);',
 '        if(name==="exit.6")reads.tread.push({tick:n,label,normalY:round(h.normal1.y),height:dy,change:round(p.y-last.y),ground:phys.grounded,computed:k.computedGrounded(),climb:game.climb,wall:phys.wall,vy:round(game.v.y),step:round(k.autostepMaxHeight())});',
 '      }',
 '      for(const name of new Set(hits.map(h=>h[0]))){const d=reads.contactTicks[label]??={};d[name]=(d[name]??0)+1}',
 '    }',
 '    const state=[s.active,s.fallback||"",c?.phase||"yard",c?.seat.phase||"walk",c?.door||false];',
 '    if(JSON.stringify(state)!==seenState){reads.changes.push([n,...state]);seenState=JSON.stringify(state)}',
 '    const record={n,label,p:p.toArray(),ground:phys.grounded,computed:section?k.computedGrounded():null,air:game.air,climb:game.climb,wall:phys.wall,anim:game.anim,vel:game.v.toArray(),',
 '      limit:section?round(k.autostepMaxHeight()):null,snap:section?round(k.snapToGroundDistance()):null,delta:p.distanceTo(last),enabled:phys.capsule.isEnabled(),busy,steps:s.steps,solves:worldSteps,active:s.active,',
 '      fallback:s.fallback,guard:guard.reason,guardFallbacks:guard.fallbacks,buffers:s.buffers,vehicles:guard.vehicles,lifts:guard.lifts,fullIndexes:s.fullIndexes,',
 '      coach:c?{phase:c.phase,seat:c.seat.phase,v:c.v,brake:c.brake,s:c.s,deck:c.deck,cabin:c.coachFloor,door:c.door,fixed:c.fixed,same:c.same,lock:c.lock,blocked:c.blocked,receiver:c.receiver,shaft:c.shaft,donor:c.donor,queue:c.queued}:null,hits};',
 '    rows+=JSON.stringify(record)+"\n";if(n%60===0)checkpoint();',
 '  }'
].map(s=>s.replace('+"\n"','+"\\n"')).join('\n'))
replace('    const a0=canvas.__p0SealedRead();', '    const a0=canvas.__p0SealedRead();sampleNative(a0);')
replace('    b.click();',"    b.click();report.reads.clicks.push([report.ticks,key]);")
replace('  const mark=(label,extra={})=>note(label,{position:pos(),grounded:phys.grounded,...extra,p0:p0()});',[
 '  const mark=(label,extra={})=>{',
 '    const a=q();const live=a?{phase:a.phase,legs:a.legs,v:a.v,s:a.s,brake:a.brake,seat:a.seat.phase,capsule:a.seat.capsule,door:a.door,fixed:a.fixed,cabin:a.coachFloor,deck:a.deck,blocked:a.blocked,queue:a.queued,lock:a.lock,receiver:a.receiver}:null;',
 '    note(label,{position:pos(),grounded:phys.grounded,...extra,p0:p0(),live,hidden:elements.get("m02-unified-yard-controls").hidden,protectedKeys:keysOK()});checkpoint()',
 '  };'
].join('\n'))
replace("        mark('ordinary-reload',{reopened:true,saves,legacy:keysOK()});",[
 "        mark('ordinary-reload',{reopened:true,saves,legacy:keysOK(),error:horizontal(restored,game.p),canStand:phys.canStand(restored)});",
 '        reads.lastGround={tick:report.ticks,ground:phys.grounded,wall:phys.wall,climb:game.climb,positionError:horizontal(game.p,access),legacy:keysOK(),panel:elements.get("m02-unified-yard-controls").hidden,closed:!q().door&&!q().fixed};',
 '        assert(phys.grounded&&!game.air&&!game.climb&&!game.swim&&!game.fly&&phys.capsule.isEnabled()&&keysOK()===8);'
].join('\n'))
replace('  report.path={walkM:',[
 '  checkpoint();reads.rawHash=ledger.digest("hex");reads.parts=part;reads.legacy=keysOK();report.tour.final=guide.snapshot();',
 '  assert.equal(reads.legacy,8);assert.equal(reads.checked,report.ticks);assert.equal(sample.air+sample.climb+sample.wall+sample.assist,0);',
 '  assert(reads.tread.some(h=>h.label==="outside-ramp"&&h.ground&&!h.climb&&!h.wall&&h.step===.32));',
 '  assert(!q().door&&!q().fixed&&q().blocked===2&&phys.grounded&&!rail.busy());',
 '  assert(!report.contacts.length&&report.candidateKeys.length===2);',
 '  report.path={walkM:'
].join('\n'))
mkdirSync(out)
const put=(name,b)=>write(join(out,name),b,{flag:'wx'})
put('yard.mjs',code);put('host.ts',host);put('input.json',fixture)
run(process.execPath,['--check',join(out,'yard.mjs')])
const meta={test,source:subject.sha256,web:'6306e2c92ceeb58afcafb48e907a004604f6ceb8d1e72b531671c0e893af7d56',driver:sha(code),host:sha(host),fixture:sha(fixture),proof:sha(code+host)}
put('pins.json',JSON.stringify(meta,null,2)+'\n');console.log(meta)
