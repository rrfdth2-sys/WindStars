// Offline projection model only, no game camera or state is written.
const {T,height,terrainSurface}=require(process.argv[2])
const fs=require("node:fs"),read=p=>JSON.parse(fs.readFileSync(p))
const {tips}=read(process.argv[3]),run=read(process.argv[4])
const {p}=run.states.find(s=>s.label==="hint-蓝蝶起飞")
const floor=(x,z)=>terrainSurface(height,x,z)
const target=new T.Vector3(...p);target.y+=1.46
const r=x=>Math.round(x*1000)/1000,xyz=v=>v.toArray().map(r)
const rows=[]
for(const dy of [0,62,96,122,144,163,178]){
 const pitch=.115+dy*.004,c=new T.PerspectiveCamera(53,992/600,.1,250)
 c.position.copy(target).add(new T.Vector3(0,6.25*Math.sin(pitch),6.25*Math.cos(pitch)))
 c.lookAt(target);c.updateMatrixWorld()
 const px=q=>{const v=q.clone().project(c);return [Math.round((v.x+1)*496),Math.round((1-v.y)*300)]}
 const heads=tips.map(t=>{
  const v=new T.Vector3(...t)
  const clear=[]
  for(let j=0;j<=80;j++){
   const s=c.position.clone().lerp(v,j/100)
   clear.push(s.y-floor(s.x,s.z))
  }
  return {pixel:px(v),perch:px(v.clone().add(new T.Vector3(0,.54,0))),minMarginFirst80:r(Math.min(...clear))}
 })
 rows.push({dy,pitch:r(pitch),camera:xyz(c.position),heightOverGround:r(c.position.y-floor(c.position.x,c.position.z)),heads})
}
console.log(JSON.stringify({scope:"Nominal stationary 6.25 m boom on sampled foot. Terrain only, excludes plants and any camera shortening. Projection planning only.",foot:p,rows},null,1))
