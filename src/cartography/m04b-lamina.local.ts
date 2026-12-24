import * as T from "three"
import {mineLanternBatch} from "./miner-lanterns"
import {cellAt} from "./cells"
import {studies} from "./active"
import type {WallSite} from "../../studio/forge/m04b-relief"

type P=T.Vector3
type Tri=[P,P,P]
type Role="quartz"|"slate"|"rust"|"vein"|"brass"|"lens"|"bracket"|"spall"
type Part={name:string;role:Role;first:number;count:number}
type Piece={at:P;size:P;angle:number;tilt:number;shade:T.Color;tip:number}
const v=(x:number,y:number,z:number)=>new T.Vector3(x,y,z)
const rgb=(color:number)=>new T.Color(color)
const {min,max,sin,cos,PI,abs}=Math
const mix=T.MathUtils.lerp
const mm=(x:number)=>Math.round(x*1000)/1000
const up=v(0,1,0),inward=v(0,0,1)
const range=(x:number,a:number,b:number)=>max(a,min(b,x))
const fail=(ok:unknown,msg:string)=>{if(!ok)throw Error("M04-B: "+msg)}
function localFrame(s:WallSite){
 const [x,y,z]=s.pivot,[dx,dz]=s.along
 const along=v(dx,0,dz),normal=v(-dz,0,dx),base=v(x,y,z)
 const local=(p:P)=>v((p.x-x)*dx+(p.z-z)*dz,p.y-y,(p.z-z)*dx-(p.x-x)*dz)
 const global=(p:P)=>base.clone().addScaledVector(along,p.x).addScaledVector(normal,p.z).addScaledVector(up,p.y)
 return {base,global,local,yaw:-Math.atan2(dz,dx)}
}

/** Extract only the old wall/roof facets touching this dry bay, in metres.
 * Survey tags come from mountRock, never from a fabricated bounding box.
 * Ray parameters use the unmodified Float32 render vertices. */
export function surveyWall(shell:T.Mesh,s:WallSite){
 const {local,global}=localFrame(s)
 const g=shell.geometry, index=g.index!, p=g.attributes.position,k=g.attributes.stratum
 fail(shell.name==="network/geology"&&!!index&&k?.itemSize===2&&shell.matrixWorld.equals(new T.Matrix4()),"missing original world-space shell")
 const wall:Tri[]=[],roof:Tri[]=[],source:Tri[]=[]
 const xy=v(0,0,0)
 const [x,,z]=s.pivot,r=s.halfSpan+3
 for(let j=0;j<index.count;j+=3){
  const i=index.getX(j)
  if(abs(p.getX(i)-x)>r||abs(p.getZ(i)-z)>r)continue
  const tag=k.getX(i)
  if(tag===0)continue
  const t=[i,index.getX(j+1),index.getX(j+2)].map(a=>local(xy.fromBufferAttribute(p,a))) as Tri
  if(t.every(a=>a.z>2.6)||t.every(a=>a.z<-.4)||t.every(a=>abs(a.x)>s.halfSpan+1))continue
  source.push(t)
  if(tag===2)roof.push(t)
  // Wall profiles have vertices on the original metre seams. Reject shelves,
  // decorations, free-standing spindles and the oblique caps of talus.
  if(tag===1&&t.every(a=>a.z>=-.121&&a.z<=.925)&&abs(T.Triangle.getNormal(...t,xy).z)>.13)wall.push(t)
 }
 const ray=new T.Ray(),pt=new T.Vector3()
 const probe=(o:P,d:P,triangles:Tri[],far=16)=>{
   ray.set(o,d);let result:P|undefined
   for(const t of triangles)if(ray.intersectTriangle(...t,false,pt)){
     const dist=pt.distanceTo(o)
     if(dist<far){result=pt.clone();far=dist}
   }
   return result
 }
 const crown=(u:number)=>{
   const a=probe(v(u,.2,.86),up,roof)
   if(!a||a.y<3.02)throw Error("M04-B roof sample unavailable at "+u)
   return a.y
 }
 const bearingTop=(u:number)=>{
   let y=0
   for(const triangle of wall)for(let i=0;i<3;i++){
     const a=triangle[i],b=triangle[(i+1)%3]
     if(u<min(a.x,b.x)||u>max(a.x,b.x)||abs(b.x-a.x)<1e-6)continue
     y=max(y,mix(a.y,b.y,(u-a.x)/(b.x-a.x)))
   }
   fail(y>2.7,"wall terminates below shoulder")
   return y
 }
 const depth=(u:number,h:number)=>{
   // Start behind the rock and stop at its innermost continuous skin.
   const a=probe(v(u,h,-.24),inward,wall,1.5)
   if(!a)throw Error("M04-B wall sample unavailable at "+[u,h])
   return a.z
 }
 const samples=Array.from({length:33},(_,i)=>{
   const u=(i/16-1)*s.halfSpan,q=global(v(u,0,.06)),cell=cellAt(q.x,q.z)
   fail(cell?.id===s.target&&cell.layer===s.layer&&!cell.open&&!cell.shaft&&!cell.exit&&abs(cell.floor(q.x,q.z)-q.y)<.001,"old bearing changed")
   return [u,crown(u),depth(u,1.23),depth(u,2.43)].map(mm)
 })
 return {wall,roof,source,probe,crown,bearingTop,depth,samples}
}
type Survey=ReturnType<typeof surveyWall>

