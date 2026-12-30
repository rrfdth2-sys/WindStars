// Read-only test. Never called by game code. No heights, vertices, masks or scene objects as inputs.
function column(f,x,z){
 // For all y>=-1 and x/z within 7m of the 10m cell center, each normalized
 // plane imposes a necessary interval on t=y+1. All planes must allow the same t.
 let lower=0,upper=Infinity
 if(!f||!Number.isSafeInteger(x)||!Number.isSafeInteger(z)||Math.abs(x)>100||Math.abs(z)>100)return true
 const cx=x*10+5,cz=z*10+5
 for(const p of f.planes){
   const n=p.normal
   const m=n.x*cx+n.z*cz+p.constant-n.y+7*(Math.abs(n.x)+Math.abs(n.z))+.25
   if(!Number.isFinite(m)||Math.abs(n.lengthSq()-1)>1e-6)return true
   if(n.y<0)upper=Math.min(upper,m/(-n.y))
   else if(n.y>0)lower=Math.max(lower,-m/n.y)
   else if(m<0)return false
   if(lower>upper)return false
 }
 return true
}
function frustum(c){
 c.updateMatrixWorld(true)
 return new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse))
}
function viewPair(sky,scene,c,q){
 const main=frustum(c)
 const {x,y,z}=c.position
 const on=q>0 && y>0 && Math.hypot(x,z)<163
 let mirror=null,target=null
 const r={shadowMap:{autoUpdate:true},setRenderTarget(t){target=t},render(s,m){
    assert.equal(s,scene);assert(target&&!this.shadowMap.autoUpdate&&!mirror&&m.layers.mask===1)
    assert.equal(m.position.y,-y);assert.equal(m.position.x,x);assert.equal(m.position.z,z)
    assert.equal(target.width,[256,512,768,1024][q]);assert.equal(target.height,[160,320,480,640][q])
    mirror=m.clone()
 }}
 sky.reflect(r,c,on)
 assert(r.shadowMap.autoUpdate&&!target&&!!mirror===on)
 return {main,mirror:mirror?frustum(mirror):null,cam:mirror}
}
function spectrum(view,c,radius){
 // Before reading geometry: classify each view independently. The union is needed.
 const a=Math.floor(c.position.x/10),b=Math.floor(c.position.z/10),rows=[]
 for(let i=-radius;i<=radius;i++)for(let j=-radius;j<=radius;j++){
   const x=a+i,z=b+j
   rows.push({k:x+','+z,x,z,cm:column(view.main,x,z),cr:!!view.mirror&&column(view.mirror,x,z)})
 }
 return rows
}
