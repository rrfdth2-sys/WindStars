import type {RailLine} from "./rail-line";
type Lane=RailLine["routes"]["main"];
/** Three measured samplers, one arc-length owner. The old interval is only
 * translated in scalar coordinates; its endpoints and all closed-world
 * station poses remain those of the original native through service. */
export function composeM02ConstructionPockets(old:Lane,west:Lane,westM:number,east:Lane):Lane{
 if(!Number.isFinite(westM)||westM<1.7||Math.abs(west.lengthM-(westM+old.lengthM))>1e-8||
   east.lengthM<=old.lengthM+1.7||east.berthM<=old.lengthM||east.berthM>=east.lengthM)
   throw Error("M02 two construction pockets require independent opposite terminated extensions");
 const o=old.at(0).position,a=west.at(westM).position,e=old.at(old.lengthM).position,b=east.at(old.lengthM).position;
 if(o.some((v,i)=>v!==a[i])||e.some((v,i)=>v!==b[i]))throw Error("M02 two-end offset changed original steel");
 const oldEndM=westM+old.lengthM;
 return {...old,lengthM:westM+east.lengthM,berthM:westM+east.berthM,
   at:s=>s<westM?west.at(s):s<=oldEndM?old.at(s-westM):east.at(s-westM)};
}
