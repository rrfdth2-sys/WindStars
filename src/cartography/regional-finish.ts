// Mineral surface pattern for a geological survey. Only marked triangles;
// all other shafts, walls, floors, fixed woodwork, water and lamp shader paths
// are the host material. Coordinates use the runtime's original metre scale.
export const regionalFinish=/* glsl */`
varying vec3 surveyMark;
float rockHash3(vec3 p){
 p=fract(p*.12187);p+=dot(p,p.zxy+19.21);return fract((p.x+p.z)*p.y);
}
float rockNoise3(vec3 p){
 vec3 i=floor(p),f=smoothstep(0.,1.,fract(p));
 vec2 a=vec2(mix(rockHash3(i),rockHash3(i+vec3(1,0,0)),f.x),mix(rockHash3(i+vec3(0,1,0)),rockHash3(i+vec3(1,1,0)),f.x));
 vec2 b=vec2(mix(rockHash3(i+vec3(0,0,1)),rockHash3(i+vec3(1,0,1)),f.x),mix(rockHash3(i+vec3(0,1,1)),rockHash3(i+vec3(1,1,1)),f.x));
 return mix(mix(a.x,a.y,f.y),mix(b.x,b.y,f.y),f.z);
}
vec3 stoneSurvey(vec3 col,vec3 p,float amount,float kind,float waterline,float tidal){
 float tid=smoothstep(.025,.90,tidal);
 tid*=1.-smoothstep(.25,.81,amount);
 amount=max(amount,tidal*.99);
 if(amount<.004)return col;
 vec3 px=dFdx(p),py=dFdy(p),n=normalize(cross(px,py));
 if(dot(n,cameraPosition-p)<0.)n=-n;
 float vault=1.-smoothstep(.4,.85,abs(kind-2.));
 float karst=1.-smoothstep(.42,.86,abs(kind-3.));
 vault*=1.-tid*.91;
 karst=max(karst,tid*.58);
 float erosion=step(3.5,kind)*(1.-tid);
 float wide=rockNoise3(p*vec3(.54,.65,.50));
 float medium=rockNoise3(p*vec3(1.71,1.40,1.32)+wide*.7);
 float pebble=rockNoise3(p*vec3(5.05,5.17,5.71));
 float bedding=fract(p.y*.79+p.x*.13-p.z*.27+wide*(.93+.64*karst)+medium*.18);
 if(tid>.001)bedding=mix(bedding,fract(p.y*1.15+.12*p.x-.19*p.z+.60*wide+.17*medium),tid);
 float seam=1.-smoothstep(.029,.155,abs(.54-bedding)+.042*(medium-.52));
 float laminate=smoothstep(.17,.76,bedding);
 // Different long/short masonry blocks wrap over vault and wall; explicit
 // stone normals preserve silhouettes at the hand-cut vault ribs.
 vec2 uv=p.xz+p.y*vec2(.53,1.16);
 float tier=floor(uv.y*1.36+medium*.16);
 float u=fract(uv.x*.82+mod(tier,2.)*.50+medium*.15);
 float v=fract(uv.y*1.36+medium*.16);
 float mortar=smoothstep(.013,.10,min(min(u,1.-u),min(v,1.-v)));
 float block=rockHash3(vec3(floor(uv.x*.82+mod(tier,2.)*.50),tier,5.9));
 float watercut=1.-smoothstep(.096,.74,abs((p.y-waterline)-.20+.25*wide));
 float sediment=fract(p.y*1.14+.05*p.z+wide*.38);
 float shade=mix(1.-.43*seam,.54+.46*mortar,vault);
 shade*=mix(1.,.74+.24*smoothstep(.07,.83,sediment)+.31*watercut,erosion);
 float h=wide*.50+medium*.19+pebble*.06+mix(.21*laminate-.07*seam,.17*mortar+.12*block,vault);
 vec3 a=cross(py,n),b=cross(n,px);
 float det=dot(a,px);
 vec3 normals=normalize(n-(a*dFdx(h)+b*dFdy(h))*sign(det)/max(.00002,abs(det))*.89);
 vec3 dark=mix(mix(vec3(.057,.056,.076),vec3(.047,.099,.110),vault),vec3(.044,.091,.073),karst);
 vec3 stone=mix(mix(vec3(.245,.234,.206),vec3(.238,.271,.245),vault),vec3(.216,.293,.230),karst);
 vec3 quartz=mix(mix(vec3(.39,.26,.15),vec3(.22,.38,.36),vault),vec3(.48,.57,.37),karst);
 float mainLight=.78+.34*dot(normals,normalize(vec3(.46,-.72,.30)));
 float rim=.80+.25*dot(normals,normalize(vec3(-.66,-.35,-.77)));
 float mixed=vault*block*.24+wide*.39+medium*.26+pebble*.09;
 dark=mix(dark,vec3(.027,.075,.112),erosion);
 stone=mix(stone,vec3(.175,.35,.397),erosion);
 quartz=mix(quartz,vec3(.43,.48,.31),erosion);
 // Chalk and silt wrap the original old wall without extending the
 // adjacent masonry grid. Local amber/teal illumination is unchanged.
 dark=mix(dark,vec3(.042,.063,.080),tid);
 stone=mix(stone,vec3(.211,.264,.288),tid);
 quartz=mix(quartz,vec3(.349,.397,.369),tid);
 if(tid>.001){
   float joints=1.-smoothstep(.011,.048,abs(.43-fract(p.z*.33+p.x*.48+.54*wide+.17*p.y)));
   shade*=1.-tid*joints*.19;
 }
 vec3 lit=mix(dark,stone,.16+.87*smoothstep(.13,.86,mixed))*shade*mainLight*rim;
 lit+=quartz*((1.-seam)*smoothstep(.63,.94,medium)*.09);
 lit+=erosion*watercut*vec3(.043,.045,.016);
 return mix(col,lit,amount*mix(mix(.88,.96,tid),.58+.16*smoothstep(-1.3,.9,p.y-waterline),erosion));
}
`;
