// Observe native 06 controls on 07's host. No mutation of game, train, lift or storage.
import assert from "node:assert/strict"
import {readFileSync as read,writeFileSync as write,existsSync} from "node:fs"
import {join,resolve} from "node:path"
import {pathToFileURL} from "node:url"
import {createHash} from "node:crypto"
process.umask(0o077)
const [driver,recovery,web,approach,out]=process.argv.slice(2).map(x=>resolve(x))
assert(out&&!existsSync(out)&&!existsSync(out+".live.json"))
const folder=join(driver,"tests/m04-tour")
let source=read(join(folder,"train.mjs"),"utf8")
assert.equal(createHash("sha256").update(source).digest("hex"),"bac8fe072e81ca342b5afdb0f694a471126e22de24f4b08cf3f3deb4acbee858")
source=source.replace('  const op=operator(s,e=>{events.push(e);',"  const dataset=canvas.dataset,field=id=>JSON.parse(dataset[\"m02\"+id]||\"null\")\n  const site=field(\"TideShaft\"),short={id:site.id,home:site.home,signal:site.signal,reverseSignal:site.reverseSignal,\n    deck:site.deck,rise:site.rise,closedPort:site.closedPort,noPublicRouting:site.noPublicRouting,oldTideWestInService:site.oldTideWestInService}\n  assert(site.noPublicRouting&&!site.oldTideWestInService&&!site.upperReceiverNative&&site.closedPort===\"m02.ridge-link.run.end\")\n  const samples=[],stats={reads:0,minimum:0,maximum:0,brakeHold:0,up:0,down:0,pinMotion:0,openMotion:0,missingRider:0,\n      minY:Infinity,maxY:-Infinity,pausedS:0,maxStep:0,observedBlockers:[],offPlatformBrake:0}\n  const plainStep=s.step\n  let lastP=game.p.clone()\n  s.step=(...args)=>{\n    const result=plainStep(...args)\n    stats.maxStep=Math.max(stats.maxStep,lastP.distanceTo(game.p));lastP.copy(game.p)\n    if(!r.mounted())return result\n    const v=field(\"LiftRide\")\n    if(!v)return result\n    stats.reads++\n    assert.equal(v.id,site.id)\n    stats.minimum=Math.min(stats.minimum,+dataset.m02Speed)\n    stats.maximum=Math.max(stats.maximum,+dataset.m02Speed)\n    if(dataset.m02Blocker&&!stats.observedBlockers.includes(dataset.m02Blocker))stats.observedBlockers.push(dataset.m02Blocker)\n    if(v.brake===\"brake\")stats.brakeHold++\n    if(Math.abs(v.dy)>1e-9){\n      if(v.dy>0)stats.up++;else stats.down++\n      stats.minY=Math.min(stats.minY,v.y);stats.maxY=Math.max(stats.maxY,v.y)\n      if(v.gate.some(Boolean))stats.openMotion++\n      if(v.pins.some(Boolean))stats.pinMotion++\n      if(!v.rider)stats.missingRider++\n      if(Math.abs(v.station-site.deck)<1e-5)stats.pausedS++\n    }\n    if(v.phase===\"fault\")throw Error(\"Lift fault\")\n    return result\n  }\n  const op=operator(s,e=>{events.push(e)\n    const v=field(\"LiftRide\"),sw=field(\"TideSwitch\"),proof=field(\"TideProofs\"),deck=v&&{\n      y:v.y,rider:v.rider,phase:v.phase,brake:v.brake,gate:v.gate,pins:v.pins,align:v.align,permit:v.permit,deckFit:v.deckFit,\n      ready:v.ready,movingWithPin:v.movingWithPin,movingSteps:v.movingSteps,ports:v.ports}\n    const p0=canvas.__p0SealedRead()\n    if(e.event===\"braked\"&&e.phase===\"ride\"&&e.speed===0&&!e.at)stats.offPlatformBrake++\n    samples.push({...e,layer:r.liveLayer?.()??s.world.layer(game.p),active:p0.active,fallback:p0.fallback,\n      deck,sw,rev:field(\"TideReverseBrake\"),proof,mode:dataset.m02StopMode,target:dataset.m02Target})\n    writeFileSync(out+\".live.json\",JSON.stringify({short,stats,samples},null,2)+\"\\n\",{mode:0o600})\n    ")
const path=join(folder,"observed.mjs")
write(path,source,{flag:"wx"})
process.argv=[process.execPath,path,recovery,web,approach,out]
await import(pathToFileURL(path))

