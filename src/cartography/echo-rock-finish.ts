// Exact echo-run visible shell only; no new rock or colliders.
export const echoRockFinish = `
float echoHash(vec2 p) {
  vec3 k=fract(vec3(p.xyx)*.1031);
  k+=dot(k,k.yzx+33.33);
  return fract((k.x+k.y)*k.z);
}
float echoGrain(vec2 p) {
  vec2 a=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(echoHash(a),echoHash(a+vec2(1.,0.)),f.x),
    mix(echoHash(a+vec2(0.,1.)),echoHash(a+vec2(1.,1.)),f.x),f.y);
}
vec3 echoErodedFace(vec3 col, vec3 p, vec3 normal, float waterline, float eligible) {
  // Old cut and the blue-lit courtyard are different face owners. Feather on
  // continuous world coordinates rather than a different pattern per cell.
  float ends=smoothstep(-81.,-76.8,p.x)*(1.-smoothstep(-73.2,-65.9,p.x));
  float crossFade=smoothstep(-177.82,-176.97,p.z)*(1.-smoothstep(-173.03,-172.2,p.z));
  float mask=clamp(eligible*ends*crossFade,0.,1.);
  if(mask<.002)return col;
  float wall=1.-smoothstep(.45,.82,abs(normal.y));
  float above=p.y-waterline;
  float along=dot(p.xz,vec2(.92,.39)), across=dot(p.xz,vec2(-.39,.92));
  float patches=echoGrain(vec2(along*.38+1.36,above*.47+across*.28));
  float drag=echoGrain(vec2(along*.82,above*1.15+across*.56));
  // Short bands appear in patches and tilt independently; no continuous waves.
  float layer=1.93*above+.12*along+.89*patches+.48*drag;
  float which=floor(layer), t=fract(layer), grit=echoHash(vec2(which,floor(along*.53)));
  float bandMask=smoothstep(.41,.77,echoGrain(vec2(along*.58+which*.53,across*.64+which*.88)));
  float seam=(1.-smoothstep(.016,.12,min(t,1.-t)))*bandMask*wall;
  float flakes=smoothstep(.49+.18*grit,.82+.13*grit,t)*(1.-smoothstep(.82,.98,t))*bandMask*wall;
  float fine=echoGrain(vec2(along*11.3+.44*across,above*9.83+across*2.7));
  float damp=1.-smoothstep(-.38,.81,above);
  float highWater=(1.-smoothstep(.055,.49,abs(above+.08+(drag-.5)*.28)))*wall;
  vec3 dry=mix(vec3(.059,.072,.095),vec3(.135,.103,.087),smoothstep(.27,.8,patches));
  vec3 salt=mix(dry,vec3(.035,.081,.084),.62*damp);
  salt*=.81+.19*fine+.17*drag-.19*seam;
  salt+=flakes*vec3(.054,.040,.027);
  salt*=1.-highWater*(.07+.09*patches);
  // Do not turn the entire ceiling grey. Keep the original cave light and
  // break the secondary finish into muted deposits of varying intensity.
  return mix(col,salt,mask*(.28+.34*patches)*mix(.63,1.,wall));
}`;
