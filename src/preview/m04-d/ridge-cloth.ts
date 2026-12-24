import * as T from "three"
import { Ink, P, tube } from "./art"
import { motif, type Ground } from "./ground"
import type { XZ } from "./plan"
import data from "./ridge-dye.generated.json"

// An outdoor dye cloth on the old west-facing bank. The irregular bands
// are cut along the same terrain triangles as the station's surrounding land.
export function scroll(floor:Ground){
  const a=new Ink()
  const {at:[x,,z],width,height,yaw}=data.scroll
  const theta=yaw*Math.PI/180
  const c=Math.cos(theta),s=Math.sin(theta)
  const sx=width/5.16,sy=height/3.1
  function at(u:number,v:number,h:number){
    const X=x+u*sx*c-v*sy*s,Z=z+u*sx*s+v*sy*c
    return new T.Vector3(X,floor(X,Z)+h,Z)
  }
  const field=motif(a,x,z,theta,1,floor)
  function paint(path:XZ[],elevation:number,pigment:number,shine=.08,edge=false){
    field.plate(path.map(([u,v])=>[u*sx,v*sy]),elevation,pigment,shine,edge)
  }
  function rect(u:number,v:number,w:number,h:number,elevation:number,color:number,shine=.1,edge=false){
    paint([[u,v],[u+w,v],[u+w,v+h],[u,v+h]],elevation,color,shine,edge)
  }
  function disc(u:number,v:number,r:number,h:number,col:number,shine:number){
    paint(Array.from({length:22},(_,i)=>{
      const t=i*Math.PI/11
      return [u+r*Math.cos(t),v+r*Math.sin(t)] as XZ
    }),h,col,shine)
  }
  function ridge(path:XZ[],lower:number,h:number,col:number){
    for(let i=1;i<path.length;i++){
      const p=path[i-1],q=path[i]
      paint([p,q,[q[0],lower],[p[0],lower]],h,col)
    }
  }
  function streak(u:number,v:number,w:number,h:number,ink:number,y:number){
    paint([[u,v],[u+w*.19,v-h],[u+w*.83,v-h*.56],[u+w,v],
      [u+w*.76,v+h*.46],[u+w*.18,v+h*.25]],y,ink,.31)
  }
  a.part("01 · double selvedge")
  rect(-2.58,-1.55,5.16,3.1,.015,P.iron,.08,true)
  rect(-2.508,-1.481,5.016,2.962,.018,P.brass,.28)
  rect(-2.477,-1.444,4.954,2.888,.021,P.pine)
  rect(-2.34,-1.32,4.68,2.64,.024,P.ivory,.21)
  rect(-2.298,-1.277,4.596,2.554,.027,0xf3ac82)
  for(const side of [-1,1]){
    for(let j=0;j<23;j++){
      const u=-2.2+j*.2,v=side*1.38
      paint([[u-.074,v],[u,v-.038],[u+.074,v],[u,v+.038]],.0255,j%2?P.gold:P.mint,.25)
    }
    for(let j=0;j<11;j++){
      const u=side*2.408,v=-1.18+j*.236
      paint([[u-.046,v],[u,v-.074],[u+.046,v],[u,v+.074]],.026,P.gold,.24)
    }
  }
  a.part("02 · apricot morning")
  disc(.786,-.633,.518,.03,P.gold,.55)
  disc(.786,-.633,.455,.033,0xe25442,.37)
  for(const [u,v,w] of [[-2.2,-.785,1.3],[-1.81,-.898,.58],[-.14,-.894,.67],
    [.97,-.754,1.17],[1.28,-.842,.66],[.27,-.473,1.05],[1.23,-.398,.946]]){
    streak(u,v,w,.053,P.ivory,.036)
  }
  a.part("03 · silver ridge in three washes")
  ridge([[-2.298,-.33],[-1.71,-.676],[-1.014,-.218],[-.62,-.37],[.14,-.18],[.507,-.409],
    [.82,-.131],[1.501,-.692],[2.298,-.301]],1.277,.039,0x628e9b)
  ridge([[-2.298,.012],[-1.795,-.201],[-1.465,-.096],[-.642,-1.084],[-.244,-.592],
    [.07,-.354],[.701,.19],[1.08,.054],[1.685,-.283],[2.298,-.16]],1.277,.042,P.pine)
  paint([[-.642,-1.084],[-.244,-.592],[.07,-.354],[.701,.19],[.51,.239],[-.635,-.648]],.045,P.jade)
  paint([[-.642,-1.084],[-.245,-.591],[-.67,-.74],[-1.001,-.646]],.048,P.ivory,.35)
  paint([[-.794,-.822],[-.638,-.788],[-.77,-.492]],.049,P.ivory,.37)
  paint([[-.595,-.81],[-.456,-.712],[-.38,-.471]],.05,P.mint,.3)
  ridge([[-2.298,.118],[-1.883,.257],[-1.286,.438],[-.391,.515],[.17,.453],[.897,.386],
    [1.773,.162],[2.298,-.072]],1.277,.053,P.indigo)
  a.part("04 · river and falling stars")
  for(const [u,v,w] of [[-2.218,.104,.918],[-1.973,.226,1.41],[-1.5,.318,.77],[-.896,.204,1.912],
    [-.24,.33,.869],[.37,.102,1.86],[1.008,.252,1.192],[-1.728,.95,1.063],[.55,.983,1.602]]){
    streak(u,v,w,.048,P.mint,.056)
  }
  const river=[[-.09,.458,.028],[.298,.568,.065],[.392,.665,.082],[-.391,.793,.173],
    [-.498,.946,.24],[-.121,1.105,.385],[.633,1.273,.523]]
  for(let i=1;i<river.length;i++){
    const [r,t,d]=river[i-1],[u,v,w]=river[i]
    paint([[r-d,t],[r+d,t],[u+w,v],[u-w,v]],.059,i%2?P.enamel:P.sky,.21)
    paint([[r+d*.51,t],[r+d*.92,t],[u+w*.92,v],[u+w*.51,v]],.062,P.gold,.36)
  }
  for(const [u,v,r] of [[-1.655,.71,.104],[-1.277,.857,.075],[-1.947,.813,.063],[1.181,.686,.078],[1.47,.511,.12]]){
    for(let i=0;i<5;i++){
      const t=i*2*Math.PI/5,du=r*Math.cos(t),dv=r*Math.sin(t)
      paint([[u,v],[u+.53*du-.314*dv,v+.53*dv+.314*du],[u+du,v+dv],
        [u+.53*du+.314*dv,v+.53*dv-.314*du]],.061,i%2?P.ivory:P.silk,.39)
    }
  }
  a.part("05 · weighted cedar hems")
  for(const side of [-1,1]){
    const v=side*1.55
    for(let i=0;i<14;i++){
      const u=-2.66+.38*i
      tube(a,at(u,v,.042),at(u+.38,v,.042),.054,.054,P.cedar,6,P.darkGold,0,false)
    }
    for(const sign of [-1,1]){
      tube(a,at(sign*2.556,v,.042),at(sign*2.72,v,.042),.068,.058,P.brass,8,P.gold,.23)
      tube(a,at(sign*2.59,v,-.037),at(sign*2.59,v,.118),.042,.039,P.iron,7,P.indigo)
      tube(a,at(sign*2.59,v,.114),at(sign*2.59,v,.137),.046,.029,P.gold,7,P.ivory,.25)
    }
  }
  return a
}
