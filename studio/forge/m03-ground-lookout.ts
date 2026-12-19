/** A low, floor-founded lookout, with an open landward entry and post-and-rail
 * protection on the opposite side. Resolver must use the actual world floor. */
type V3=readonly [number,number,number];
type Probe=(x:number,z:number)=>{y:number;wet:boolean;clearM:number}|null;
type Part={center:V3;size:V3;kind:'stone'|'deck'|'post'|'rail'};
export function planGroundLookout(center:V3,probe:Probe):readonly Part[] {
 const [x,y,z]=center;
 if(!center.every(Number.isFinite))throw Error('invalid lookout origin');
 // Admit the entire footprint, its entrance, and the space above it.
 for(let i=-4;i<=4;i++)for(let j=-3;j<=5;j++){
  const hit=probe(x+i*.25,z+j*.25);
  if(!hit||!Number.isFinite(hit.y)||!Number.isFinite(hit.clearM)||hit.wet||Math.abs(hit.y-y)>.045||hit.clearM<2.05)
   throw Error('lookout requires continuous, dry, accessible bearing floor');
 }
 const p=(dx:number,dy:number,dz:number,w:number,h:number,d:number,kind:Part['kind']):Part=>({center:[x+dx,y+dy,z+dz],size:[w,h,d],kind});
 return [
  p(0,.008,0,2,.104,1.50,'stone'),
  p(0,.071,0,1.94,.024,1.44,'deck'),
  ...[-.88,0,.88].map(dx=>p(dx,.56,-.65,.12,.96,.13,'post')),
  p(0,.92,-.65,1.90,.13,.10,'rail'),p(0,.56,-.65,1.90,.10,.08,'rail'),
 ];
}
