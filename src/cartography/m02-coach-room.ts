/** Local occupied cabin coordinates. Stock vehicle dynamics and route
 * authority remain with the outside vehicle host. */
export const COACH_ROOM = Object.freeze({lengthScale:1.23,widthScale:1.42,heightScale:1.30,doorHalfM:1.2496,
 lengthM:5.412,widthM:2.4992,aisleHalfM:.19,walkEndM:2.26,insideWallM:1.16,floorY:.779,ceilY:3.00});
export type CoachCamera = "inside-first"|"inside-third"|"outside-third";
export type CabinPoint = readonly [number,number,number];
const clamp=(x:number,a:number,b:number)=>Math.max(a,Math.min(b,x));
export function coachCameraPoint(mode:CoachCamera,feet:CabinPoint,behind:CabinPoint,seated:boolean):CabinPoint{
 const c=COACH_ROOM;
 if(mode==="outside-third")return [-c.lengthM*.49,3.12,4.85];
 const third=mode==="inside-third",r=third?1.28:0;
 return [clamp(feet[0]+behind[0]*r,-c.walkEndM,c.walkEndM),
  clamp(feet[1]+(seated?1.10:1.52)+(third?.15:0)+behind[1]*r,c.floorY+.60,c.ceilY-.19),
  clamp(feet[2]+behind[2]*r,-c.insideWallM+.21,c.insideWallM-.21)];
}
export function makeCoachRoom(){
 const c=COACH_ROOM,modes:CoachCamera[]=["inside-first","inside-third","outside-third"];
 let state:"outside"|"aisle"|"seat"|"rising"="outside",view=0,x=0,z=0,denied=false,scenic=false;
 function begin(){state="aisle";view=0;x=0;z=0;denied=false;scenic=false;}
 function leave(){state="outside";view=0;denied=false;scenic=false;}
 function move(a:number,b:number,dt:number){
  if(state!=="aisle"||!Number.isFinite(a+b+dt)||dt<=0||dt>1/30)return false;
  const over=Math.max(1,Math.hypot(a,b)),nx=clamp(x+a/over*dt*2,-c.walkEndM,c.walkEndM),nz=clamp(z+b/over*dt*2,-c.aisleHalfM,c.aisleHalfM);
  const moving=Math.abs(nx-x)+Math.abs(nz-z)>1e-5;x=nx;z=nz;return moving;
 }
 function toggleSeat(){
  if(state==="seat"){scenic=false;z=0;state="rising";return true;}
  if(state!=="aisle")return false;
  const row=x<0?-1.38:1.38;
  if(Math.abs(row-x)>.44){denied=true;return false;}
  x=row;z=z<0?-.81:.81;state="seat";denied=false;return true;
 }
 function settled(){if(state==="rising")state="aisle";}
 function windowSide(){return state==="seat"&&Math.abs(z)>=.75?(z>0?1:-1):null;}
 function toggleScenic(){
  if(!windowSide())return false;
  if(!scenic&&modes[view]==="outside-third")view=0;
  scenic=!scenic;return true;
 }
 return {begin,leave,move,toggleSeat,settled,windowSide,toggleScenic,scenic:()=>scenic,view:()=>scenic?"outside-third":modes[view],
  cycleCamera:()=>{if(!scenic)view=(view+1)%modes.length;return scenic?"outside-third":modes[view];},
  target:():CabinPoint=>[x,c.floorY,z],state:()=>state,seatDenied:()=>denied};
}
