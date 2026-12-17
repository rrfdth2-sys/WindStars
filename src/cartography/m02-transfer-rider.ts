/** Shared player slot for the private rail transfer. The two rail drivers keep
 * independent physics but only this slot may attach/release the game avatar. */
export type RiderPose=readonly [number,number,number];
type RiderSample={position:RiderPose;grounded:boolean;mode:"walk"|"ride";seat:string|null};
type StopProof={vehicle:string;tick:number;v:number;brake:boolean;locked:boolean;plate:boolean;occupiedBy:string|null;door:RiderPose;exit:RiderPose};
export type TransferRiderPort={
 actor:()=>RiderSample;tick:()=>number;
 berth:(id:string)=>StopProof|null;
 capsuleClear:(a:RiderPose,b:RiderPose)=>boolean;
 floorProved:(p:RiderPose)=>boolean;
 /** Inherit the host seatedPhysics/releasePhysics callbacks; success must have independent actor readback. */
 attach:(id:string)=>void;release:(id:string,p:RiderPose)=>void;
};
const dist=(a:RiderPose,b:RiderPose)=>Math.hypot(...a.map((v,i)=>v-b[i]));
export function makeTransferRider(port:TransferRiderPort,vehicles:readonly [string,string]){
 if(!vehicles[0]||!vehicles[1]||vehicles[0]===vehicles[1])throw Error("transfer rider: duplicate vehicle");
 let owner:string|null=null,fault=false,nonce=0;
 let ticket:{token:number;action:"board"|"dismount";vehicle:string;tick:number}|null=null;
 let stepping=false;
 const verified=(vehicle:string)=>{
   const a=port.berth(vehicle);return a&&a.vehicle===vehicle&&Number.isSafeInteger(a.tick)&&a.tick===port.tick()&&
   a.v===0&&a.brake===true&&a.locked===true&&a.plate===true&&(a.occupiedBy===null||a.occupiedBy===vehicle)&&
   [...a.door,...a.exit].every(Number.isFinite)?a:null;
 };
 function request(action:"board"|"dismount",vehicle:string){
   if(fault||stepping||!vehicles.includes(vehicle)||(action==="board"?owner!==null:owner!==vehicle)||!verified(vehicle))return null;
   const actor=port.actor();
   if(action==="board"?actor.mode!=="walk"||actor.seat!==null||actor.grounded!==true:
     actor.mode!=="ride"||actor.seat!==vehicle)return null;
   ticket={token:++nonce,action,vehicle,tick:port.tick()};
   return {...ticket};
 }
 function confirm(token:number){
   const p=ticket;if(!p||p.token!==token||fault||stepping)return false;
   ticket=null;
   const a=verified(p.vehicle),actor=port.actor();
   if(!a||port.tick()<p.tick||port.tick()-p.tick>600)return false;
   stepping=true;
   try{
     if(p.action==="board"){
       if(owner!==null||actor.mode!=="walk"||actor.seat!==null||actor.grounded!==true||
         dist(actor.position,a.door)>.36||!port.floorProved(actor.position)||!port.capsuleClear(actor.position,a.door))return false;
       port.attach(p.vehicle);
       const after=port.actor();
       if(after.mode!=="ride"||after.seat!==p.vehicle){fault=true;return false;}
       owner=p.vehicle;
     }else{
       if(owner!==p.vehicle||actor.mode!=="ride"||actor.seat!==p.vehicle||
         !port.floorProved(a.exit)||!port.capsuleClear(a.door,a.exit))return false;
       port.release(p.vehicle,a.exit);
       const after=port.actor();
       if(after.mode!=="walk"||after.seat!==null||dist(after.position,a.exit)>.025){fault=true;return false;}
       owner=null;
     }
     return true;
   }catch{fault=true;return false;}finally{stepping=false;}
 }
 return {request,confirm,cancel:()=>{ticket=null;},canDrive:(vehicle:string)=>!fault&&!stepping&&owner===vehicle&&port.actor().seat===vehicle&&port.actor().mode==="ride",
   owner:()=>owner,fault:()=>fault,mayCheckpoint:()=>!fault&&!stepping&&owner===null&&port.actor().mode==="walk"&&port.actor().seat===null};
}
