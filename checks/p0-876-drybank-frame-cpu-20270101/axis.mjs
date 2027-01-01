// Detached CPU QA, pinned Three r180. Never installed unless the harness explicitly requests B.
// The ordinary update still runs for every pass, including invisible objects.
// Fold an identity parent times a translation into two fresh 4x4 writes.
function canonical(m){
 const t=m.elements
 for(let i=0;i<16;i++)if(!Object.is(t[i],i%5===0?1:0))return false
 return true
}
function setTranslation(t,x,y,z){
 t[0]=1;t[1]=0;t[2]=0;t[3]=0
 t[4]=0;t[5]=1;t[6]=0;t[7]=0
 t[8]=0;t[9]=0;t[10]=1;t[11]=0
 t[12]=x;t[13]=y;t[14]=z;t[15]=1
}
export function prepare(scene){
 const core=Object.getPrototypeOf(Object.getPrototypeOf(scene))
 const {updateMatrix:local,updateMatrixWorld:stock,updateWorldMatrix:own}=core
 const {compose,multiplyMatrices:mul}=Object.getPrototypeOf(scene.matrix)
 const targets=[]
 const counts={groups:0,calls:0,fast:0,slow:0,parentSlow:0}
 if(!scene.isScene||core.updateMatrixWorld!==scene.updateMatrixWorld||typeof stock!=='function')
  throw new Error('unexpected scene')
 function exact(c,p){
  if(c.parent!==p||c.type!=='Mesh'||c.children.length!==0||c.updateMatrixWorld!==stock||
    c.updateMatrix!==local||c.matrixAutoUpdate!==true||c.matrixWorldAutoUpdate!==true||
    c.matrix.compose!==compose||c.matrixWorld.multiplyMatrices!==mul||
    c.matrixWorld===p.matrixWorld||c.matrix===p.matrixWorld||c.matrixWorld===c.matrix)return false
  const a=c.matrix.elements,b=c.matrixWorld.elements,d=p.matrixWorld.elements
  if(a===b||a===d||b===d||a.length!==16||b.length!==16)return false
  const q=c.quaternion,s=c.scale,v=c.position
  return Object.is(q._x,0)&&Object.is(q._y,0)&&Object.is(q._z,0)&&q._w===1&&
   s.x===1&&s.y===1&&s.z===1&&Number.isFinite(v.x)&&Number.isFinite(v.y)&&Number.isFinite(v.z)
 }
 function eligible(p){
  return p.matrixAutoUpdate===true&&p.matrixWorldAutoUpdate===true&&
   p.updateWorldMatrix===own&&p.updateMatrix===local&&p.matrix.compose===compose&&p.matrixWorld.multiplyMatrices===mul
 }
 function fused(force){
  counts.calls++
  if(!eligible(this)){counts.parentSlow++;return stock.call(this,force)}
  own.call(this,false,false)
  this.matrixWorldNeedsUpdate=false
  const a=this.children,n=a.length
  let ok=canonical(this.matrixWorld),hits=0
  for(let i=0;i<n;i++){
   const c=a[i]
   if(ok&&exact(c,this)){
    const v=c.position
    // Local compose preserves -0 in translation. The final +0 of I * T removes it.
    setTranslation(c.matrix.elements,v.x,v.y,v.z)
    setTranslation(c.matrixWorld.elements,v.x+0,v.y+0,v.z+0)
    c.matrixWorldNeedsUpdate=false
    hits++
   }else{
    c.updateMatrixWorld(true)
    // A sibling may have custom logic that also mutates its parent.
    ok=canonical(this.matrixWorld)
   }
  }
  counts.fast+=hits
  counts.slow+=n-hits
 }
 scene.traverse(p=>{
  if(!p.isGroup||p.children.length<32||p.updateMatrixWorld!==stock||Object.hasOwn(p,'updateMatrixWorld')||
    !eligible(p)||!canonical(p.matrixWorld))return
  let n=0
  for(const c of p.children)if(exact(c,p))n++
  if(n>=32&&n*4>=p.children.length*3)targets.push(p)
 })
 counts.groups=targets.length
 function snap(each=()=>{}){
  let n=0,all=0,origin=0
  for(const p of targets){
   const ok=eligible(p)&&canonical(p.matrixWorld)
   for(const c of p.children){
    all++
    if(ok&&exact(c,p)){
     n++;each(c)
     const v=c.position
     if(v.x===0&&v.y===0&&v.z===0)origin++
    }
   }
  }
  return {groups:targets.length,total:all,matches:n,origin}
 }
 function off(){
  for(const p of targets)if(p.updateMatrixWorld===fused)delete p.updateMatrixWorld
 }
 function install(enabled=false){
  if(enabled!==true)return false
  if(!targets.every(p=>p.updateMatrixWorld===stock&&!Object.hasOwn(p,'updateMatrixWorld')&&Object.isExtensible(p)))throw Error('changed owner')
  try{for(const p of targets)Object.defineProperty(p,'updateMatrixWorld',{value:fused,writable:true,configurable:true})}
  catch(e){off();throw e}
  return true
 }
 return {snap,install,off,counts}
}