// One shared opaque material for all dry-wall tiles, incl. the near instances.
// Three-step light ramp, coloured facet shadows and compositor-free warm bounce.
function sharedFinish(){
 const ramp=new T.DataTexture(new Uint8Array([84,161,239]),3,1,T.RedFormat)
 ramp.minFilter=ramp.magFilter=T.NearestFilter;ramp.needsUpdate=true
 const mat=new T.MeshToonMaterial({vertexColors:true,gradientMap:ramp,side:T.DoubleSide})
 mat.name="M04B_MicaCopperCeladon"
 mat.userData.label="M04-B • mica / copper / celadon"
 mat.customProgramCacheKey=()=>"m04b-facet-1"
 mat.onBeforeCompile=shader=>{
   shader.vertexShader="attribute float mineralLift; varying float lightLift;\n"+shader.vertexShader.replace(
    "#include <begin_vertex>","#include <begin_vertex>\n lightLift=mineralLift;")
   shader.fragmentShader="varying float lightLift;\n"+shader.fragmentShader.replace(
    "#include <emissivemap_fragment>","#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * lightLift;")
 }
 return mat
}
class Facets{
 positions:number[]=[]; colors:number[]=[]; lift:number[]=[]; parts:Part[]=[]
 begin(name:string,role:Role){
   this.parts.push({name,role,first:this.positions.length/9,count:0})
 }
 tri(a:P,b:P,c:P,color:T.Color,light=.32,orient?:P){
   const face=T.Triangle.getNormal(a,b,c,new T.Vector3())
   if(face.lengthSq()<.9||new T.Triangle(a,b,c).getArea()<1e-7)return
   if(orient&&face.dot(orient)<0){const swap=b;b=c;c=swap;face.negate()}
   const exposure=range(.78+.235*face.y+.14*face.z-.13*face.x,.48,1.12)
   for(const p of [a,b,c]){
     this.positions.push(p.x,p.y,p.z)
     const e=exposure*range(.91+.108*p.z+.034*(p.y-3),.79,1.08)
     this.colors.push(color.r*e,color.g*e,color.b*e);this.lift.push(light)
   }
   this.parts[this.parts.length-1].count++
 }
 quad(a:P,b:P,c:P,d:P,color:T.Color,light=.32,orient?:P){
   this.tri(a,b,c,color,light,orient);this.tri(a,c,d,color,light,orient)
 }
 mesh(lamps:P[]=[]){
   const g=new T.BufferGeometry()
   g.setAttribute("position",new T.Float32BufferAttribute(this.positions,3))
   g.computeVertexNormals()
   const p=g.attributes.position,n=g.attributes.normal,c=new T.Color(),u=new T.Vector3(),normal=new T.Vector3(),d=new T.Vector3()
   const packed=new Uint8Array(this.colors.length)
   for(let i=0;i<p.count;i++){
     c.fromArray(this.colors,i*3);u.fromBufferAttribute(p,i);normal.fromBufferAttribute(n,i)
     if(this.lift[i]<1)for(const lamp of lamps){
       d.subVectors(lamp,u)
       const tone=(1-T.MathUtils.smoothstep(d.length(),.12,1.65))**2*(.12+.78*max(0,d.normalize().dot(normal)))
       c.r+=tone*.37;c.g+=tone*.148;c.b+=tone*.034
     }
     packed[i*3]=Math.round(range(c.r,0,1)*255)
     packed[i*3+1]=Math.round(range(c.g,0,1)*255)
     packed[i*3+2]=Math.round(range(c.b,0,1)*255)
   }
   g.setAttribute("color",new T.Uint8BufferAttribute(packed,3,true))
   g.setAttribute("mineralLift",new T.Float32BufferAttribute(this.lift,1))
   g.computeBoundingBox();g.computeBoundingSphere()
   g.userData.parts=this.parts
   return g
 }
}
function prisms(quartz:boolean){
 const b=new Facets()
 const pts=quartz?[[1,0],[.43,.79],[-.54,.94],[-.94,.14],[-.46,-.74],[.51,-.84]]:
  [[1,.17],[.54,.9],[-.76,.71],[-1,-.35],[-.15,-.82],[.66,-.58]]
 const color=quartz?[0x73aaa2,0xe4f1d1,0xadddc2,0x5a9598,0x578284,0x84b9a1]:
   [0xb9b7ac,0xdcd9cc,0xa3a8a4,0x827f75,0xbfc1b2,0x949691]
 const ring=(h:number,r:number,k:number)=>pts.map(([x,z],i)=>v(x*r+k,h+(i%3-1)*.035*h,z*r-.042*h))
 const layers=quartz?[ring(0,.81,0),ring(.15,1,0),ring(.72,.84,.07),ring(.755,.83,.085)]:
   [ring(0,.88,0),ring(.38,1,.02),ring(.84,.7,-.12)]
 const tip=quartz?v(.38,1,.24):v(-.29,1,.05)
 b.begin(quartz?"cut-prism":"broken-spall",quartz?"quartz":"spall")
 for(let i=0;i<pts.length;i++){
   const j=(i+1)%pts.length,normal=v(pts[i][0]+pts[j][0],0,pts[i][1]+pts[j][1])
   const m=rgb(color[i])
   for(let k=1;k<layers.length;k++){
     const low=layers[k-1],high=layers[k]
     b.quad(low[i],low[j],high[j],high[i],m.clone().multiplyScalar(k===1?.46:k===3?1.22:.92),quartz?.46:.27,normal)
   }
   const cap=layers.at(-1)!
   b.tri(cap[i],cap[j],tip,m.clone().lerp(rgb(0xfff1c3),quartz?.37:.13),quartz?.66:.35,normal)
   if(i>0&&i<pts.length-1)b.tri(layers[0][0],layers[0][i],layers[0][j],m.clone().multiplyScalar(.47),.19,v(0,-1,0))
 }
 return b.mesh()
}
function instanced(name:string,source:T.BufferGeometry,mat:T.Material,rows:Piece[]){
 const m=new T.InstancedMesh(source,mat,rows.length)
 m.name=name
 rows.forEach(({at,size,angle,tilt,shade,tip},i)=>{
   const q=new T.Quaternion().setFromEuler(new T.Euler(tip,angle,tilt,"ZXY"))
   m.setMatrixAt(i,new T.Matrix4().compose(at,q,size));m.setColorAt(i,shade)
 })
 m.instanceMatrix.needsUpdate=true
 if(m.instanceColor)m.instanceColor.needsUpdate=true
 m.computeBoundingBox();m.computeBoundingSphere()
 return m
}


