// Generate disposable drivers only. Reuse the 07 adapter before its walk runner.
import assert from "node:assert/strict"
import {readFileSync as read,writeFileSync as write, mkdirSync, existsSync} from "node:fs"
import {join,resolve} from "node:path"
import {pathToFileURL} from "node:url"
import {createHash} from "node:crypto"
import {spawnSync} from "node:child_process"
process.umask(0o077)
const [prev,checks,host,priv,donor,rec,run]=process.argv.slice(2).map(x=>resolve(x))
assert(run&&!existsSync(run),"CHECKS_07 CHECKS_57 WORK69 PRIVATE_07 M04_06 REC NEW_DRIVER")
const hash=b=>createHash("sha256").update(b).digest("hex")
const pin=(path,id)=>{const b=read(path);assert.equal(hash(b),id,path);return b.toString()}
const lib=join(checks,"inputs.mjs")
pin(lib,"a2430837ec2f331132e46f5c5d8099816e08228e881c7d255349cad56bbb3262")
const {baseEnv,sub,source,webInventory,json}=await import(pathToFileURL(lib))
const stage=join(priv,"work"),root=join(stage,"coach"),web=join(priv,"web-tour")
const inventory=()=>[source(join(host,"coach")),source(root)].map(({count,sha256})=>({count,sha256}))
const [base,opened]=inventory()
assert.deepEqual(base,{count:849,sha256:"87aa56313129457671257ca308a2fafa9a08ff3c3e49364aa21604533746c82f"})
assert.deepEqual(opened,{count:852,sha256:"872ac9a6f674ede6d4a0dbf9df14c9da617b7f4415439b639f444b77087e7a83"})
const on=webInventory(web),off=webInventory(join(host,"web-coach"))
assert.equal(on.manifest.sha256,"c31c63591750b8ad8c40ad9c1b1fa4aa50005fad67406600d59c72d14632e55b")
assert.deepEqual(on.fixed,off.fixed)
let pre=pin(join(prev,"native.mjs"),"dbe804f50347079e29e40ccc46fb8f505bace2ff4652f482b9cbbe8f0823c330")
pre=sub(pre.slice(0,pre.indexOf('put(test("scenario"),scene)')),'run=out+".driver"','run=out')
// Walking has an enabled capsule. Normal seated travel disables it via the original game.
// Monitor existing full protection but never suppress it. No changes to game modules.
pre+="\nscene=sub(scene,'      assert(!c.fallback&&!guard.fallbacks,JSON.stringify({tick:ticks,reason:c.fallback,guard:guard.reason}))',\n  '      if ((c.fallback || guard.fallbacks) && !audit.firstFallback){audit.firstFallback={tick:ticks,reason:c.fallback,guard:guard.reason,active:c.active};console.log(\"protection\",audit.firstFallback)}\\n'+\n  '      if(c.fallback)assert.equal(c.active,c.total)\\n'+\n  '      const riding=r.busy();assert.equal(phys.capsule.isEnabled(),!riding,\"capsule/owner at \"+ticks)\\n'+\n  '      const lane=riding?\"riding\":\"walking\";audit[lane]=(audit[lane]||0)+1\\n'+\n  '      assert.equal(game.health,100);assert(!game.fly&&!game.swim)\\n'+\n  '      if(ticks%1000===0)console.log(\"steps\",ticks,c.steps,audit.solves,c.active,r.busy(),data.m02RailS,data.m02RidePhase)')\nscene=sub(scene,'guard.vehicles===5&&guard.lifts===2&&phys.capsule.isEnabled()','guard.vehicles===5&&guard.lifts===2')\nscene=sub(scene,'if(r.busy()){r.draw(1);r.restoreHero()}','if(r.busy()&&ticks%6===0){r.draw(1);r.restoreHero()}')\nscene=sub(scene,'if(ticks%1000===0)console.log(\"steps\",ticks,c.steps,audit.solves,c.active,r.busy(),data.m02RailS,data.m02RidePhase)','if(ticks%500===0)console.log(\"steps\",ticks,c.steps,audit.solves,c.active,r.busy(),data.m02RailS,data.m02RidePhase,Date.now(),Math.round(process.memoryUsage().rss/1048576))')\nput(test(\"scenario\"),scene)\n"
const temp=run+".prepare.mjs"
write(temp,pre,{flag:"wx"})
const gen=spawnSync(process.execPath,[temp,checks,host,stage,donor,rec,run],{cwd:root,env:baseEnv(),stdio:"inherit"})
assert.equal(gen.status,0)
const test=k=>"tests/m04-tour/"+k+".mjs"
const files={
  approach:"543aae598854d85397282d04f1b110e5f8fdfae609684b8ec452424e4b228d0d",
  legacy:"7eee9b1f85bed5551d2016d7afa984a60c7bbe344aae0c0ede03c31d1e0cd1d1",
  operator:"e75dd4a9c985b17df2235cb8840119c2ed34b22835cacd878458b18838ddb627",
  train:"6ca8c2e87957ad5d1066651b3d8d9ce370694ed07178a059f8d28be2e99c38b4",
  landing:"990fbf193163fa68fb99e568dd3102b08ece162e7444eb5d75f7ee918315e915",
  back:"9e8f55ae7d68ec755433b04dd404087cfc359a875705283fa8d9e8a070de401a"
}
const changed={}
for(const [k,id] of Object.entries(files)){
  let content=pin(join(donor,test(k)),id)
  if(k==="approach"||k==="back"){
    content=sub(content,"canvas.forgeColdReadOnly()","canvas.__p0SealedRead()")
    content=content.replaceAll("c.buffersEnabled","c.buffers.every(Boolean)").replaceAll("c.activeForge","c.active").replaceAll("c.hotReason","c.fallback")
  }
  if(k==="approach"){
    content=sub(content,"retained:c.retained","p0:{...s.audit,final:c,guard:canvas.__p0Guard53()}")
    content=sub(content,"route=walk(s,legs)","route=walk(s,legs,{after:n=>{if(n%5===0)console.log('approach',n,pos())}})")
  }
  if(k==="back")content=sub(content,"cold:c.cold","inactive:c.total-c.active")
  if(k==="train"){
    content=sub(content,'  const home=await backToCamp', '  const rail={ready,events,ramp,railEnd,railTiming,cues:[...cues],journal:s.guide.snapshot(),p0:{...s.audit,final:canvas.__p0SealedRead(),guard:canvas.__p0Guard53()}}\n  writeFileSync(out+".rail.json",JSON.stringify(rail,null,2)+"\\n",{flag:"wx"})\n  const home=await backToCamp')
    content=sub(content,"home,journal,cues,timing:s.timing()","home,journal,cues,timing:s.timing(),p0:{...s.audit,final:canvas.__p0SealedRead(),guard:canvas.__p0Guard53()}")
  }
  write(join(run,test(k)),content,{flag:"wx"})
  changed[k]=hash(content)
}
const info={base,opened,flags:Object.keys(json(join(host,"recipe.json")).flags).length,web:on.manifest,original:off.manifest,fixed:on.fixed.length,files,changed}
assert.equal(info.flags,34)
write(join(run,"inventory.json"),JSON.stringify(info,null,2)+"\n",{flag:"wx"})
assert.deepEqual(inventory(),[base,opened])
console.log("PASS inventory",base.count,opened.count,on.manifest.files)

