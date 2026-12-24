// Eaves face ±X, gables face ±Z. Fit to the actual top faces of the sealed
// source mesh. No changes to lower roof planes, the door opening or COL.
import * as T from "three";
import {Parts,point as p,paint as ink,Y,Z,type P} from "./m04-c-joinery";

export type Pane={center:P;width:number;height:number;front:P};
export type Form={
  id:string;halfW:number;halfD:number;plate:number;floor:number;
  doorX:number;doorW:number;lintel:number;roofX:number;roofZ:number;
  ridge:number;pitch:number;feet:number;windows:Pane[];
  mark:"brook"|"plane"|"maple"|"barley";rows:number;stone:boolean;
  stack?:{center:P;size:P};
  annex?:{start:P;end:P;zMin:number;zMax:number};
};
export const roofHeight=(s:Form,x:number)=>s.ridge-Math.abs(x)*s.pitch;
const signs=[-1,1];

// A single folded tile run, repeated in this lot only. Five facets catch the
// low side light. A small arched medallion finishes each exposed end.
export function ridgeRows(s:Form,near:boolean){
  const b=new Parts(s.id+"/tile"),steps=near?5:3,rad=near?.052:.046;
  for(const side of signs){
    b.part(side>0?"sun":"shade");
    const u=p(side,-s.pitch,0).normalize(),normal=p(side*s.pitch,1,0).normalize();
    const end=p(side*(s.roofX-.012),roofHeight(s,s.roofX-.012),0);
    const start=p(side*.105,roofHeight(s,.105),0);
    const vec=(a:number)=>normal.clone().multiplyScalar(Math.sin(a)*rad-.008)
      .addScaledVector(Z,side*Math.cos(a)*rad);
    const curve: P[]=Array.from({length:steps+1},(_,i)=>vec(i*Math.PI/steps));
    for(let i=0;i<steps;i++){
      const a=curve[i],c=curve[i+1];
      b.face(i===Math.floor(steps/2)?ink.rim:ink.tile,
        [start.clone().add(a),end.clone().add(a),end.clone().add(c),start.clone().add(c)],.90,.06);
    }
    if(near){
      const c=end.clone().addScaledVector(u,.031);
      const circle=Array.from({length:6},(_,j)=>normal.clone().multiplyScalar(Math.cos(j*Math.PI/3))
        .addScaledVector(Z,side*Math.sin(j*Math.PI/3)));
      const rim=circle.map(v=>c.clone().addScaledVector(v,.049));
      // Open-backed six-sided end: the rear is wholly inside the fascia.
      const base=circle.map(v=>end.clone().addScaledVector(u,-.047).addScaledVector(v,.068));
      for(let i=0;i<6;i++){
        const j=(i+1)%6;b.face(i%2?ink.slate:ink.tile,[base[i],base[j],rim[j],rim[i]]);
      }
      b.face(ink.rim,rim);c.addScaledVector(u,.0008);
      b.face(ink.copper,[c.clone().addScaledVector(normal,.028),c.clone().addScaledVector(Z,side*.023),
        c.clone().addScaledVector(normal,-.028),c.clone().addScaledVector(Z,-side*.023)]);
    }
  }
  return b.finish();
}