// Clockwise in cross section looking along the wall. The heel always penetrates
// the measured wall. The lighter, thin upper lip breaks at the fracture tips.
function buildTile(s:WallSite,survey:Survey,mat:T.Material,crystal:T.BufferGeometry,talus:T.BufferGeometry){
 const {base,yaw}=localFrame(s),full=s.profile==="karst"
 const stone=full?[0x687d87,0x778688,0x718594,0x5b7382,0x8c9088]:[0x786660,0x7e7470,0x847261,0x666166,0x8f7770]
 const near=new Facets(),far=new Facets(),lights:P[]=[],gems:Piece[]=[],chips:Piece[]=[]
 const seam=rgb(full?0xb6af87:0xd1a367),cool=rgb(full?0xb4cac2:0xc2b89c)
 let state=s.seed|0
 const rand=()=>((state=Math.imul(state,1664525)+1013904223|0)>>>0)/4294967296
 const jitter=(k:number)=>(rand()-.5)*2*k
 const span=s.halfSpan,low=s.walkingBand+.058
 const contacts:{role:string;local:number[];keyDepth:number}[]=[]
 function ledge(name:string,a:number,b:number,left:number,right:number,h:number,reach:number,palette:number,shape=0,close=false){
   const stoneColor=rgb(stone[palette]),top:Tri[]=[],farTop:Tri[]=[],wide=b-a
   const N=wide>3.1?5:wide>1.45?4:3
   const rows:P[][]=[]
   for(let j=0;j<=N;j++){
     const f=j===0?0:j===N?1:(j+jitter(.16))/N
     const u=mix(a,b,f),taper=j===0||j===N?.66+jitter(.1):1
     const lift=shape*sin(f*PI)+jitter(h*.08)
     const y=max(low+h*.61,min(mix(left,right,f)+lift,min(survey.crown(u),survey.bearingTop(u))-.08-h*.52))
     const t=max(.045,h*taper*(.9+jitter(.1)))
     const contact=survey.depth(u,y)
     // Reserve the full rim and cheeks of the raised loading gallery,
     // including its non-service track. Fit the heel to the actual wall.
     const proposal=contact+reach*(.9+jitter(.1))*taper*(.88+.13*s.relief)
     const rim=full&&u<2.65?1.265+.020*sin(u*3.4+y*2.67):full?1.63:1.21
     const front=min(rim,proposal)
     const heel=min(-.155,contact-.21)
     const slant=range((right-left)*-.09+jitter(.13),-.23,.23)*min(1,wide*.39)
     const bevel=min(.105,.21*t,.23*(front-contact))
     const x=(v:number)=>range(u+slant*v,-span,span)
     const shelf=[
      v(x(-1),y-t*.49,heel),
      v(x(-.8),y-t*.54,front-bevel*1.8),
      v(x(-.46),y-t*.17,front+jitter(.022)),
      v(x(.26),y+t*.27,front+jitter(.021)),
      v(x(.8),y+t*.48,front-bevel),
      v(x(1),y+t*.53,heel)]
     rows.push(shelf)
     if(j>0&&j<N)contacts.push({role:name,local:[u,y,contact],keyDepth:contact-heel})
   }
   function bake(dst:Facets,coarse:boolean){
     dst.begin(name,palette===4?"rust":"slate")
     const seq=coarse?(name.startsWith("mica-toe-")?[0,1,3,4,5]:[0,1,3,5]):[0,1,2,3,4,5]
     const path=coarse?[rows[0],rows[Math.round(N*.5)],rows[N]]:rows
     for(let j=1;j<path.length;j++){
       const prev=path[j-1],next=path[j]
       for(let i=0;i<seq.length;i++){
         const id=seq[i],other=seq[(i+1)%seq.length]
         const q=stoneColor.clone().multiplyScalar([.43,.69,.96,1.11,1.02,.41][id])
         if(id===3)q.lerp(seam,coarse?.05:.34)
         if(id===4)q.lerp(cool,.19)
         q.multiplyScalar(1+.046*sin(j*8.23+palette*3.51))
         const facing=[v(0,-1,0),v(0,-.6,.8),inward,v(0,.51,.8),up,v(0,0,-1)][id]
         dst.quad(prev[id],next[id],next[other],prev[other],q,id===3?.48:.31,facing)
         if(coarse&&id===3)farTop.push([prev[id],next[id],next[other]],[prev[id],next[other],prev[other]])
         if(!coarse&&id===4)top.push([prev[id],next[id],next[other]],[prev[id],next[other],prev[other]])
       }
     }
     for(const [index,dir] of [[0,-1],[path.length-1,1]]){
      const end=path[index]
      for(let i=1;i<seq.length-1;i++)
       dst.tri(end[0],end[seq[i]],end[seq[i+1]],stoneColor.clone().multiplyScalar(.74),.31,v(dir,0,0))
     }
   }
   bake(near,false)
   if(!close)bake(far,true)
   return {top,farTop,rows}
 }
 // A cluster's feet, including little fragments, are independently projected
 // on the actual broken lip, not estimated from the nominal centre elevation.
 function grow(l:ReturnType<typeof ledge>,size:number,amount:number,hand:number){
   const N=l.rows.length-1
   for(let j=0;j<amount+6;j++){
     const isGem=j<amount,outer=j===0?0:(j%2?1:-1)*(.12+.23*((j-1)%amount)/amount)
     const at=range((.5+(isGem?outer:jitter(.39)))*N,.36,N-.36)
     const id=Math.floor(at),f=at-id
     const rim=l.rows[id][4].clone().lerp(l.rows[id+1][4],f)
     const sizeM=size*(isGem?(j===0?1:j===1?.79:.31+.27*rand()):(.07+.14*rand()))
     const depth=rim.z-(full&&rim.x<0?.062:0)-min(isGem?.20:.11,(isGem?.16:.24)*sizeM+.03)-rand()*(isGem?.07:.22)
     const root=survey.probe(v(rim.x,7.9,depth),v(0,-1,0),l.top)
     if(!root)throw Error("M04-B spall missed its stone seat")
     const radius=sizeM*(isGem?(j===0?.163:.19):.83)
     root.y-=min(.07,sizeM*.17)
     const height=min(sizeM,survey.crown(root.x)-root.y-.06)
     if(height<.044)continue
     const tone=isGem?(j===0?0xfff7dc:j%3===1?0xc2ebec:0xeff2d4):(full?0x8d9aa0:0xa58f79)
     const item={at:root,size:v(radius,height,radius*.87),angle:rand()*PI,tilt:isGem?-hand*(outer*1.86+.14+jitter(.06)):jitter(.31),
       shade:rgb(tone),tip:isGem?(full&&rim.x<0?.075+rand()*.115:.18+rand()*.27):jitter(.16)}
     ;(isGem?gems:chips).push(item)
     if(isGem&&j<3){
       // The far silhouette keeps the principal crystal, not distant rubble.
       const q=new T.Quaternion().setFromEuler(new T.Euler(item.tip,item.angle,item.tilt,"ZXY"))
       const xform=(x:number,y:number,z:number)=>v(x,y,z).multiply(item.size).applyQuaternion(q).add(root)
       const tip=xform(.38,1,.24)
       let foot:P|undefined
       for(let i=0;i<=16&&!foot;i++)foot=survey.probe(v(root.x,7.9,root.z-.115-i*.018),v(0,-1,0),l.farTop)
       if(!foot)throw Error("M04-B missing coarse crystal seat")
       foot.z-=.074;foot.y-=.034
       const ring=Array.from({length:4},(_,i)=>xform(cos(i*PI/2)*.83,.62,sin(i*PI/2)*.83))
       far.begin("vein-tip-"+gems.length,"quartz")
       for(let i=0;i<4;i++){
        const a=ring[i],b=ring[(i+1)%4],d=a.clone().sub(root)
        far.tri(a,b,tip,rgb(0xadd9bd),.59,d)
        far.tri(a,b,foot,rgb(0x73a599),.4,d)
       }
     }
   }
 }
 const cabinet=full?[
   [-3.25,1], [.75,1.2]
 ]:[[.04,.97]]
 for(const [i,[u,d]] of cabinet.entries()){
   // Key into the exposed base of existing E09 Rock_Medium shelves, leaving
   // their original contact plane, bounding boxes and silhouettes intact.
   const x=full?.92:.68
   const inset=full&&i===0?.035:0
   ledge("mica-toe-"+i,u-x,u+x*.94,2.47-inset,2.51-inset,.19,d+.52,3,.036)
   ledge("heel-split-"+i,u-x*.69,u+x*.93,2.38,2.40,.115,d+.35,1,.018,true)
 }
 if(full){
   // Dipping beds meet a second, steeper fault. The two successive scales
   // turn upward at different points instead of tracing a manufactured arch.
   // Field-measured openings in the upper beds leave the original E09
   // shelves and the accessible high ledges of the old shell exposed.
   const arc=[
     [-5.98,-4.27,3.82,4.08,.39,.53,3],[-5.27,-4.24,3.56,3.92,.32,.66,2],
     [-2.79,-1.35,5.44,5.82,.54,.69,0],[-1.65,-.94,4.22,5.89,.57,.75,3],
     [-1.80,-1.05,3.39,4.73,.55,.64,1],[.53,2.01,5.87,5.61,.51,.68,3],
     [.36,1.85,6.22,5.83,.46,.46,1],[-2.57,-.81,5.92,6.34,.61,.58,0],
     [3.88,4.48,5.34,3.99,.59,.59,2],[3.87,5.93,3.96,3.40,.56,.60,3],
     [4.47,5.85,3.95,3.82,.33,.58,2]]
   for(const [i,[a,b,l,r,h,d,c]] of arc.entries())
     ledge("mica-fold-"+i,a,b,l,r,h,d,c,.072+jitter(.025))
   // The lower crown follows the natural load line under the two outcrops.
   const lower=[
     [-3.18,-2.03,2.66,2.95,.33,.74,3],[-2.67,-1.40,2.83,3.11,.32,.82,1],
     [-1.62,.25,3.06,3.11,.30,.83,2],[.06,1.58,3.13,2.81,.32,.74,1],
     [1.22,2.61,2.86,2.53,.27,.83,0],[2.32,3.74,2.64,3.13,.26,.51,3]]
   for(const [i,[a,b,l,r,h,d,c]] of lower.entries())
     ledge("camber-"+i,a,b,l,r,h,d,c,.065+jitter(.019))
   ledge("glancing-cleavage",-3.01,-1.12,2.75,3.04,.095,1,4,.18,true)
   ledge("leaning-rust-seam",-.06,2.75,3.26,2.62,.118,.89,4,.09,true)
   ledge("fracture-heel",-1.88,-1.21,3.81,4.64,.24,.95,2,.10,true)
   ledge("north-keel",-.99*span,-.73*span,2.60,2.78,.46,.87,3,.1)
   const a=ledge("fan-geode",-.97*span,-.715*span,2.89,3.08,.42,.97,1,.098)
   grow(a,1.08,Math.round(8*s.density),-1)
   const b=ledge("lower-geode",.58*span,.99*span,2.83,2.63,.30,.91,0,.056)
   grow(b,.91,Math.round(6*s.density),1)
   ledge("fault-spur",2.32,3.47,3.16,3.52,.26,.72,1,.03)
   ledge("slate-shadow",-2.54,-1.73,2.62,2.89,.15,.78,0,.04,true)
 }else{
   // The low crosscut keeps the central pendant and the existing high shelf.
   // Small splayed beds close the ends of a shallow, iron-stained split.
   ledge("rust-splay",-span,-.44*span,3.12,2.84,.41,.55,1,.08)
   ledge("silt-fan",-.92*span,-.24*span,3.26,3.06,.26,.55,4,.063)
   ledge("copper-trace",-.85*span,-.33*span,3.07,2.89,.09,.73,4,.04,true)
   ledge("slit-brow",.23*span,.92*span,3.12,2.92,.31,.52,3,.03)
   ledge("split-seam",.28*span,.75*span,3.34,3.19,.26,.47,1,.02)
   const c=ledge("sulphide-seat",.24*span,.975*span,2.57,2.48,.31,.72,1,.055)
   grow(c,.67,Math.max(4,Math.round(7*s.density)),1)
   ledge("back-vein",.35*span,.90*span,2.43,2.39,.14,.58,3,.02,true)
 }


 // Recessed mineral stains clipped against the old sub-shoulder triangles.
 // The 3 mm paint bias must stay behind the original metre-cell boundary.
 function stain(id:number,center:number,radius:number,y:number,slope:number,width:number,color:number){
   const cut=(list:P[],plane:(x:P)=>number)=>{
     const out:P[]=[]
     for(let i=0;i<list.length;i++){
       const a=list[i],b=list[(i+1)%list.length],sa=plane(a),sb=plane(b)
       if(sa>=0)out.push(a)
       if((sa>=0)!==(sb>=0))out.push(a.clone().lerp(b,sa/(sa-sb)))
     }
     return out
   }
   const level=(p:P)=>p.y-y-(p.x-center)*slope-.06*sin(p.x*.89+s.seed)
   const taper=(p:P)=>width*max(0,1-abs(p.x-center)/radius)
   near.begin("inlaid-stain-"+id,"vein")
   for(const tri of survey.wall){
    if(tri.some(p=>p.y>2.24)||tri.every(p=>abs(p.x-center)>radius+1))continue
    let q=cut(tri,p=>-.006-p.z)
    q=cut(q,p=>p.x-center+radius);q=cut(q,p=>center+radius-p.x)
    q=cut(q,p=>level(p)+taper(p));q=cut(q,p=>taper(p)-level(p))
    const biased=q.map(p=>p.clone().addScaledVector(inward,.003))
    for(let j=1;j<biased.length-1;j++)near.tri(biased[0],biased[j],biased[j+1],rgb(color),.255,inward)
   }
 }
 for(const [i,[u,r,y,k,width]] of [
  [-.38,.56,1.30,-.091,.135],[-.36,.48,1.48,-.089,.031],[.59,.36,.84,.18,.109],[.55,.39,1.0,.174,.022],
  [.10,.72,.45,-.061,.09],[.15,.57,.58,-.064,.022],[-.77,.19,1.97,.081,.074]
 ].entries())stain(i,span*u,span*r,y,k,width,i%2===0?(full?0x485c6c:0x665453):(full?0x8ba39f:0xb6895b))

 // Reuse the approved in-game miner lantern. The only permitted fastening
 // is the measured dry wall, never a floating fallback post or a new light.
 const lamp=mineLanternBatch(),mount=new T.Group()
 const lumens=full?[[1.96,3.10,1.38,.407],[-4.34,3.52,1.03,.383]]:[[-1.83,2.575,1.04,.595]]
 for(const [u,h,scale,ext] of lumens){
   const wall=survey.depth(u,h+.12*scale)
   const p=v(u,h,wall+ext)
   lights.push(p);lamp.at(p.x,p.y,p.z,{scale,yaw:0,warm:true})
   contacts.push({role:"cage-wall",local:[u,h+.12*scale,wall],keyDepth:.0135})
 }
 const proof=lamp.mount(mount,(origin,d,far)=>{
   if(d.z>-.999)return null
   const ray=new T.Ray(origin,d),point=new T.Vector3()
   let distance=far,normal:P|undefined
   for(const t of survey.wall)if(ray.intersectTriangle(...t,false,point)&&point.distanceTo(origin)<distance){
     distance=point.distanceTo(origin);normal=T.Triangle.getNormal(...t,new T.Vector3())
     if(normal.z<0)normal.negate()
   }
   return normal?{distance,normal}:null
 })
 fail(proof.wall===lumens.length&&!proof.floor&&!proof.skipped,"lamp backing "+JSON.stringify(proof))
 mount.traverse(obj=>{
   if(!(obj instanceof T.InstancedMesh))return
   const g=obj.geometry,pos=g.attributes.position
   const lit=obj.name==="glass-lens"
   const q=new T.Matrix4()
   for(let i=0;i<obj.count;i++){
    obj.getMatrixAt(i,q)
    const cap=pos.count>24, pigment=lit?0xffb753:cap?0xb78652:0x514839
    // Use the real fixture geometry, but fold the four source draw groups
    // into the tile's one opaque finish and store warm spill per vertex.
    near.begin((lit?"lens":"cage")+"-"+near.parts.length,lit?"lens":"bracket")
    const point=(j:number)=>new T.Vector3().fromBufferAttribute(pos,g.index?.getX(j)??j).applyMatrix4(q)
    for(let j=0;j<(g.index?.count??pos.count);j+=3)
     near.tri(point(j),point(j+1),point(j+2),rgb(pigment),lit?2.18:.52)
   }
   obj.dispose()
 })
 for(const [j,p] of lights.entries()){
   const scale=lumens[j][2]
   const at=(x:number,y:number,z:number)=>v(x,y,z).multiplyScalar(scale).add(p)
   // Hammered brass fins form a restrained four-point compass. Their broad
   // feet touch the existing upper and lower cage bands.
   near.begin("lamp-fin-"+j,"brass")
   for(const side of [-1,1]){
     const a=at(side*.077,-.11,.098),b=at(side*.095,.111,.098)
     const c=at(side*.136,.055,.097),d=at(side*.115,-.036,.099)
     near.quad(a,b,c,d,rgb(0xe8b461),.85,inward)
   }
   far.begin("distant-lamp-"+j,"lens")
   const t=at(0,.188,0),b=at(0,-.16,0)
   for(let i=0;i<4;i++){
    const a=at(.123*cos(i*PI/2),0,.123*sin(i*PI/2)),c=at(.123*cos((i+1)*PI/2),0,.123*sin((i+1)*PI/2))
    far.tri(a,c,t,rgb(0xecad5f),1.2)
    far.tri(c,a,b,rgb(0xffbb65),1.44)
   }
   const depth=survey.depth(p.x,p.y+.12*scale)
   const end=v(p.x,p.y+.12*scale,depth-.04)
   far.begin("distant-arm-"+j,"bracket")
   far.quad(end.clone().addScaledVector(up,.04),at(0,.15,0),at(0,.074,0),end.clone().addScaledVector(up,-.04),rgb(0x704c35),.53)
 }
 const lod=new T.LOD()
 lod.name="m04b/"+s.id
 lod.position.copy(base);lod.rotation.y=yaw
 const group=new T.Group(),coarse=new T.Group(),empty=new T.Group()
 group.name="near";coarse.name="far";empty.name="culled"
 const a=new T.Mesh(near.mesh(lights),mat),b=new T.Mesh(far.mesh(lights),mat)
 a.name="bearing-beds";b.name="crest"
 group.add(a,instanced("celadon",crystal,mat,gems),instanced("rubble",talus,mat,chips))
 coarse.add(b)
 lod.addLevel(group,0).addLevel(coarse,s.lod[0],.10).addLevel(empty,s.lod[1],.10)
 coarse.visible=empty.visible=false
 lod.updateMatrixWorld(true)
 const bounds=new T.Box3().setFromObject(lod,true)
 fail([bounds.max,bounds.min].every(p=>p.toArray().every(Number.isFinite)),"tile bounds")
 for(const part of [a,b]){
   const pos=part.geometry.attributes.position
   for(let i=0;i<pos.count;i++){
     if(pos.getY(i)<s.walkingBand&&pos.getZ(i)>0)throw Error("M04-B infringes retained envelope at "+i)
   }
 }
 const extents=survey.samples.map(t=>t[1])
 lod.userData={id:s.id,target:s.target,profile:s.profile,lane:"M04-B",layer:s.layer,recipeSeed:s.seed,
  pivot:s.pivot,rotationY:yaw,constructionScale:s.scale,scale:[1,1,1],rendererTile:lod.name,
  aabb:[bounds.min.toArray(),bounds.max.toArray()],visualOnly:true,usesOriginalCollision:"network/geology",
  incrementalLights:0,instanceCounts:{celadon:gems.length,spalls:chips.length},material:mat.userData.label,lodMetres:s.lod,
  wallSamples:survey.samples.length,crownM:[min(...extents),max(...extents)],lampWallKeys:proof.wall,nearParts:near.parts.length}
 return {lod,contacts}
}

