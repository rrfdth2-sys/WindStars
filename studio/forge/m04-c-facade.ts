import * as T from "three";
import {Parts,point as p,paint as ink,X,Y,Z,type P} from "./m04-c-joinery";
import {roofHeight,seal,type Form} from "./m04-c-roof";

const signs=[-1,1];
function framing(b:Parts,s:Form,near:boolean){
  const {halfW:w,halfD:d,plate:y,floor:f}=s;
  for(const n of signs){
    const z=n*(d+.032);
    b.part(n>0?"entry-frame":"garden-frame");
    if(s.stone)b.box(0,y-.067,z,2*w+.07,.176,.111,ink.heart);
    b.box(0,y-.008,n*(d+.087),2*w+.08,.026,.025,ink.cedar);
    for(const a of signs){
      // The original outer corners already carry the actual roof loads.
      // A jacket rises from the real plinth with a projecting bracket head.
      const x=a*(w-.086);
      if(s.stone)b.box(x,(y+f-.10)*.5,n*(d+.023),.173,y-f-.09,.104,ink.oak);
      b.box(a*(w+.023),(y+f-.10)*.5,n*(d-.082),.103,y-f-.09,.167,ink.heart);
      b.box(x,y-.202,z,.286,.134,.164,ink.heart);
      if(near){
        b.box(x,f+.114,n*(d+.036),.191,.228,.089,ink.cool);
        b.box(x,f+.236,n*(d+.052),.191,.03,.068,ink.copper);
        b.box(x,y-.136,n*(d+.072),.27,.038,.1,ink.copper);
        b.box(x,y-.26,n*(d+.073),.206,.081,.09,ink.cedar);
        b.post(p(x,y-.345,n*(d+.042)),p(x,y-.102,n*(s.roofZ-.095)),.095,.081,ink.oak);
        b.box(x,y-.058,n*(s.roofZ-.113),.157,.11,.229,ink.heart);
        b.box(x,y-.06,n*(s.roofZ-.019),.103,.058,.08,ink.copper);
      }
    }
    // Open gable truss against the existing triangular panel. Faceted
    // infill fits the authored slope, including the shallower farm roof.
    b.part(n>0?"entry-truss":"garden-truss");
    const depth=n*(d+.052),peak=roofHeight(s,0)-.158,rise=peak-y;
    b.box(0,y+rise*.5,depth,.127,rise+.052,.09,ink.heart);
    for(const a of signs){
      const foot=w-.057;
      b.post(p(a*foot,y+.018,z),p(.015*a,peak-.018,z),.112,.105,ink.oak);
      b.post(p(a*(w-.195),y+.011,depth),p(.025*a,y+rise*.715,depth),.089,.097,ink.oak);
      b.box(a*w*.50,y+rise*.203,z,.083,rise*.43,.071,ink.heart);
      if(near){
        for(const t of [.23,.73]){
          b.box(a*w*t,y+rise*(1-t)*.47,n*(d+.017),.054,rise*(1-t)*.953,.057,ink.cedar);
        }
        for(const t of [.32,.66]){
          b.box(a*w*t,y-.064,n*(d+.094),.113,.128,.113,ink.heart);
          b.box(a*w*t,y-.064,n*(d+.154),.066,.078,.014,ink.copper);
        }
      }
    }
    const normal=Z.clone().multiplyScalar(n);
    const r=Math.min(.34,rise*.226),k=y+.43*rise;
    b.box(0,k,n*(d+.096),r*1.36,r*1.36,.081,ink.heart);
    if(near&&n>0){
      // Slim spreading slats read as a fan from the west path.
      for(const side of signs)for(let i=1;i<=4;i++){
        const angle=T.MathUtils.degToRad(16*i);
        const at=(v:number)=>p(side*Math.sin(angle)*r*v,k+Math.cos(angle)*r*v,n*(d+.075));
        b.post(at(.24),at(1.55),.034,.041,i%2?ink.copper:ink.cedar,undefined,1.4);
      }
    }
    seal(b,p(0,k,n*(d+.138)),normal,r,s.mark,near);
    // Broad sill rails never span the moving or boarded door.
    const ledge=s.stone?f+.52:f+.733;
    b.box(n*(w+.021),ledge,0,.067,.085,2*d-.13,ink.heart);
    if(n<0)b.box(0,ledge,-d-.021,w*2-.13,.086,.067,ink.heart);
    else for(const a of signs){
      const end=s.doorX+a*(s.doorW*.5+.083);
      b.box((a*(w-.073)+end)/2,ledge,d+.021,Math.abs(a*(w-.073)-end),.086,.067,ink.heart);
    }
    if(!near||s.annex&&n>0)continue;
    // Side wall battens and tapered ties remain inside the stone base plan.
    for(const side of signs){
      const at=side*d*.615;
      b.box(n*(w+.022),(f+y)*.5,at,.065,y-f,.11,ink.oak);
      b.post(p(n*(w+.035),y-.64,at),p(n*(w+.035),y-.147,at+side*.485),.075,.07,ink.oak,undefined,1,X);
      b.box(n*(w+.035),y-.172,at,.092,.11,.275,ink.cedar);
    }
    b.box(n*(w+.033),f+.094,0,.072,.146,2*d-.2,ink.oak);
    b.box(n*(w+.043),f+.17,0,.048,.032,2*d-.191,ink.cedar);
  }
}
function masonry(b:Parts,s:Form){
  if(!s.stone)return; // S317/S331/S347 already contain modelled masonry.
  const foundation=[ink.cool,ink.stone,ink.dust,0x817d72,0x958880,0x897f76];
  const h=.153;
  for(const [i,normal] of [Z,X,p(0,0,-1),p(-1,0,0)].entries()){
    b.part("plinth-"+i);
    const side=Y.clone().cross(normal),width=(i%2?s.halfD:s.halfW)+.076,depth=(i%2?s.halfW:s.halfD)+.078;
    for(let row=0;row<2;row++){
      // The hidden third course is below the lowest surveyed ground.
      const length=2*width/(i%2?7:9),offset=row%2?.5:0;
      const y=s.floor-.01-(row+.5)*h;
      for(let j=0;j<(i%2?7:9)+(row%2);j++){
        const x=Math.max(-width,-width+(j-offset)*length),end=Math.min(width,-width+(j+1-offset)*length);
        if(i===0&&x<s.doorX+.71&&end>s.doorX-.71)continue;
        const q=normal.clone().multiplyScalar(depth).addScaledVector(Y,y).addScaledVector(side,(x+end)*.5);
        const tint=(3*row+5*j+i+(j*j%7))%foundation.length;
        b.inset(q,normal,end-x-.008,h-.009,.008+.002*(j%3),foundation[tint],.012);
      }
    }
  }
}
function windowTrim(b:Parts,s:Form,near:boolean){
  for(const [i,{center,width:w,height:h,front:n}] of s.windows.entries()){
    b.part("lattice-"+i);
    const u=Y.clone().cross(n);
    const at=(x:number,y:number,z:number)=>center.clone().addScaledVector(n,z).addScaledVector(u,x).addScaledVector(Y,y);
    const rail=(x:number,y:number,z:number,x2:number,y2:number,t:number,d:number,c:number)=>
      b.post(at(x,y,z),at(x2,y2,z),t,d,c,undefined,1,n);
    // Keep the transparent source pane, jambs, transom and original muntins.
    // The new grid sits within the jamb depth, outboard of the old cross.
    if(near){
      for(const a of signs){
        rail(a*w*.25,-h*.51,.045,a*w*.25,h*.51,.023,.032,ink.oak);
        rail(-w*.515,a*h*.25,.05,w*.515,a*h*.25,.022,.031,ink.cedar);
        rail(0,a*h*.25,.071,w*.25,0,.018,.023,ink.copper);
        rail(0,a*h*.25,.071,-w*.25,0,.018,.023,ink.copper);
      }
      // A pair of bronze straps follows the existing exterior shutter boards.
      if(s.id==="cw-home")for(const a of signs)for(const y of [-.29,.29]){
        const dx=w/2+.086;
        rail(a*dx,y,.173,a*(dx+.309),y,.039,.018,ink.smoke);
        const tx=a*(dx+.26);
        b.face(ink.gold,[at(tx-.016,y,.183),at(tx,y-.016,.183),at(tx+.016,y,.183),at(tx,y+.016,.183)]);
      }
    }
    rail(-w*.5-.104,h*.5+.079,.148,w*.5+.104,h*.5+.079,.051,.061,ink.heart);
    rail(-w*.5-.091,h*.5+.101,.159,w*.5+.091,h*.5+.101,.017,.055,ink.copper);
    rail(-w*.5-.089,-h*.5-.03,.16,w*.5+.089,-h*.5-.03,.026,.039,ink.cedar);
  }
}

