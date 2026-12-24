// Small opaque finish parts only. All values are in the parent S101 metre
// frame (+Y up, +Z front). One indexed draw per batch. Naming the face spans
// lets the local Blender adapter recover the parts without per-part draws.
import * as T from "three";

export const V=T.Vector3;
export const point=(x:number,y:number,z:number)=>new V(x,y,z);
export const X=point(1,0,0),Y=point(0,1,0),Z=point(0,0,1);
export type P=T.Vector3;
export type Pigment=number;
type Section=readonly [number,number][];
type Span={label:string;first:number;count:number};
export const paint={
  under:0x253746,slate:0x294c61,tile:0x326172,rim:0x497e88,glaze:0x75a5a5,
  oak:0x714532,cedar:0x986346,heart:0x54322b,bark:0x402c2a,smoke:0x334249,
  sakura:0xb15c48,copper:0xc38144,gold:0xe8b96a,light:0xf5dba0,
  stone:0x968779,cool:0x72848c,dust:0xa29b85,moss:0x768671,
  jade:0x47786e,sea:0x81cbb8,linen:0xe7caa7,amber:0xf8b965,indigo:0x384e61,
};
const pigments=new Map<number,T.Color>();
function pigment(code:number){
  const saved=pigments.get(code);if(saved)return saved;
  const c=new T.Color(code);pigments.set(code,c);return c;
}
const clamp8=(v:number)=>Math.max(0,Math.min(255,Math.round(v*255)));
const square:Section=[[-1,-1],[1,-1],[1,1],[-1,1]];
const clipped:Section=[[-.72,-1],[.72,-1],[1,-.72],[1,.72],[.72,1],[-.72,1],[-1,.72],[-1,-.72]];

export class Parts{
  private xyz:number[]=[];
  private color:number[]=[];
  private index:number[]=[];
  readonly spans:Span[]=[];
  constructor(readonly prefix:string){}
  part(label:string){
    const prior=this.spans.at(-1);
    if(prior)prior.count=this.index.length-prior.first;
    this.spans.push({label:this.prefix+"/"+label,first:this.index.length,count:0});
    return this;
  }
  // CCW from outside. UV-independent colour ramps are exportable to glTF.
  face(c: Pigment,ps:readonly P[],gain=1,tone=0){
    const base=this.xyz.length/3,v=pigment(c);
    if(ps.length<3||!this.spans.length)throw Error("Missing named face");
    for(let k=0;k<ps.length;k++){
      const p=ps[k],t=gain*(1+(k===1||k===2?tone:0));
      this.xyz.push(p.x,p.y,p.z);
      this.color.push(clamp8(v.r*t),clamp8(v.g*t),clamp8(v.b*t));
      if(k>=2)this.index.push(base,base+k-1,base+k);
    }
  }
  // Cross sections are CCW in (local X,local Z). Use the closest stable frame
  // even on roof rafters that run parallel to the front normal.
  post(a:P,b:P,w:number,d:number,c:Pigment,section:Section=square,
       endScale=1,front:P=Z,cap=true){
    const along=b.clone().sub(a);
    if(!(w>0&&d>0&&endScale>0&&along.lengthSq()>1e-9))throw Error("Invalid section");
    along.normalize();
    const outward=Math.abs(along.dot(front))>.999?Y:front;
    const side=along.clone().cross(outward).normalize();
    const normal=side.clone().cross(along).normalize();
    const ring=(center:P,k:number)=>section.map(([u,v])=>center.clone()
      .addScaledVector(side,u*w*k*.5).addScaledVector(normal,v*d*k*.5));
    const low=ring(a,1),high=ring(b,endScale);
    for(let i=0;i<low.length;i++){
      const j=(i+1)%low.length;
      const value=1+.14*(section[i][1]+section[j][1])*.5;
      this.face(c,[low[i],high[i],high[j],low[j]],value,.06);
    }
    if(cap){this.face(c,low,.72);this.face(c,high.reverse(),1.13)}
  }
  box(x:number,y:number,z:number,w:number,h:number,d:number,c:Pigment,chamfer=false){
    this.post(point(x,y-h/2,z),point(x,y+h/2,z),w,d,c,chamfer?clipped:square);
  }
  rod(a:P,b:P,r:number,c:Pigment,n=7,rEnd=r){
    const ring:Section=Array.from({length:n},(_,i)=>[Math.cos(Math.PI*2*i/n),Math.sin(Math.PI*2*i/n)]);
    this.post(a,b,2*r,2*r,c,ring,rEnd/r);
  }
  // Short chamfered and tapered inset, given the normal of a facade.
  inset(origin:P,front:P,w:number,h:number,depth:number,c:Pigment,bevel=.014){
    if(Math.min(w,h)<=bevel*2||depth<=0)throw Error("Invalid inset");
    const right=Y.clone().cross(front);
    const loop=(k:number,d:number)=>square.map(([x,y])=>origin.clone()
      .addScaledVector(right,x*(w*.5-k)).addScaledVector(Y,y*(h*.5-k)).addScaledVector(front,d));
    const lower=loop(0,0),top=loop(bevel,depth);
    for(let j=0;j<4;j++){
      const k=(j+1)%4;
      this.face(c,[lower[j],lower[k],top[k],top[j]],[.53,.84,1.22,.92][j]);
    }
    this.face(c,top,.97,.075);
  }
  finish(){
    this.part("end");this.spans.pop();
    if(!this.xyz.length||!this.xyz.every(Number.isFinite)||!this.spans.every(s=>s.count>0&&s.count%3===0))
      throw Error("Incomplete finish geometry");
    const g=new T.BufferGeometry();
    g.setAttribute("position",new T.Float32BufferAttribute(this.xyz,3));
    g.setAttribute("color",new T.Uint8BufferAttribute(this.color,3,true));
    g.setIndex(this.index);g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
    g.userData.parts=this.spans;g.name=this.prefix;
    return g;
  }
}