export function makeRelief(shell:T.Mesh,sites:WallSite[]){
 fail(sites.length>0&&sites.length<=2&&new Set(sites.map(s=>s.id)).size===sites.length,"duplicate or invalid site")
 const root=new T.Group();root.name="windstars/m04b/dry-wall"
 const mat=sharedFinish(),spalls=prisms(false),gems=prisms(true)
 const tiles=sites.map(s=>{
   const survey=surveyWall(shell,s)
   const result=buildTile(s,survey,mat,gems,spalls)
   root.add(result.lod)
   return result
 })
 root.updateMatrixWorld(true)
 return {root,tiles,dispose(){
   root.removeFromParent()
   const geos=new Set<T.BufferGeometry>()
   root.traverse(o=>{if(o instanceof T.Mesh)geos.add(o.geometry);if(o instanceof T.InstancedMesh)o.dispose()})
   geos.forEach(g=>g.dispose());mat.gradientMap!.dispose();mat.dispose()
 }}
}
export function mountRelief(scene:T.Scene,sites:WallSite[]){
 const shell=scene.getObjectByName("network/geology"),host=studies[0]?.caveStudy
 if(!(shell instanceof T.Mesh)||!host?.preserveLegacy||host.seed!==281191||
   scene.getObjectByName("windstars/m04b/dry-wall"))throw Error("M04-B retained dry mine unavailable or already mounted")
 const made=makeRelief(shell,sites)
 scene.add(made.root)
 return made
}
