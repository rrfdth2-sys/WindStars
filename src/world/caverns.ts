import * as T from "three";
import { V, group, mesh, glow, cyl } from "../art";
import { mineX, poolY, sections, depthRegion, pool } from "./strata";
import type { Physics } from "../physics";

// Longitudinal section extruded into one continuous, two-sided mine shell.
// The opening begins *after* the S2 flower path. Units are metres.
export function caverns(scene:T.Scene, phys:Physics){
 const root=group(scene,mineX,0,0);
 const pos:number[]=[], idx:number[]=[], tones:number[]=[];
 const panel=(corners:number[][],color:number)=>{
   const i=pos.length/3;
   for(const point of corners){pos.push(...point);tones.push(...new T.Color(color).toArray())}
   idx.push(i,i+1,i+2,i,i+2,i+3);
 };
 const cap=(d:number)=>d<=56?5.6:d<=108?1:d<=142?-15:-15;
 for(let i=1;i<sections.length;i++){
   const [a,h,w]=sections[i-1],[b,k,v]=sections[i];
   const H=a<56?8.3:cap(a), K=a<56?8.3:cap(b);
   panel([[-w,h,-a],[w,h,-a],[v,k,-b],[-v,k,-b]],a>=142?0x37778a:0x697593);
   for(const s of [-1,1]){
     const corners=[[s*w,h,-a],[s*v,k,-b],[s*v,K,-b],[s*w,H,-a]];
     panel(s===1?corners:corners.reverse(),0x2d4063);
   }
   if(a>=56)panel([[-w,H,-a],[-v,K,-b],[v,K,-b],[w,H,-a]],0x25284b);
 }
 panel([[-3,5.6,-56],[3,5.6,-56],[3,8.3,-56],[-3,8.3,-56]],0x475772);
 panel([[-10,-26,-206],[10,-26,-206],[10,-15,-206],[-10,-15,-206]],0x30406a);
 phys.shell(pos,idx,mineX);
 const geometry=new T.BufferGeometry();
 geometry.setAttribute("position",new T.Float32BufferAttribute(pos,3));
 geometry.setAttribute("color",new T.Float32BufferAttribute(tones,3));
 geometry.setIndex(idx);geometry.computeVertexNormals();
 const clock={value:0};
 const stone=new T.ShaderMaterial({
   side:T.DoubleSide,vertexColors:true,uniforms:{clock},
   vertexShader:`varying vec3 at,tint;
   void main(){at=position;tint=color;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec3 at,tint;uniform float clock;
   void main(){
    vec3 n=normalize(cross(dFdx(at),dFdy(at)));
    float veins=sin(at.y*3.+sin(at.z*.7)+cos(at.x*.9)+.45*sin(at.z*2.5+at.x));
    float glow=.5+.5*sin(.7*at.z+at.x*.7);
    vec3 col=tint*(.46+.28*glow+.27*smoothstep(.28,.4,veins));
    col+=vec3(.025,.18,.22)*pow(glow,4.)*smoothstep(2.,7.,abs(at.x));
    float water=1.-smoothstep(-28.,-26.9,at.y);
    float caustic=abs(sin(at.x*3.+sin(at.z*2.+clock))+sin(at.z*3.7+cos(at.x+clock*.8)+at.y));
    col+=water*vec3(.04,.43,.53)*pow(1.-min(1.,caustic),7.);
    float haze=1.-exp(-.019*length(cameraPosition-(at+vec3(-144.,0.,0.))));
    gl_FragColor=vec4(mix(col,vec3(.035,.074,.16),haze),1.);
    #include <colorspace_fragment>
   }`
 });
 mesh(root,geometry,stone);
 const block=(x:number,y:number,z:number,w:number,h:number,d:number,c:number,solid=false)=>{
   const m=mesh(root,new T.BoxGeometry(w,h,d),c,x,y,z);
   if(solid)phys.box(x+mineX,y,z,w,h,d);return m;
 };
 const gold=0xeeb966, brass=0x9c6849, slate=0x364269;
 const lamp=new T.MeshBasicMaterial({color:0xffd793});
 const neon=new T.MeshBasicMaterial({color:0x91fbff});
 function arch(d:number,y:number,w:number,h:number,wood=false){
   for(const s of [-1,1]){
     const x=s*w;
     block(x,y+h/2,-d,.45,h,.62,wood?0x704239:slate,true);
     for(const t of [.12,.45,h-.5,h-.15])block(x,y+t,-d,.63,.14,.8,wood?brass:gold);
     block(x-s*.47,y+h-.72,-d,.16,1.75,.3,wood?brass:gold).rotation.z=s*-.78;
     cyl(root,wood?lamp:neon,x-s*.36,y+2.18,-d,.11,.12,.56,8);
     glow(root,x-s*.36,y+2.18,-d,2,wood?0xffa450:0x60fcff,.78);
   }
   block(0,y+h,-d,w*2+.76,.39,.79,wood?0x633938:slate,true);
   block(0,y+h+.22,-d,w*2+.85,.075,.84,gold);
 }
 // Braced adit, sleepers and twin copper rails conform to the walking grade.
 for(let d=39;d<74;d+=5)arch(d,8.3-(d-38)*.5,2.56,4.27,true);
 for(let d=38.5;d<74;d+=1)block(0,8.3-(d-38)*.5,-d,1.86,.066,.21,0x674942).rotation.x=-Math.atan(.5);
 for(const s of [-1,1])block(.61*s,-.637,-56,.07,.073,Math.hypot(36,18),0xcc9066).rotation.x=-Math.atan(.5);
 arch(81,-9.7,4.2,7);
 arch(99,-9.7,4.2,7);
 for(let d=110;d<142;d+=8)arch(d,-9.7-(d-108)*16.3/34,3.51,5.35);
 arch(146,-26,3.4,6);
 arch(194,-26,4.2,7);
 // Stone curtain closes the entire width above the submerged passage.
 block(0,-22.15,-168,20,14.7,2.4,slate,true);
 for(const side of [-1,1]){
   block(0,-29.44,-168+side*1.23,19.9,.085,.08,gold);
   for(let i=-3;i<=3;i++){
     const ring=mesh(root,new T.TorusGeometry(.45,.04,5,32),neon,i*2.5,-28,-168+side*1.26);
     ring.scale.y=1.4;
     block(i*2.5,-28,-168+side*1.29,.07,.8,.08,gold);
   }
 }
 const rock=new T.DodecahedronGeometry(1,1);
 const gem=new T.OctahedronGeometry(1);
 const palette=[0x5edbff,0xa688ff,0x69fada];
 const crystals=palette.map(c=>new T.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:.32,roughness:.32,flatShading:true}));
 function garden(x:number,y:number,d:number,size:number,i:number){
   const cluster=group(root,x,y,-d);
   for(let j=0;j<7;j++){
     const a=j*2.4+i;
     const blade=mesh(cluster,gem,crystals[(j+i)%3],Math.sin(a)*.58*size,(j===0?1.23:.58)*size,Math.cos(a)*size*.53);
     blade.scale.set(.28*size,(j===0?1.93:.9+.3*Math.sin(j))*size,.24*size);
     blade.rotation.z=.41*Math.sin(a);blade.rotation.x=.42*Math.cos(a);
   }
   glow(cluster,0,1.2*size,0,size*3,palette[i%3],.64);
 }
 for(const s of [-1,1])for(let i=0;i<85;i++){
   const d=39+1.96*i;
   const j=sections.findIndex(([b])=>b>=d);
   const [a,h,w]=sections[j-1],[b,k,v]=sections[j],u=(d-a)/(b-a);
   const x=s*(w+(v-w)*u),y=h+(k-h)*u;
   for(let n=0;n<3;n++){
     const h2=d<55?8.3:cap(b);
     const m=mesh(root,rock,[0x253355,0x404567,0x395276,0x354369][(i+n)%4],x+s*.6,y+(h2-y)*(.15+.33*n),-d);
     m.scale.set(1.02+.32*Math.sin(i*17+n),(h2-y)*.28,1.85);
     m.rotation.y=i*1.7;
   }
   if(i%3===0)garden(x*.76,y,d,Math.min(2.25,Math.abs(x)*(.16+.06*Math.sin(i))),i+Number(s>0));
 }
 for(const [d,y] of [[91,-9.7],[200,-26]]){
   for(const r of [2.5,2.8,4.4])mesh(root,new T.TorusGeometry(r,.056,6,80),gold,0,y+.06,-d).rotation.x=Math.PI/2;
   for(let i=0;i<8;i++){
     const x=Math.cos(i*.785+.393)*6,z=Math.sin(i*.785+.393)*6-d,H=3+(i*13%5);
     cyl(root,slate,x,y+H/2,z,.43,.62,H,10);
     cyl(root,gold,x,y+H-.24,z,.49,.49,.14,10);
     phys.disc(mineX+x,y+H/2,z,.52,H/2);
   }
 }
 garden(0,-26,204,2.4,8);
 // A lunar astrolabe crowns the spring at the end of the flooded passage.
 const moon=group(root,0,-20.25,-204.8);
 for(const r of [2.32,2.55,2.99])mesh(moon,new T.TorusGeometry(r,.045,6,72),r===2.55?neon:gold);
 for(let i=0;i<16;i++){
   const a=Math.PI*i/8;
   const tip=mesh(moon,gem,i%4?gold:neon,Math.sin(a)*2.74,Math.cos(a)*2.74,0);
   tip.scale.set(.11,i%4?.21:.69,.16);tip.rotation.z=-a;
 }
 mesh(moon,new T.TorusGeometry(1.27,.105,8,64,Math.PI*1.58),neon).rotation.z=.66;
 glow(moon,0,0,0,5.7,0x7edbff,.85);
 const veil=new T.ShaderMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,uniforms:{clock},
 vertexShader:`varying vec3 pt;void main(){pt=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 pt;uniform float clock;
 void main(){float w=sin(pt.y*7.+sin(pt.x*2.+clock)*1.6+clock)+sin(pt.x*4.-clock);
 float crest=smoothstep(1.55,2.,w);float rim=smoothstep(17.4,19.,abs(pt.y)+.12*w);
 gl_FragColor=vec4(mix(vec3(.04,.48,.62),vec3(.62,1.,1.),.5*crest+rim),.56+.2*crest+.2*rim);}`});
 mesh(root,new T.PlaneGeometry(20,38),veil,0,poolY,-168).rotation.x=-Math.PI/2;
 const bubbles=new Float32Array(180*3);
 const spray=new T.BufferGeometry();
 spray.setAttribute("position",new T.BufferAttribute(bubbles,3));
 const motes=new T.Points(spray,new T.PointsMaterial({color:0x9ffbff,size:.06,transparent:true,opacity:.72}));
 motes.frustumCulled=false;root.add(motes);
 const key=new T.PointLight(0x91eaff,0,13,1.6);scene.add(key);
 return (t:number,p:T.Vector3,camera:T.Camera)=>{
   clock.value=t;
   const submerged=!!pool(camera.position);
   const inside=!!depthRegion(p);
   const fog=scene.fog as T.FogExp2;
   key.intensity=inside?submerged?29:17:0;
   key.position.copy(p).add(new V(0,2.8,0));
   if(inside){
     fog.color.set(submerged?0x086487:0x374372);
     fog.density=submerged?.103:.037;
   }
   for(let i=0;i<180;i++)spray.attributes.position.setXYZ(i,8*Math.sin(i*3.43+t*.1),-33+(i*1.17+t*.6)%6,-151-(i*1.67%34));
   spray.attributes.position.needsUpdate=true;
 };
}
