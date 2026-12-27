// No browser profile reads. Check only the pinned bundles, the old counts and the new test reports.
import assert from "node:assert/strict"
import {readFileSync as read,readdirSync} from "node:fs"
import {join} from "node:path"
import {createHash} from "node:crypto"
import {runInNewContext} from "node:vm"
const [old,base,work,oldLog,...webTests]=process.argv.slice(2)
assert(webTests.length,"M04_LOOP_27 WORK69 NEW OLD_TOUCH_COUNTS WEB_REPORT ...")
const hash=b=>createHash("sha256").update(b).digest("hex")
const prefix="windstars.u01-g-m02-unified-copy-v2.",nav="windstars.u01-g-copy-v2.wayfinding.1"
const parking="windstars.m02-unified-yard.park.v1"
const way="src/exploration/wayfinding.ts",wayHash="088da9a4a59c26266481dfc5fb964b8b04bbdcc75f0289471c6126074fd0216d"
for(const folder of [join(old,"host"),join(base,"coach"),join(work,"work/coach")])
  assert.equal(hash(read(join(folder,way))),wayHash)
function verify(name,folder,want,tour){
  const dir=join(folder,"assets"),js=readdirSync(dir).filter(k=>k.endsWith(".js")).sort()
  const hits=[]
  for(const k of js){
    const file=read(join(dir,k))
    const keys=[...file.toString().matchAll(/windstars\.[.A-Za-z0-9-]*(?:wayfinding\.1|park\.v1)/g)].map(m=>m[0])
    if(keys.length)hits.push({file:k,sha256:hash(file),keys})
  }
  assert.deepEqual(hits.map(x=>x.keys),[[nav],[parking]])
  const b=read(join(dir,hits[0].file)),s=b.toString()
  assert.equal(hash(b),want)
  const v=s.match(/const ([\w$]+)="windstars\.u01-g-copy-v2\.wayfinding\.1"/)[1]
  const i=s.indexOf("persist(){try{this.params?.setItem("+v+",JSON.stringify({target:this.target?.id??null,signs:this.signs}))}catch{}}select(")
  assert(i>0)
  const j=s.indexOf("setSigns(",i),code=s.slice(i,j)
  assert(j>i&&code.length<300&&code.endsWith("this.persist()}"))
  const className=s.slice(s.lastIndexOf("class ",i)).match(/^class ([\w$]+)\{/)[1]
  const instance=s.slice(0,s.indexOf("=new "+className+"(")).match(/([\w$]+)$/)[1]
  const m=s.match(/\.menu\([\w$]+\("wayList"\),[\w$]+,\(\)=>\{[\w$]+\(\),([\w$]+)\.select\(\),[\w$]+\.close\(\)\}\)/)
  assert.equal(!!m,tour)
  if(tour)assert.equal(m[1],instance)
  // Exercise the exact two compiled methods in isolation, with an in-memory write recorder only.
  const calls=runInNewContext("const "+v+"="+JSON.stringify(nav)+";const calls=[];"+
    "const guide={available:true,signs:true,hud:{},params:{setItem:(k,v)=>calls.push([k,v])},"+
    code.replace("}select(","},select(")+"};guide.select();JSON.stringify(calls)",{},{timeout:1000})
  assert.deepEqual(JSON.parse(calls),[[nav,JSON.stringify({target:null,signs:true})]])
  return {name,chunks:js.length,hits,menuUsesExistingSelect:!!m,methodProbe:JSON.parse(calls)}
}
const original="0f50c41c93abfd2727c061f01ee74b33290d6e107b5a63472017d7362ed75126"
const bundles=[
  verify("M04-06",join(old,"web"),"c7a3b33fe67d21ea7951d82778a230ec1ec41b51fca86cecffd767c320f8d030",true),
  verify("69",join(base,"web-coach"),original,false),verify("69-off",join(work,"web-off"),original,false),
  verify("69-tour",join(work,"web-tour"),"19e2f06aa7415fdbbefcb90baafef50e230501b6e90f1a696819c5c7781f0154",true)]
const log=read(oldLog)
assert.equal(hash(log),"9187007f72d5986e519102ae8f926858c58aa187f2be2b7899d7c89adc176c7f")
const counts=log.toString().trim().split("\n").map(t=>JSON.parse(t)).filter(x=>x.kind==="close")
  .map(({mode,foreignLocalKeys,parkingOnly})=>({mode,foreignLocalKeys,parkingOnly}))
assert.deepEqual(counts,[{mode:"tour",foreignLocalKeys:1,parkingOnly:false},{mode:"off",foreignLocalKeys:0,parkingOnly:true}])
const checks=webTests.map(file=>{
  const {site,status,storage,manifest,initial,during,errors,before,after,capture}=JSON.parse(read(file))
  assert(status==="PASS"&&manifest==="c31c63591750b8ad8c40ad9c1b1fa4aa50005fad67406600d59c72d14632e55b")
  assert.deepEqual(errors,[])
  assert.deepEqual(storage.external,[nav])
  assert.deepEqual(storage.preference,{target:null,signs:true})
  assert.deepEqual(storage.session,[])
  assert(!storage.parking&&storage.keys.every(k=>k===nav||k.startsWith(prefix)))
  assert(initial.quality===2&&!initial.adaptive&&during.quality===2&&!during.adaptive)
  const taps=storage.inputs.filter(([,ok,type])=>ok&&type==="touch").map(([id])=>id)
  assert.deepEqual(taps,["map","SUMMARY","01","map","SUMMARY","×"])
  const visible=capture.visible.filter(o=>o.name.includes("/"+site+"/"))
  const sum=k=>visible.reduce((n,x)=>n+x[k],0)
  if(site==="petalshade"){
    assert.equal(sum("draws"),6)
    assert.equal(sum("triangles"),20076)
    assert(during.notice.includes("霞荫花湾")&&after.stamps==="霞荫花湾"&&after.title.includes("1/6"))
  }
  return {site,before:before.title,after:after.title,taps,key:storage.external[0],value:storage.preference,
    siteDraws:sum("draws"),siteTriangles:sum("triangles")}
})
const report={status:"PASS",scope:"Source and compiled keys, isolated method exercise, new 69 touch. No browser profile read.",
  originalLog:"Historical M04-06 counted the extra key without recording its name. Compiled path verified, historical name unavailable.",
  wayHash,prefix,nav,parking,counts,bundles,checks}
console.log(JSON.stringify(report,null,2))
