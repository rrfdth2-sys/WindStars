import { cellAt } from "./cells";
import { waters } from "./water/map";
type Cell=NonNullable<ReturnType<typeof cellAt>>;
export type TidalFinish={
 profile:"tide-joint-laminated";
 bounds:[number,number,number,number]; // minX,maxX,minZ,maxZ
 strength:number;
};
const smooth=(t:number)=>{const u=Math.min(1,Math.max(0,t));return u*u*(3-2*u);};
const regions=new Set(["dry-descent","tide-hall"]);
export function checkTidalFinish(a:unknown):asserts a is TidalFinish{
 const v=a as TidalFinish;
 if(!v||Object.keys(v).length!==3||v.profile!=="tide-joint-laminated"||
    !Array.isArray(v.bounds)||v.bounds.length!==4||v.bounds.some(x=>!Number.isInteger(x))||
    !Number.isFinite(v.strength)||v.strength<.6||v.strength>1)
  throw Error("潮汐旧岩面的参数格式无效");
 const [x0,x1,z0,z1]=v.bounds;
 if(x0< -113||x1> -73||x1-x0<8||z0< -211||z1> -187||z1-z0<8)
  throw Error("只允许审过的沉星/潮汐旱接缝旧岩范围");
}
export function tidalFinish(plan:TidalFinish){
 checkTidalFinish(plan);
 const [x0,x1,z0,z1]=plan.bounds;
 const dry=new WeakMap<Cell,boolean>();
 function eligible(c:Cell){
   let ok=dry.get(c);
   if(ok===undefined){
     ok=regions.has(c.id)&&c.layer==="L-2"&&!c.open&&!c.shaft&&!c.exit;
     if(ok){
       const x=c.x+.5,z=c.z+.5,floor=c.floor(x,z);
       ok=[.05,.62,1.54].every(h=>!waters.sample({x,y:floor+h,z},0,.035));
     }
     dry.set(c,ok);
   }
   return ok;
 }
 return (c:Cell,[x,y,z]:number[],rockWall=false)=>{
   if(!eligible(c))return 0;
   const edge=Math.min(x-x0,x1-x,z-z0,z1-z);
   // Only vertex attributes on the original side/roof geometry. The
   // protected floor, water envelope and solver coordinates do not move.
   const up=smooth((y-c.floor(x,z)-.065)/.63);
   // A wall's bottom vertices are separate from the ground's vertices.
   // Its old blue bands should not survive all the way up a tall quad.
   return plan.strength*smooth(edge/1.42)*(rockWall ? .77+.23*up : up);
 };
}
