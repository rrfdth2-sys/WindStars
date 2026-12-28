tick(24)
assert(stand75()&&world.layer(game.p)==='L-1'&&game.p.distanceTo(new V(...destination))<.12)
originP=point75()
const see=(from,target)=>{
 const eye=new V(...from),d=new V(...target).sub(eye),l=d.length()
 const hit=w.castRayAndGetNormal(new runtime72.Ray(eye,d.normalize()),l,true,undefined,undefined,phys.capsule,undefined,c=>c.isEnabled()&&!c.isSensor())
 return hit?[hit.timeOfImpact,eye.addScaledVector(d,hit.timeOfImpact).toArray(),v3(hit.normal),hit.collider.shapeType()]:null
}
const aim=(...xyz)=>see(game.p.clone().add(new V(0,1.52,0)).toArray(),xyz)
const proof=()=>({p:point75(),pot:aim(-108.123,-6.98,-84.133),pillar:aim(-107,-8,-85),ring:aim(-113,-4.1,-91)})
const floor=(x,z)=>see([x,-5,z],[x,-10.1,z])
report.site=[proof()]
const stock=[]
scene.updateMatrixWorld(true)
scene.traverse(o=>{
 if((o.isMesh||o.isGroup)&&o.name&&/old-pot|bottle_B_brown|prism-old/.test(o.name)){
 const bounds=new T.Box3().setFromObject(o)
 if(bounds.max.y<0)stock.push({name:o.name.slice(0,68),min:bounds.min.toArray(),max:bounds.max.toArray()})
 }
})
report.stock=stock
const grid=[]
for(let x=-110.1;x<=-106.1;x+=.2)for(let z=-86.2;z<=-82.6;z+=.2){
 const h=floor(x,z)
 if(h)grid.push([x,z,h[1][1],h[2][1]])
}
flush('shelf.local.json',{stock,grid,start:proof()})
