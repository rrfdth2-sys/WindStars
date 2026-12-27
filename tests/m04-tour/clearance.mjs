// A/B for the same native terrain and Rapier standing check. No world edits.
// Each count is a rejected capsule sample. Segment endpoints are repeated.
import assert from "node:assert/strict"
import {writeFileSync} from "node:fs"
import {withHost} from "../../tools/m04-a/native-host.mjs"
import {field,xyz} from "../../tools/m04-a/survey.mjs"

const [root,atlas,out]=process.argv.slice(2)
assert(out,"RECOVERY RAIL_ATLAS NEW_JSON")
await withHost(root,atlas,async h=>{
  const {phys,game,mod,T}=h
  const {mines,mineStops}=await mod("preview/m04-tour/paths")
  const {cellAt}=await mod("cartography/cells")
  const {point}=field(h)
  const old=[[0,115],[-14,110],[-23,101],[-29,81],[-81,29],[-111,-1],[-113,-27],[-113,-50],[-113,-71]]
  const next=mines.slice(0,mineStops.gate+1)
  assert.deepEqual(next.at(0),old.at(0))
  assert.deepEqual(next.at(-1),old.at(-1))
  function check(legs){
    const rows=[]
    for(let i=1;i<legs.length;i++){
      const [x,z]=legs[i-1],[u,v]=legs[i],length=Math.hypot(x-u,z-v),n=Math.ceil(length*5)
      assert(length>0)
      const hit=[],side=[]
      for(let j=0;j<=n;j++){
        const X=x+(u-x)*j/n,Z=z+(v-z)*j/n
        for(const q of [0,-.6,.6]){
          const a=X+q*(v-z)/length,b=Z-q*(u-x)/length
          const cell=cellAt(a,b),p=point(a,b)
          if(cell?.id==="fern-descent")p.y=cell.floor(a,b)
          if(!phys.canStand(p))(q===0?hit:side).push(xyz(p))
        }
      }
      rows.push({i,from:legs[i-1],to:legs[i],samples:n+1,bad:hit.length,first:hit[0],last:hit.at(-1),side:side.length,firstSide:side[0]})
    }
    const total=key=>rows.reduce((s,row)=>s+row[key],0)
    return {samples:total("samples"),bad:total("bad"),sideSamples:2*total("samples"),side:total("side"),rows}
  }
  const report={stepMaxM:.2,sideM:.6,old:check(old),next:check(next)}
  // Reproduce the former first direction from a real new character.
  phys.stream(game.p)
  phys.world.updateSceneQueries()
  const dir=new T.Vector3(),p=game.p,flags=[]
  for(let tick=0;tick<265;tick++){
    assert(!h.handle.tick(1/60))
    if(tick>=20)dir.set(-14-p.x,0,110-p.z).normalize()
    game.tick(dir,false,false,Math.atan2(dir.x,-dir.z))
    h.world.tick(p)
    h.school.tick(1/60,p,0)
    if(game.climb||phys.wall||game.health!==100)flags.push({tick:tick+1,p:xyz(p),climb:game.climb,wall:phys.wall,hp:game.health})
    if(Math.hypot(-14-p.x,110-p.z)<.2)break
  }
  report.oldStem={events:flags.length,first:flags[0],last:flags.at(-1),climb:flags.filter(f=>f.climb).length,wall:flags.filter(f=>f.wall).length}
  console.log(JSON.stringify(report))
  writeFileSync(out,JSON.stringify(report,null,2)+"\n",{flag:"wx",mode:0o600})
  assert(report.oldStem.climb&&report.oldStem.wall&&report.old.bad>0)
  assert.equal(report.next.bad,0)
},"tour")
