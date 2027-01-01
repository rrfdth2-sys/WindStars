// Isolated compiled-expression tests. No browser injection, game state, storage or writes.
import fs from "node:fs"
import {createHash} from "node:crypto"
import assert from "node:assert/strict"
const sha=s=>createHash("sha256").update(s).digest("hex")
const [a,b]=process.argv.slice(2).map(f=>fs.readFileSync(f,"utf8"))
assert.equal(sha(a),"c0f1a7c54941e50e114d43eb2f0f7a4a810fd8a4ac8e5cd7aac59f895236d1c7")
assert.equal(sha(b),"dd062a9572447a06eaa68efca2f6ec35a5bf4df02d2c34bd7776ab47a9fd4951")
function section(s,left,right){
 const i=s.lastIndexOf(left),j=s.indexOf(right,i+left.length)
 assert(i>0&&j>i)
 return s.slice(i,j)
}
function read(s){
 const code=section(s,"const n1=V.next,Sl=h1??A.layer(R)", "bm(R.x,R.z,Nl,al,X,V,Sl,A,_.plan)")
 const has=section(s,"hasLocalMarker(l,t){return this.signs","persist(){try{")
 const predicate=Function("return ({"+has+"}).hasLocalMarker")()
 return {has,code,run(input,nodes={}){
  const {hint="西 辉晶洞 · 东 矿梯 · 北 环线",layer="L-1",signs=true,dist=6,wet=false,tracking="",target=false,quest="",next=null,coach=false,busy=false,active=false,shaft=false}=input
  const calls={mine:0,update:0},toggle={}
  const env={
   V:{next},h1:null,A:{layer:()=>layer},R:{x:0,y:0,z:0,distanceToSquared:()=>dist**2},
   Ll:layer.startsWith("L-"),_:{target,hasLocalMarker:predicate,signs,boards:[{data:{at:{layer:"L-1"}},mesh:{position:{}}}],update(){calls.update++}},
   zl:x=>nodes[x]??={classList:{toggle:(k,v)=>toggle[k]=v}},wp(){calls.mine++;return hint},P:{swim:!!wet},N1:()=>({surfaceY:8,depth:10,body:{layer:wet==="sea"?"L0":layer,id:wet}}),
   Js:()=>null,li:()=>shaft,r:false,Bl:10,ll:[],Al:active,rm:()=>tracking,J:{active:()=>!!quest,hint:()=>quest},Nl:[],v:{grounded:true},j:{busy:()=>busy},dc:()=>coach,Fs:()=>coach
  }
  Function(...Object.keys(env),code)(...Object.values(env))
  assert.equal(calls.update,1);assert(calls.mine<=1)
  return {hud:nodes.route.textContent,layer:nodes.en.textContent,track:toggle['chart-tracking'],mineCalls:calls.mine}
 }}
}
const [old,patched]=[a,b].map(read)
const tail=s=>s.slice(s.indexOf(':n1?"✧ "+n1.name'))
assert.equal(tail(old.code),tail(patched.code));assert.equal(old.has,patched.has)
assert.equal(section(a,'function wp(n){','function qo('),section(b,'function wp(n){','function qo('))
const cases={near:{},front:{hint:"西 辉晶洞 · 南 蕨林出口 · 东 矿梯"},inside:{dist:9.999},at10:{dist:10},off:{signs:false},empty:{hint:""},otherLayer:{layer:"L-2"},surface:{layer:"L0",next:{x:8,y:6,z:0,name:"目标"}},finished:{layer:"L0"},coach:{layer:"L0",coach:true},return:{layer:"L+1",coach:true},occupied:{layer:"L+1",coach:true,busy:true},quest:{quest:"任务优先"},track:{tracking:"地图目标",quest:"任务"},wet:{wet:"echo-3",tracking:"标记"},surfaceSwim:{layer:"L0",wet:"sea"},vault:{layer:"L0",wet:"sea",shaft:true},guide:{layer:"L0",target:true,coach:true},lens:{layer:"L+1",active:true,coach:true}}
const rows=Object.entries(cases).map(([name,input])=>{
 const x=old.run(input),y=patched.run(input)
 if(["near","front","inside"].includes(name)){assert.equal(x.hud,"");assert(y.hud.length>2&&y.hud.startsWith("✧ "))}
 else assert.equal(x.hud,y.hud)
 assert.equal(x.track,y.track);assert.equal(x.layer,y.layer)
 return {name,before:x.hud,after:y.hud}
})
const sequence=['front','off','front','track','quest','wet','front','empty','coach','return','surface','finished']
function shared(f,key){
 const nodes={}
 return sequence.map(name=>{const r=f.run(cases[name],nodes)
  assert.equal(r.hud,rows.find(v=>v.name===name)[key]);return r.hud})
}
const reused={sequence,before:shared(old,"before"),after:shared(patched,"after")}
assert.equal(reused.after[7],"")
assert.equal(reused.after[9],"返回松岭南站 · 地图 → 步行导航")
assert.equal(reused.after[10],"✧ 目标 ↑ 10 m")
console.log(JSON.stringify({reused,scope:"isolated pinned production HUD expressions with synthetic arguments, no live events",original:sha(a),candidate:sha(b),commonSuffix:sha(tail(old.code)),unchangedMarker:sha(old.has),rows},null,1))
