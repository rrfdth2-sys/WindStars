// Exact echo-run visible shell only; no new rock or colliders. The shader
// reads the registered waterline; laminae are color/lighting, not geometry.
export const echoRockFinish = `
vec3 echoErodedFace(vec3 col, vec3 p, vec3 normal, float waterline, float eligible) {
  float endFade=smoothstep(-80.5,-77.7,p.x)*(1.-smoothstep(-68.1,-65.9,p.x));
  float mask=clamp(eligible*endFade,0.,1.);
  if(mask<.002)return col;
  float floorToWater=p.y-waterline;
  // Interleave broad discontinuous sediment, fine beds and oblique breaks.
  float shelves=sin(.78*p.z+.38*p.x+1.25*sin(.26*p.x-.31*p.z));
  float cut=sin(3.1*p.x+.91*p.z+cos(2.28*p.z))*.28;
  float layer=floorToWater*2.65+.42*shelves+cut;
  float band=fract(layer);
  float ledge=smoothstep(.58,.87,band)*(1.-smoothstep(.91,.99,band));
  float seam=1.-smoothstep(.016,.102,min(band,1.-band));
  float weather=smoothstep(-.38,.72,shelves+.22*sin(2.7*p.z-p.x));
  float broad=.5+.5*sin(p.z*.79+p.x*.66+1.3*sin(p.y*1.72));
  float wall=1.-smoothstep(.42,.8,abs(normal.y));
  float damp=(1.-smoothstep(-.44,.92,floorToWater))*.67;
  float waterScar=(1.-smoothstep(.065,.54,abs(floorToWater+.06+.13*shelves)))*wall;
  float wrinkle=.5+.5*sin(11.2*p.x+12.3*p.z+9.2*p.y+1.37*sin(13.1*p.z));
  vec3 mineral=mix(vec3(.058,.067,.084),vec3(.143,.119,.094),.29+.58*broad);
  mineral=mix(mineral,vec3(.039,.076,.074),.82*damp);
  mineral*=.69+.18*wrinkle+.34*weather-.35*seam*weather;
  mineral+=ledge*weather*wall*vec3(.056,.047,.033);
  mineral*=1.-.24*waterScar*(.5+.5*broad);
  // Keep existing low-level water caustics and lighting, without a new glow.
  return mix(col,mineral,.72*mask);
}`;
