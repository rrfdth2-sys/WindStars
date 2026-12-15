// Terrain-only material data, baked once into the existing mesh vertices.
// The blue-grey stone atlas and dust are shared with the normal scenery.
type Ground = (x: number, z: number) => number;
type Line = (x: number) => number;
const unit=(x:number)=>Math.min(1,Math.max(0,x));
const smooth=(x:number)=>{ const t=unit(x); return t*t*(3-2*t); };
export const inRavinePaint=(x:number,z:number)=>x>125&&x<282&&z>-45&&z<71;
export function ravineGeology(
  x: number, y: number, z: number, ground: Ground, channel: Line, road: (x:number,z:number)=>number,
): [number, number] {
  if (!inRavinePaint(x,z) || y < 1.28 || road(x,z) < 2.2) return [0,0];
  const bank=Math.abs(z-channel(x));
  if(bank<5.6 || bank>38) return [0,0];
  const region=smooth((x-125)/9)*smooth((282-x)/12)*
    smooth((bank-5.6)/4.4)*smooth((38-bank)/8.5)*smooth((y-1.28)/2.4);
  const west=ground(x-1.4,z),east=ground(x+1.4,z),
    north=ground(x,z-1.4),south=ground(x,z+1.4);
  const rise=Math.hypot(east-west,south-north)/2.8;
  const cup=(west+east+north+south)*.25-y;
  // Hard projecting rock, warm infill in actual concavities, and gently
  // resting chips at the toe. No blanket paint of level soil or crest grass.
  const slope=smooth((rise-.47)/.85);
  const settled=smooth((cup+.03)/.68)*(1-smooth((rise-1.8)/1.5));
  const toe=smooth((rise-.31)/.48)*smooth((1.75-rise)/.89)*
    smooth((14.0-y)/9)*smooth((18-bank)/5);
  const cover=Math.max(slope,.72*settled*toe,.63*toe)*region;
  const sediment=unit(.72*settled+.71*toe);
  return [Math.round(cover*255),Math.round(sediment*255)];
}
