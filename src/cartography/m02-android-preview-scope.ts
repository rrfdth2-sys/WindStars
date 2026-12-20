// Build-time-only developer preview. Bounds cover the two distinct measured
// operating areas, not a rail seam or new terrain. No URL activates this policy.
export const androidPreviewScope=import.meta.env.VITE_WS_ANDROID_RAIL_PREVIEW as ""|"yard"|"shaft"|undefined;
type XYZ={x:number;y:number;z:number};
// Yard: real original dry deck and stored/arriving stock. Tide: both ports,
// lower platform, and measured upper fixed-rail witness. Y is feet elevation.
const limits={
 yard:{x:[-78,-53],y:[27,35],z:[-226,-185]},
 shaft:{x:[-102,-87],y:[-28,37],z:[-202,-156]},
} as const;
export const previewContains=(p:XYZ)=>{
 if(!androidPreviewScope)return true;
 const lim=limits[androidPreviewScope];
 return (["x","y","z"] as const).every(a=>Number.isFinite(p[a])&&p[a]>=lim[a][0]&&p[a]<=lim[a][1]);
};
// Reject the out-of-zone component of a proposed full Rapier movement.
// Do not change the pose, inject a recovery point or grant route custody.
export function previewFootDelta(p:XYZ,d:XYZ,vel:XYZ){
 if(!androidPreviewScope)return false;
 const lim=limits[androidPreviewScope];
 let blocked=false;
 for(const a of ["x","y","z"] as const){
   const end=p[a]+d[a];
   if(!Number.isFinite(end)||end<lim[a][0]||end>lim[a][1]){d[a]=0;vel[a]=0;blocked=true;}
 }
 return blocked;
}
