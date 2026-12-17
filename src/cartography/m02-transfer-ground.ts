import type {GroundProbe} from "../../studio/forge/m02-earthwork";
import type {forgeTransferCivils} from "../../studio/forge/m02-transfer-civils";
/** Bake the same integer metre samples consumed by the render mesh and streaming Physics.
 * Protection tests (including S4) execute before install so a query cannot recurse into itself. */
export function privateTransferGround(works:ReturnType<typeof forgeTransferCivils>,protectedPoint:(x:number,z:number)=>boolean){
 const {a,b,c,d}=works.bounds;
 return (base:GroundProbe):GroundProbe=>{
   const saved=new Map<string,number>();
   for(let x=a;x<=b;x++)for(let z=c;z<=d;z++){
     if(protectedPoint(x,z))continue;
     const y=base(x,z),w=works.ground(x,z);
     if(!Number.isFinite(w)||w>y+1e-7||y-w>1.75)throw Error("transfer: invalid private terrain sample");
     if(w<y-1e-7)saved.set(x+","+z,w);
   }
   return (x,z)=>saved.get(x+","+z)??base(x,z);
 };
}
