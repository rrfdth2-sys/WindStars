// Component regression only. Use measured native feet and a calculated test camera, never set a live actor.
import {withHost} from "../../tools/m04-a/native-host.mjs"
import {json} from "../../tools/m04-a/pins.mjs"
import {choose} from "./journal.mjs"
import {join} from "node:path"
import assert from "node:assert/strict"
const [root,atlas,feet]=process.argv.slice(2)
assert(root&&atlas&&feet,"RECOVERY RAIL_DATA NATIVE_HANDOFF_DIR")
await withHost(root,atlas,async ({mod,T})=>{
  const {makeTour}=await mod("preview/m04-tour/guide")
  const {watch}=await mod("preview/m04-tour/paths")
  const checks=[]
  for(const [road,i,id,key] of [["meadow",6,"rock","01"],["meadow",14,"petal","01"],["return",14,"copper","↩"],["return",19,"mica","↩"]]){
    const v=watch[road][i],source=json(join(feet,road,id+"-view.pose.json"))
    assert(source.stand&&source.ground&&source.hp===100&&source.layer===v.layer)
    const p=new T.Vector3(...source.p),eye=p.clone();eye.y+=1.46
    const yaw=source.yaw
    for(const [pitch,range] of [[.115,6.25],[-1.30,2.82],[1.37,2.82]]){
      const cam=new T.PerspectiveCamera(53,16/9,.07,950)
      cam.rotation.set(-pitch,-yaw,0,"YXZ")
      cam.position.copy(eye).addScaledVector(cam.getWorldDirection(new T.Vector3()),-range)
      cam.lookAt(eye);cam.updateMatrixWorld(true)
      const point=new T.Vector3(v.look[0],v.y+1.46,v.look[1]).project(cam)
      const inFrame=Math.max(...point.toArray().map(Math.abs))<=1
      assert.equal(inFrame,pitch===.115)
      const g=makeTour(()=>source.layer,{},{ridge:()=>"idle",star:()=>false},()=>{})
      const start=choose(g,p,key)
      assert.equal(start.index,i);assert.equal(start.visited.length,0)
      const counts=[]
      for(let f=0;f<8;f++){
        for(let tick=0;tick<6;tick++)g.step(p,true,yaw,false)
        g.observe?.(cam,.1,true)
        counts.push(g.snapshot().visited.length)
      }
      const prior=typeof g.observe!=="function"
      assert.deepEqual(counts,prior?[0,0,0,1,1,1,1,1]:inFrame?[0,0,0,0,0,0,1,1]:[0,0,0,0,0,0,0,0])
      checks.push({id,p:source.p,pitch,yaw,range,ndc:point.toArray(),inFrame,counts,tip:g.hint(p,yaw)})
    }
  }
  console.log(JSON.stringify({scope:"synthetic camera at measured feet, 6 fixed steps per frame, NOT WebGL",checks}))
},"field")