function entrance(b:Parts,s:Form,near:boolean){
  const {doorX:x,doorW:w,halfD:z,lintel:t,floor:f}=s;
  b.part("portal");
  for(const side of signs){
    const px=x+side*(w/2+.067);
    b.box(px,(f+t)/2,z+.031,.102,t-f,.069,ink.heart);
    if(near){
      b.box(px,f+.103,z+.032,.113,.206,.081,ink.cool);
      b.box(px,f+.222,z+.046,.109,.029,.066,ink.copper);
      b.box(px,t-.103,z+.044,.126,.088,.087,ink.cedar);
      b.box(px,t+.04,z+.072,.146,.129,.161,ink.oak);
    }
  }
  b.box(x,t+.073,z+.063,w+.44,.099,.149,ink.oak);
  b.box(x,t+.138,z+.087,w+.535,.057,.247,ink.slate);
  b.box(x,t+.128,z+.21,w+.54,.024,.018,ink.copper);
  const dy=Math.min(s.plate-.18,t+.295);
  b.box(x,dy,z+.055,.555,.194,.116,ink.indigo);
  if(near){
    for(const n of signs){
      b.box(x+n*.23,dy,z+.11,.022,.172,.024,ink.copper);
      b.box(x,dy+n*.076,z+.11,.47,.017,.028,ink.copper);
    }
    seal(b,p(x,dy,z+.115),Z,.088,s.mark,true);
  }
  // The lamp is a faceted paper shade with a visible bracket. It emits
  // no light and projects away from the opening on the share of solid wall.
  const lampX=x+(s.id==="cw-home"?1:-1)*(w*.5+.36);
  const top=Math.min(s.plate-.092,t+.296),cz=z+.23;
  b.part("paper-lamp");
  b.box(lampX,top,z+.122,.068,.064,.315,ink.heart);
  b.post(p(lampX,top-.18,z+.012),p(lampX,top-.019,cz),.038,.044,ink.oak);
  b.rod(p(lampX,top-.112,cz),p(lampX,top-.022,cz),.014,ink.smoke,5);
  const at=(dy:number)=>p(lampX,top+dy,cz);
  const n=near?8:5;
  b.rod(at(-.447),at(-.363),.091,ink.amber,n,.128);
  b.rod(at(-.363),at(-.198),.128,ink.light,n);
  b.rod(at(-.198),at(-.124),.128,ink.amber,n,.084);
  b.rod(at(-.138),at(-.087),.112,ink.indigo,n,.062);
  b.rod(at(-.476),at(-.434),.069,ink.heart,n,.103);
  if(near){
    for(let k=0;k<n;k++){
      const a=(2*k)*Math.PI/n,dir=p(Math.cos(a),0,Math.sin(a));
      b.rod(at(-.37).addScaledVector(dir,.127),at(-.19).addScaledVector(dir,.127),.005,ink.copper,4);
    }
    b.rod(at(-.511),at(-.463),.022,ink.sakura,6,.016);
    b.rod(at(-.588),at(-.499),.034,ink.jade,6,.012);
  }
}
// A short split cloth over the fixed boards and a cedar drying screen on
// the original S347 annex. No handles, open door silhouette or extra steps.
function storehouse(b:Parts,s:Form,near:boolean){
  const lean=s.annex;
  if(!lean)return;
  const x=s.doorX,z=s.halfD,t=s.lintel-.016;
  b.part("dyers-cloth");
  b.rod(p(x-.465,t,z+.124),p(x+.465,t,z+.124),.023,ink.heart,6);
  for(const sign of signs){
    b.box(x+sign*.432,t,z+.072,.05,.046,.145,ink.copper);
    const mid=x+sign*.19;
    // Folds lie outboard of the two solid battens already on the door.
    const vertex=(u:number,v:number)=>p(mid+u*.175,t-v*(sign<0?.469:.495)+.017*u*v,
      z+.126+.012*v+.021*Math.cos(Math.PI*u));
    for(let i=0;i<4;i++){
      const a=i*.5-1,c=a+.5;
      const shade=[.76,.98,1.09,.83][i];
      b.face(sign<0?ink.indigo:ink.jade,[vertex(a,1),vertex(c,1),vertex(c,0),vertex(a,0)],shade,.18);
      if(near){
        const lifted=(u:number,v:number)=>vertex(u,v).addScaledVector(Z,.003);
        b.face(ink.linen,[lifted(a,.94),lifted(c,.94),lifted(c,.904),lifted(a,.904)]);
        const wave=(u:number)=>.60-.23*(1-Math.abs(u));
        b.face(ink.sea,[lifted(a,wave(a)+.052),lifted(c,wave(c)+.052),lifted(c,wave(c)),lifted(a,wave(a))]);
      }
    }
    if(near){
      b.rod(p(mid,t-.12,z+.146),p(mid,t-.12,z+.155),.034,ink.gold,7);
      for(const u of [-.12,.12])b.box(mid+u,t-.002,z+.128,.052,.071,.054,ink.jade);
    }
  }
  const front=lean.zMax-.125,back=lean.zMin+.125,edge=lean.end.x-.125;
  const over=lean.end.y-.074,len=front-back,center=(front+back)*.5;
  b.part("annex-screen");
  for(const n of signs){
    const postZ=n>0?front-.065:back+.065;
    b.box(edge+.004,(s.floor+over)*.5,postZ,.092,over-s.floor,.14,ink.heart);
    b.box(edge+.018,s.floor+.11,postZ,.102,.225,.161,ink.cool);
    b.box(edge+.039,s.floor+.225,postZ,.069,.033,.147,ink.copper);
    b.box(edge+.021,over-.082,postZ,.105,.141,.199,ink.oak);
  }
  b.box(edge+.001,over-.056,center,.114,.124,len,ink.heart);
  b.box(edge+.018,s.floor+.29,center,.093,.113,len,ink.heart);
  b.box(edge+.021,over-.20,center,.071,.076,len-.11,ink.cedar);
  b.inset(p(edge+.001,1.50,center),X,len-.348,.815,.018,ink.bark,.022);
  const count=near?14:6;
  for(let i=0;i<count;i++){
    const at=back+.20+(len-.40)*(i+.5)/count;
    b.box(edge+.035,1.50,at,.058,.826,near?.054:.091,i%3===0?ink.cedar:ink.oak);
  }
  for(const n of signs){
    b.box(edge+.041,1.50+n*.416,center,.086,.072,len-.241,ink.heart);
    if(near)b.box(edge+.079,1.50+n*.407,center,.025,.017,len-.28,ink.copper);
  }
  b.part("annex-brackets");
  const left=s.halfW+.083,right=edge-.078;
  for(const n of signs){
    const face=n>0?front:back;
    b.box((left+right)/2,over-.04,face,(right-left)+.16,.134,.093,ink.heart);
    b.box(right,(s.floor+over)*.5,face,.13,over-s.floor,.101,ink.oak);
    if(near){
      b.post(p(left,over-.094,face+n*.023),p(right,over-.704,face+n*.023),.069,.076,ink.cedar);
      b.box((left+right)/2,.77,face,right-left,.084,.089,ink.heart);
      b.box(right,.51,face+n*.019,.148,.35,.107,ink.cool);
      b.box(right,.682,face+n*.061,.159,.045,.063,ink.copper);
    }
  }
}
export function facade(b:Parts,s:Form,near:boolean){
  framing(b,s,near);if(near)masonry(b,s);windowTrim(b,s,near);entrance(b,s,near);
  if(s.id==="cw-store")storehouse(b,s,near);
}
// Child of the existing rotating panel. No replacement latch, proxy, hinge,
// tick or interaction. Inset from the panel edges through the full sweep.
export function leafFinish(width:number,height:number,depth:number,mark:Form["mark"]){
  const b=new Parts("leaf"),z=depth*.5;
  b.part("board");
  const w=width-.062;
  for(let i=0;i<5;i++){
    const x=w*((i+.5)/5-.5);
    b.inset(p(x,0,z-.001),Z,w/5-.006,height-.083,.0045,i%2?ink.oak:ink.cedar,.005);
  }
  b.part("stiles");
  for(const n of signs){
    b.box(n*(width/2-.043),0,z+.004,.05,height-.061,.009,ink.heart);
    for(const k of [.218,.434]){
      b.box(0,n*height*k,z+.006,width-.063,k>.4?.068:.045,.008,ink.heart);
    }
    b.inset(p(0,n*height*.325,z+.005),Z,width-.16,height*.159,.006,ink.oak,.018);
    b.box(-width*.283,n*height*.327,z+.011,.27,.041,.005,ink.smoke);
    for(const dx of [.095,-.095])b.rod(p(-width*.283+dx,n*height*.327,z+.012),
      p(-width*.283+dx,n*height*.327,z+.015),.011,ink.gold,5);
  }
  b.part("inlay");
  b.inset(p(0,.172,z+.004),Z,.452,.43,.006,ink.heart,.016);
  // Shallow inlay keeps the original door handle proud of the finish.
  seal(b,p(0,.172,z+.011),Z,.155,mark,true);
  const geo=b.finish(),a=geo.getAttribute("position");
  for(let i=0;i<a.count;i++)if(a.getZ(i)>z+.01)a.setZ(i,z+.01+(a.getZ(i)-z-.01)*.13);
  geo.computeVertexNormals();geo.computeBoundingBox();geo.computeBoundingSphere();
  return geo;
}