// A four-point star set inside a bronze-rimmed diamond. The short leaves
// change with the house trade. All the relief faces sit on a backed plate.
export function seal(b:Parts,center:P,out:P,r:number,mark:Form["mark"],near:boolean){
  const side=Y.clone().cross(out);
  const q=(x:number,y:number,t:number)=>center.clone().addScaledVector(side,x*r)
    .addScaledVector(Y,y*r).addScaledVector(out,t*r);
  const diamond=(size:number,z:number)=>[q(-size,0,z),q(0,-size,z),q(size,0,z),q(0,size,z)];
  let prev=diamond(.94,-.065);
  for(const [size,offset,c] of [[1,0,ink.heart],[.92,.045,ink.copper],[.78,.10,ink.indigo]]){
    const next=diamond(size,offset);
    for(let i=0;i<4;i++){
      const j=(i+1)%4;b.face(c,[prev[i],prev[j],next[j],next[i]]);
    }
    prev=next;
  }
  b.face(ink.indigo,prev);
  const n=mark==="maple"?5:4;
  for(let i=0;i<n;i++){
    const a=i*2*Math.PI/n+(n===4?0:Math.PI*.1),u=Math.cos(a),v=Math.sin(a);
    const tip=q(.70*u,.70*v,.106),mid=q(0,0,.185);
    const width=mark==="plane"?.24:.14;
    b.face(ink.light,[mid,q(.20*u+width*v,.20*v-width*u,.106),tip]);
    b.face(ink.gold,[mid,tip,q(.20*u-width*v,.20*v+width*u,.106)]);
  }
  if(near)b.rod(q(0,0,.137),q(0,0,.24),r*.16,ink.sea,6,r*.085);
}
export function roof(b:Parts,s:Form,near:boolean){
  const {ridge:h,roofX:x,roofZ:z}=s;
  const top=(n:number)=>roofHeight(s,n);
  b.part("ridge-crown");
  b.box(0,h-.012,0,.30,.105,2*z+.07,ink.under);
  b.rod(p(0,h+.058,-z-.046),p(0,h+.058,z+.046),.118,ink.slate,near?9:5);
  // The end scrolls rise away from the original roof, with a short visible pin.
  for(const n of signs){
    b.part(n>0?"front-crest":"rear-crest");
    b.post(p(0,h+.06,n*(z-.29)),p(0,h+.174,n*(z+.095)),.238,.14,ink.rim,undefined,.68,Y);
    b.post(p(0,h+.16,n*(z+.084)),p(0,h+.25,n*(z+.125)),.17,.106,ink.copper,undefined,.55,Y);
    b.rod(p(0,h,n*(z+.024)),p(0,h,n*(z+.084)),.149,ink.smoke,near?8:5);
    if(near){
      const normal=Z.clone().multiplyScalar(n);
      seal(b,p(0,h,n*(z+.086)),normal,.118,s.mark,true);
      for(const off of [.20,.28]){
        b.rod(p(0,h+.06,n*(z-off)),p(0,h+.06,n*(z-off-.03)),.126,ink.copper,9);
      }
    }
    b.part(n>0?"front-bargeboard":"rear-bargeboard");
    for(const a of signs){
      const at=(xx:number,v:number,w:number)=>p(xx*a,top(xx)+v,n*(z+w));
      b.post(at(.009,-.045,0),at(x,-.045,0),.195,.105,ink.heart);
      b.post(at(.017,.028,.038),at(x,.028,.038),.091,.069,ink.slate);
      b.post(at(.034,-.044,.055),at(x-.015,-.044,.055),.025,.023,ink.copper);
      if(near){
        // Solid swept return, including the cheek below the copper line.
        for(const face of [.015,.08]){
          const shape=[at(x-.32,.024,face),at(x-.012,.013,face),at(x+.024,.185,face),at(x-.32,.055,face)];
          if(a*n*(face>.04?1:-1)<0)shape.reverse();
          b.face(ink.slate,shape);
        }
        b.post(at(x-.32,.055,.045),at(x+.024,.185,.045),.105,.076,ink.tile,undefined,.62);
        b.post(at(x-.30,.083,.061),at(x+.023,.204,.061),.023,.062,ink.gold);
        b.rod(at(x-.069,-.03,.058),at(x-.069,-.03,.083),.04,ink.copper,6);
      }
    }
  }
  for(const side of signs){
    const edge=top(x);
    b.part(side>0?"east-eave":"west-eave");
    b.box(side*(x-.075),edge-.125,0,.132,.156,z*2+.025,ink.heart);
    b.box(side*(x-.013),edge-.174,0,.025,.025,z*2,ink.copper);
    if(near){
      // Low ridges interrupt the existing texture but keep the actual slate
      // or clay UVs visible. The flashing lands in the original chimney.
      for(let j=1;j<=8;j++){
        const xx=(x-.12)*j/9+.07;
        b.post(p(side*xx,top(xx)+.002,-z+.03),p(side*xx,top(xx)+.002,z-.03),
          .038,.013,j%3?ink.slate:ink.tile,undefined,1,Y);
      }
      for(let j=0;j<7;j++) {
        const zz=T.MathUtils.lerp(-z+.21,z-.21,j/6);
        b.box(side*(x-.166),edge-.213,zz,.255,.087,.089,ink.oak);
        b.box(side*(x-.046),edge-.21,zz,.024,.081,.09,ink.cedar);
      }
    }
  }
  if(s.stack){
    const {center:c,size:v}=s.stack,cap=c.y+v.y/2;
    b.part("hearth-cap");
    b.box(c.x,cap-.097,c.z,v.x+.048,.049,v.z+.046,ink.smoke);
    b.box(c.x,cap-.006,c.z,v.x+.115,.075,v.z+.116,ink.cool,true);
    b.box(c.x,cap+.039,c.z,v.x+.051,.033,v.z+.051,ink.stone,true);
    b.box(c.x,cap+.055,c.z,v.x*.73,.013,v.z*.65,ink.under);
    if(near){
      for(const a of signs)for(const n of signs){
        b.box(c.x+a*(v.x*.5-.028),cap-.065,c.z+n*(v.z*.5+.017),.056,.138,.025,ink.copper);
      }
      b.box(c.x,cap-.393,c.z,v.x+.025,.038,v.z+.024,ink.smoke);
    }
  }
  if(s.annex){
    const {start,end,zMin,zMax}=s.annex;
    b.part("lean-to");
    b.box(end.x-.036,end.y-.074,(zMax+zMin)/2,.08,.11,zMax-zMin,ink.heart);
    b.box(end.x-.001,end.y-.081,(zMax+zMin)/2,.026,.024,zMax-zMin,ink.copper);
    for(const t of [zMin,zMax])b.post(p(start.x,start.y-.028,t),p(end.x,end.y-.028,t),.112,.076,ink.slate);
    const count=near?11:5;
    for(let i=0;i<count;i++){
      const t=T.MathUtils.lerp(zMin+.077,zMax-.077,i/(count-1));
      b.rod(p(start.x,start.y,t),p(end.x,end.y,t),.034,ink.tile,near?5:3);
    }
  }
}
