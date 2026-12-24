import * as T from "three"
import type { XYZ, Wing } from "./plan"

// All new art is authored here, in metres. Materials are shared across tiles.
// Colour and local illumination are baked into vertices. No live point lights.
const pigments={
  iron:0x293b49, indigo:0x30495d, stone:0x526575, moss:0x587778,
  plum:0x6e3840, cedar:0xa6533f, scarlet:0xd8523f, silk:0xff8160,
  darkGold:0x995a31, brass:0xe9a957, gold:0xffd781, ivory:0xffedbe,
  pine:0x1e5a62, jade:0x278581, enamel:0x40c1ac, mint:0x97ead3,
  sky:0x5ba8ca, pear:0xb8d893
}
export const P=pigments
const V=T.Vector3
export type Vec=T.Vector3
const tau=Math.PI*2
const tint=new Map<number,T.Color>()
const col=(s:number)=>{
  if(!tint.has(s))tint.set(s,new T.Color(s))
  return tint.get(s)!
}
export class Ink{
  vertices:number[]=[]
  colors:number[]=[]
  fire:number[]=[]
  parts:{name:string;start:number}[]=[]
  part(name:string){this.parts.push({name,start:this.fire.length/3})}
  tri(a:Vec,b:Vec,c:Vec,shade:number,shine=0){
    const rgb=col(shade)
    this.vertices.push(a.x,a.y,a.z,b.x,b.y,b.z,c.x,c.y,c.z)
    for(let i=0;i<3;i++){
      this.colors.push(rgb.r,rgb.g,rgb.b)
      this.fire.push(shine)
    }
  }
  quad(a:Vec,b:Vec,c:Vec,d:Vec,shade:number,shine=0){
    this.tri(a,b,c,shade,shine)
    this.tri(c,d,a,shade,shine)
  }
  geometry(){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.vertices,3))
    g.setAttribute('color',new T.Float32BufferAttribute(this.colors,3))
    g.setAttribute('fire',new T.Float32BufferAttribute(this.fire,1))
    g.computeVertexNormals()
    g.computeBoundingBox()
    g.computeBoundingSphere()
    return g
  }
}

export function enamel(){
  const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  material.name="m04d/indigo-enamel"
  const ember={value:0}
  material.onBeforeCompile=shader=>{
    shader.uniforms.ember=ember
    shader.vertexShader='attribute float fire;\nvarying float halo;\n'+
      shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nhalo=fire;')
    shader.fragmentShader='uniform float ember;\nvarying float halo;\n'+
      shader.fragmentShader.replace('#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * halo * (0.49 + ember * 0.78);')
  }
  material.customProgramCacheKey=()=>"m04d-cloisonne-1"
  return {material,ember}
}

export function tube(a:Ink,start:Vec,end:Vec,ra:number,rb:number,
                     color:number,n=7,stripe=color,fire=0,caps=true){
  const axis=end.clone().sub(start).normalize()
  const ref=Math.abs(axis.y)>.9?new V(1,0,0):new V(0,1,0)
  const u=axis.clone().cross(ref).normalize()
  const v=axis.clone().cross(u)
  const ring=(i:number,p:Vec,r:number)=>p.clone()
    .addScaledVector(u,r*Math.cos(i*tau/n)).addScaledVector(v,r*Math.sin(i*tau/n))
  for(let i=0;i<n;i++){
    const p=ring(i,start,ra),q=ring(i+1,start,ra),r=ring(i+1,end,rb),s=ring(i,end,rb)
    const pigment=i%3===0?stripe:color
    if(rb>0)a.quad(p,q,r,s,pigment,fire)
    else a.tri(p,q,r,pigment,fire)
    if(caps){
      a.tri(q,p,start,pigment,fire)
      if(rb>0)a.tri(s,r,end,pigment,fire)
    }
  }
}

// Each half is forged separately. The two seams align in perspective only at
// the pine. Local X is the span, local -Z is the engraved face of the bronze.
export function wing(w:Wing,coarse=false){
  const a=new Ink(), k=w.span/1.46
  const o=new V(...w.pivot), c=new V(...w.center)
  const right=new V(1,0,.9/5.9).normalize()
  const front=new V(right.z,0,-right.x)
  const at=(x:number,y:number,z=0)=>c.clone().addScaledVector(right,k*x*w.side)
    .addScaledVector(front,z*k).addScaledVector(new V(0,1,0),y*k)
  const stem=(y:number)=>new V(o.x,y,o.z)
  const hollow=(low:number,high:number,ra:number,rb:number,paint:number,tone=paint,n=8)=>
    tube(a,stem(low),stem(high),ra*k,rb*k,paint,n,tone)
  const foot=w.socket
  a.part("01 · granite shoe")
  hollow(o.y,foot,.29,.25,P.stone,P.moss)
  hollow(foot-.005,foot+.057*k,.255,.213,P.iron,P.indigo)
  hollow(foot+.055*k,foot+.165*k,.18,.145,P.darkGold,P.brass)
  a.part("02 · bound cedar")
  hollow(foot+.12*k,c.y-.025*k,.09,.057,P.plum,P.cedar,coarse?5:8)
  if(!coarse){
    for(const dy of [.041,.153,.202]){
      const y=foot+dy*k, r=dy<.1?.253:dy<.2?.165:.103
      hollow(y,y+.025*k,r,r,P.brass,P.gold)
    }
    for(let i=0;i<4;i++){
      const t=i*Math.PI/2+Math.PI/4
      const p=stem(foot+.011*k).add(new V(Math.cos(t),0,Math.sin(t)).multiplyScalar(.208*k))
      tube(a,p,p.clone().add(new V(0,.072*k,0)),.027*k,.02*k,P.brass,5,P.gold)
    }
    for(const [dy,h,paint] of [[-.31,.122,P.scarlet],[-.33,.024,P.brass],[-.201,.018,P.gold],[-.43,.038,P.jade]]){
      const radius=paint===P.scarlet?.092:.099
      hollow(c.y+dy*k,c.y+(dy+h)*k,radius,radius,paint)
    }
  }
  // A sculpted ridge running the length of each quill keeps sunlight on the
  // raised edge while the recess stays dark. Taper to a single point.
  function leaf(start:XYZ,end:XYZ,bow:number,width:number,shades:number[]){
    const [x,y,z]=start,dx=end[0]-x,dy=end[1]-y,dz=end[2]-z
    const d=Math.hypot(dx,dy),ux=-dy/d,uy=dx/d
    const steps=coarse?3:6
    let old:Vec[]=[]
    for(let i=0;i<=steps;i++){
      const t=i/steps
      const bend=4*t*(1-t)*bow
      const half=width*(.51+.68*Math.sin(t*Math.PI))*Math.pow(1-t,.62)
      const point=(side:number,depth:number)=>at(x+t*dx+ux*(bend+half*side),
        y+t*dy+uy*(bend+half*side),z+t*dz+depth*half)
      const line=coarse?[point(-1,0),point(.16,.31),point(1,0)]:
        [point(-1,0),point(-.81,.16),point(.21,.39),point(.82,.16),point(1,0),point(-.12,-.19)]
      if(i){
        const count=coarse?2:6
        for(let j=0;j<count;j++){
          const l=(j+1)%line.length
          const pigment=coarse?shades[j+1]:shades[j]
          const glow=pigment===P.gold?.5:pigment===P.ivory?.3:.055
          if(i===steps)a.tri(old[j],line[j],old[l],pigment,glow)
          else a.quad(old[j],line[j],line[l],old[l],pigment,glow)
        }
      }else if(!coarse){
        for(let j=1;j<5;j++)a.tri(line[0],line[j],line[j+1],P.iron)
      }
      old=line
    }
  }
  a.part("03 · flight feathers")
  const green=[P.darkGold,P.jade,P.enamel,P.gold,P.pine,P.iron]
  const warm=[P.darkGold,P.scarlet,P.silk,P.ivory,P.plum,P.cedar]
  const pale=[P.brass,P.mint,P.ivory,P.gold,P.jade,P.pine]
  leaf([.012,-.066,-.05],[.76,-.23,-.1],-.082,.103,warm)
  leaf([.036,-.063,-.02],[1.13,.04,-.046],-.142,.14,green)
  leaf([.054,-.022,.005],[1.34,.39,-.005],-.151,.155,green)
  leaf([.035,.018,.018],[1.46,.816,.047],-.124,.157,pale)
  leaf([.07,.102,.055],[1.025,.774,.088],.047,.086,green)
  if(!coarse){
    a.part("04 · enamel coverts")
    leaf([.048,-.025,.096],[.587,-.129,.063],-.044,.081,pale)
    leaf([.06,.008,.102],[.785,.161,.076],-.065,.124,pale)
    leaf([.066,.039,.13],[.846,.45,.13],-.027,.111,green)
    leaf([.072,.066,.146],[.512,.449,.15],.067,.095,warm)
    for(const [x,y,r] of [[.31,.155,.042],[.445,.245,.031],[.568,.317,.022]]){
      tube(a,at(x,y,.156),at(x,y,.198),r*k,r*.51*k,P.gold,6,P.ivory,.58)
    }
  }
  // The second post remains visible from the brook. From the pine it hides
  // behind the first, leaving the original bird and its two forked tails.
  a.part("05 · swallow")
  tube(a,at(0,0,-.13),at(0,0,.145),.17*k,.184*k,P.iron,10,P.jade)
  tube(a,at(0,0,.142),at(0,0,.169),.19*k,.171*k,P.brass,10,P.gold,.4)
  if(w.side===1){
    leaf([.02,-.03,.158],[.32,-.58,.223],-.079,.075,green)
    leaf([-.02,-.03,.152],[-.352,-.57,.218],.082,.072,green)
    tube(a,at(0,0,.162),at(0,.012,.225),.142*k,.108*k,P.pine,10,P.jade)
    tube(a,at(0,.012,.224),at(0,.012,.306),.092*k,0,P.ivory,6,P.gold,1.1)
    if(!coarse){
      leaf([0,.065,.141],[-.2,.248,.19],-.006,.061,warm)
      leaf([.005,.078,.145],[.212,.254,.191],.007,.063,pale)
    }
  }
  if(!coarse){
    a.part("06 · votive knot")
    const x=.63
    tube(a,at(x,-.154,-.063),at(x+.015,-.471,-.064),.012*k,.011*k,P.scarlet,5)
    tube(a,at(x+.015,-.465,-.064),at(x+.016,-.55,-.064),.057*k,.031*k,P.brass,6,P.gold,.4)
    leaf([x+.018,-.55,-.064],[x+.125,-.84,.008],-.039,.055,warm)
    leaf([x+.016,-.55,-.074],[x-.034,-.765,-.108],-.018,.04,pale)
  }
  return a
}
