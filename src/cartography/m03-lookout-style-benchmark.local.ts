import * as T from "three";
import {mergeGeometries,mergeVertices} from "three/addons/utils/BufferGeometryUtils.js";

type XYZ=[number,number,number];
const p=(x:number,y:number,z:number):XYZ=>[x,y,z];
const theme={rock:"#697988",warmRock:"#897c72",dark:"#829097",dust:"#8b9bb2",oak:"#9b754f",oakPale:"#b99667",iron:"#51585a",amber:"#fbc873",cyan:"#77c9ca"};
export const m03LookoutStyleName="m03.river-lookout.style-benchmark.private";
const v=(a:XYZ)=>new T.Vector3(...a);

export function makeLookoutStyle(site:{xyz:XYZ;path:XYZ[]}){
 const root=new T.Group();root.name=m03LookoutStyleName;root.position.copy(v(site.xyz));
 const bands=new T.DataTexture(new Uint8Array([78,159,244]),3,1,T.RedFormat);
 bands.minFilter=bands.magFilter=T.NearestFilter;bands.needsUpdate=true;
 const toon=(color:string,emissive:string="#52616b",gain=.52)=>{
   const m=new T.MeshToonMaterial({color,vertexColors:true,gradientMap:bands,emissive,emissiveIntensity:gain});
   // Even in an unlit cave (without adding lights), preserve the hand-baked
   // vertical crease gradient instead of letting emission flatten each shape.
   m.onBeforeCompile=sh=>{
     sh.vertexShader=sh.vertexShader
       .replace("#include <common>","#include <common>\nattribute float localLampWarmth; varying float vLampWarmth;")
       .replace("#include <begin_vertex>","#include <begin_vertex>\nvLampWarmth=localLampWarmth;");
     sh.fragmentShader=sh.fragmentShader
       .replace("#include <common>","#include <common>\nvarying float vLampWarmth;")
       .replace("#include <emissivemap_fragment>",
        "#include <emissivemap_fragment>\n#ifdef USE_COLOR\n totalEmissiveRadiance *= mix(vec3(0.23),vColor.rgb,0.84);\n#endif\n totalEmissiveRadiance += vec3(0.56,0.23,0.067)*vLampWarmth;");
   };
   return m;
 };
 const rock=toon(theme.rock,"#52626b",.60),warmRock=toon(theme.warmRock,"#6c6255",.52);
 const oak=toon(theme.oak,"#80563d",.68),iron=toon(theme.iron,"#59606a",.56);
 const lampBase=toon("#906646","#a16737",.66);
 const wood=document.createElement("canvas");wood.width=wood.height=64;
 const grain=wood.getContext("2d")!;
 grain.fillStyle="#e7d5b0";grain.fillRect(0,0,64,64);
 for(let j=0;j<13;j++){
   const x=(j*13)%64,y=(j*11)%64;
   grain.strokeStyle=j%3?"#b79667":"#74573c";
   grain.lineWidth=j%3?1:2;grain.beginPath();grain.moveTo(x,y);
   grain.bezierCurveTo(x+3,y+11,x-2,y+29,x+1,y+42);grain.stroke();
 }
 const grainTexture=new T.CanvasTexture(wood);grainTexture.colorSpace=T.SRGBColorSpace;
 grainTexture.wrapS=grainTexture.wrapT=T.RepeatWrapping; oak.map=grainTexture;
 const crystal=new T.MeshBasicMaterial({color:theme.cyan,vertexColors:true});
 const halo=new T.MeshBasicMaterial({color:theme.amber});
 const S=new T.SphereGeometry(1,9,6);const dark=new T.Color("#525c60"),pale=new T.Color("#e8eee1");
 let seed=72913;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
 function tones(g:T.BufferGeometry,low=.46,hi=1){
   g.computeBoundingBox();const {min,max}=g.boundingBox!,q=g.getAttribute("position");
   const c=[];const a=new T.Color();
   for(let i=0;i<q.count;i++){
     const h=T.MathUtils.clamp((q.getY(i)-min.y)/Math.max(.001,max.y-min.y),0,1);
     a.copy(dark).lerp(pale,T.MathUtils.lerp(low,hi,h));const crease=.78+.22*Math.max(0,Math.cos(q.getZ(i)*11+q.getX(i)*5));c.push(a.r*crease,a.g*crease,a.b*crease);
   }
   g.setAttribute("color",new T.Float32BufferAttribute(c,3));return g;
 }
 function add(tag:string,g:T.BufferGeometry,m:T.Material,pos:XYZ){
   const q=new T.Mesh(g,m);q.name=tag;q.position.copy(v(pos));root.add(q);return q;
 }
 function stone(pos:XYZ,w:number,h:number,d:number,r:number,m=rock){
   const g=S.clone(),a=g.getAttribute("position");
   for(let i=0;i<a.count;i++){
     const x=a.getX(i),y=a.getY(i),z=a.getZ(i);
     const f=1+.12*Math.sin(x*9+y*5+z*7+r)+.07*Math.cos(z*12+y*5+r);
     a.setXYZ(i,w*x*f,h*y*f,d*z*f);
   }
   a.needsUpdate=true;g.computeVertexNormals();
   const q=add("strata",tones(g),m,pos);q.rotation.set(.18*Math.sin(r),r,.14*Math.cos(r));return q;
 }
 function board(tag:string,a:XYZ,b:XYZ,w:number,d:number,m=oak){
   const first=v(a),last=v(b),dir=last.clone().sub(first);
   const q=add(tag,tones(new T.BoxGeometry(w,dir.length(),d)),m,first.addScaledVector(dir,.5).toArray() as XYZ);
   q.quaternion.setFromUnitVectors(v(p(0,1,0)),dir.normalize());return q;
 }
 // Thin overlapping schist fans, keyed deeper into the existing west wall.
 // Vary the exposed edge, row count and gap rather than tiling oval stones.
 const wallX=-2.97,wallZ=.75;
 function shelf(pos:XYZ,depth:number,height:number,length:number,tilt:number,m:T.Material){
   const shape=new T.Shape();
   const edge=[[-.92,-.73],[-.43,-1],[.58,-.93],[.91,-.34],[.87,.35],[.47,.88],[-.36,.98],[-.91,.69]];
   for(let i=0;i<edge.length;i++){
     const [a,b]=edge[i],x=depth*(a+(rand()-.5)*.18),z=length*(b+(rand()-.5)*.15);
     if(i)shape.lineTo(x,z);else shape.moveTo(x,z);
   }
   shape.closePath();
   const g=new T.ExtrudeGeometry(shape,{steps:1,depth:height,bevelEnabled:true,bevelSegments:1,bevelSize:.047,bevelThickness:.042,curveSegments:1});
   g.rotateX(Math.PI*.5);g.translate(0,height*.56,0);g.computeVertexNormals();
   const q=add("thin split wall strata",tones(g,.45,1),m,pos);q.rotation.z=tilt;return q;
 }
 // A visible key at the base and two muted rock spines bridge the
 // fissures; shelves are inset into them rather than suspended plates.
 const spine=toon("#7d8586","#525c5f",.46);
 shelf(p(-3.59,1.05,-.29),.42,2.08,1.48,.04,spine);
 shelf(p(-3.69,1.12,1.58),.58,2.18,1.31,-.12,spine);
 const courses=[4,3,4,3,2,3,2];
 for(let row=0;row<courses.length;row++)for(let j=0;j<courses[row];j++){
   const z=-1.42+j*(3.62/courses[row])+((row%2)*.29)+(rand()-.5)*.33;
   shelf(p(wallX-.085*row+(rand()-.5)*.095,.17+row*.287+(rand()-.5)*.072,z),
      .57+rand()*.29,.161+rand()*.074,.55+rand()*.35,(rand()-.5)*.19,(row+j)%4===0?warmRock:rock);
 }
 for(let j=0;j<6;j++){
   shelf(p(-3.04,.07,-1.46+j*.59),.57+rand()*.17,.17+rand()*.10,.31+rand()*.16,(rand()-.5)*.13,rock);
 }
 // A stone arch shelters the abandoned side alcove; not placed across the path.
 for(let i=0;i<=8;i++){
   const a=Math.PI*i/8;
   const q=shelf(p(-2.06,1.50+Math.sin(a)*1.19,wallZ+Math.cos(a)*1.48),.29+.043*Math.sin(i*3),.245+.046*Math.cos(i*2),
      .30+.04*Math.cos(i),.048*Math.sin(i),i%3===0?rock:warmRock);
   q.name="chipped arch wedge";q.rotation.x+=a;
 }
 for(const z of [-.70,2.13])for(let i=0;i<3;i++)stone(p(-2.08,.24+i*.42,z),.37,.29,.39,i*.2,warmRock);
 for(let i=0;i<13;i++){
   stone(p(-2.96+rand()*.63,.05+rand()*.10,-1.8+rand()*3.95),.08+rand()*.14,.065+rand()*.095,.09+rand()*.13,rand()*3);
 }
 const a=-2.21,b=-2.67,back=.92,fore=-.52;
 for(const x of [a,b])for(const z of [back,fore])board("rack post",p(x,.03,z),p(x,1.49,z),.11,.12);
 for(const y of [.29,.74,1.25])board("aged rack shelf",p((a+b)/2,y,fore-.11),p((a+b)/2,y,back+.09),.61,.08);
 board("bracing",p(a,.13,fore),p(a,1.31,back),.085,.075);
 board("rack side pick handle",p(a+.10,.23,.20),p(a+.08,1.08,-.21),.048,.06);
 board("pick iron",p(a+.07,1.045,-.49),p(a+.09,1.14,.01),.050,.074,iron);
 board("spade haft",p(a+.10,.49,.58),p(a+.09,1.25,.45),.05,.05);
 add("spade blade",tones(new T.BoxGeometry(.055,.28,.20)),iron,p(a+.10,.40,.60)).rotation.x=.17;
 const pulley=add("forged pulley",tones(new T.TorusGeometry(.13,.037,6,12)),iron,p(a+.055,1.48,.93));pulley.rotation.y=Math.PI*.5;
 const hemp=toon("#b59364","#4b3325",.30);
 const ropeCurve=new T.CatmullRomCurve3([p(a+.065,1.50,1.06),p(a+.071,1.17,1.04),p(a+.090,.92,.96),p(a+.10,.86,.84)].map(v));
 add("hanging hemp rope",tones(new T.TubeGeometry(ropeCurve,9,.021,5,false)),hemp,p(0,0,0));
 const coil=add("coiled spare rope",tones(new T.TorusGeometry(.18,.024,5,16)),hemp,p(-2.46,.80,.63));coil.rotation.x=Math.PI/2;
 // Warm area is baked-looking paint/emission only. No live emitter.
 const lx=-2.12,lz=1.43;
 board("lamp stand",p(lx,.02,lz),p(lx,1.02,lz),.087,.096,lampBase);
 add("lamp cap",tones(new T.ConeGeometry(.15,.11,8)),iron,p(lx,1.315,lz));
 add("lamp warm core",new T.CylinderGeometry(.056,.066,.18,8),halo,p(lx,1.17,lz));
 for(const sx of [-.075,.075])for(const sz of [-.075,.075])board("lamp ribs",p(lx+sx,1.04,lz+sz),p(lx+sx,1.29,lz+sz),.019,.019,iron);
 function glow(kind:string,pos:XYZ,scale:XYZ,color:string,opacity:number){
   const g=new T.SphereGeometry(1,13,10);
   const m=new T.ShaderMaterial({uniforms:{ink:{value:new T.Color(color)},strength:{value:opacity}},transparent:true,depthWrite:false,
     vertexShader:"varying vec3 q; varying vec3 viewNormal; void main(){q=position;viewNormal=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
     fragmentShader:"uniform vec3 ink; uniform float strength; varying vec3 q; varying vec3 viewNormal; void main(){float a=pow(max(0.0,viewNormal.z),2.1)*smoothstep(-1.,.35,q.y);gl_FragColor=vec4(ink,a*strength);}"});
   const u=add(kind,g,m,pos);u.scale.set(...scale);return u;
 }
 glow("amber hand-painted lamp haze",p(lx,1.15,lz),p(.43,.57,.43),"#e4a552",.12);
 glow("cool wall distance haze",p(-3.57,2.09,1.60),p(.48,.92,1.97),"#79aaae",.085);
 for(const [x,y,z,h] of [[-2.53,.62,-1.11,.30],[-2.65,.64,-.95,.23],[-2.44,.65,-.97,.15]]){
   const q=add("restrained cyan inclusion",tones(new T.OctahedronGeometry(.10),.65,.94),crystal,p(x,y,z));q.scale.y=h/.10;q.rotation.z=.26;
 }
 const dots=[];for(let i=0;i<18;i++)dots.push(lx-.53+rand()*.68,.61+rand()*1.21,lz-.4+rand()*.8);
 const particles=new T.BufferGeometry();particles.setAttribute("position",new T.Float32BufferAttribute(dots,3));
 root.add(new T.Points(particles,new T.PointsMaterial({color:"#dfb978",size:.025,opacity:.35,transparent:true,depthWrite:false})));
 root.updateMatrixWorld(true);
 // Verify that even wholly non-colliding decoration cannot visually fill
 // the surveyed pedestrian volume. Check the measured dense route points.
 const keep=new T.Box3(),part=new T.Box3(),player=new T.Vector3();
 let styleVertices=0,styleTriangles=0,renderables=0,minPathClearance=Infinity;
 root.traverse(o=>{
   if(!(o instanceof T.Mesh||o instanceof T.Points))return;
   renderables++;
   const g=o.geometry as T.BufferGeometry;const count=g.getAttribute("position").count;
   styleVertices+=count;if(o instanceof T.Mesh)styleTriangles+=(g.index?.count??count)/3;
   part.setFromObject(o,true);
   for(const q of site.path){
     player.set(...q).y+=.9;
     keep.setFromCenterAndSize(player,v(p(1.10,1.80,1.10)));
     if(part.intersectsBox(keep))throw Error("Local visual intersects accepted route "+o.name);
     minPathClearance=Math.min(minPathClearance,part.distanceToPoint(player));
   }
 });
 if(renderables>105||styleTriangles>6000||styleVertices>9400||site.path.length<8||!Number.isFinite(minPathClearance))throw Error("Benchmark budget/proof failed");
 // All scenery is static and local; batch by material only AFTER the
 // independent per-piece clearance checks. Keep alpha media separate.
 // Artwork-only lamp falloff is stored in static mesh vertices, not a
 // world light, not shadow casting, and never a hitbox or gameplay query.
 const lampPos=v(p(lx,1.20,lz));
 for(const o of root.children){
   if(!(o instanceof T.Mesh)||!(o.material instanceof T.MeshToonMaterial))continue;
   o.updateMatrix();
   const g=o.geometry as T.BufferGeometry,a=g.getAttribute("position"),lit=new Float32Array(a.count),at=new T.Vector3();
   for(let i=0;i<a.count;i++){
     at.fromBufferAttribute(a,i).applyMatrix4(o.matrix);
     const dist=at.distanceTo(lampPos),reach=1-T.MathUtils.smoothstep(dist,.17,1.54);
     const face=(at.x>-2.95?1:.57)*(.70+.30*T.MathUtils.smoothstep(at.y,.10,1.65));
     lit[i]=reach*reach*face;
   }
   g.setAttribute("localLampWarmth",new T.BufferAttribute(lit,1));
 }
 const batch=new Map<T.Material,T.Mesh[]>();
 for(const o of root.children){
   if(!(o instanceof T.Mesh)||Array.isArray(o.material)||o.material.transparent)continue;
   const m=o.material as T.Material; const list=batch.get(m)??[];list.push(o);batch.set(m,list);
 }
 const sourceRenderables=renderables;
 for(const [m,list] of batch){
   if(list.length<2)continue;
   const baked=list.map(o=>{
     o.updateMatrix();
     const base=(o.geometry as T.BufferGeometry).clone().applyMatrix4(o.matrix);
     if(base.index)return base;
     const indexed=mergeVertices(base,.00008);base.dispose();return indexed;
   });
   const joint=mergeGeometries(baked);
   for(const g of baked)g.dispose();
   if(!joint)throw Error("Incompatible local style geometry batch");
   for(const o of list){root.remove(o);o.geometry.dispose();}
   const q=new T.Mesh(joint,m);q.name="local material batch";root.add(q);
 }
 styleVertices=0; styleTriangles=0; renderables=0;
 for(const o of root.children){
   if(!(o instanceof T.Mesh||o instanceof T.Points))continue;
   const g=o.geometry as T.BufferGeometry,n=g.getAttribute("position").count;
   styleVertices+=n; renderables++;
   if(o instanceof T.Mesh)styleTriangles+=(g.index?.count??n)/3;
 }
 if(renderables>20||styleTriangles>6000||styleVertices>9400)throw Error("Local styled geometry exceeds mobile sample budget");
 root.userData.audit={styleVertices,styleTriangles,renderables,sourceRenderables,minPathClearance,pathSamples:site.path.length,colliderDelta:0,realtimePointLightDelta:0};
 return root;
}

const poses=[
 {name:"entry",eye:p(1.40,1.68,-4.24),aim:p(-1.78,1.35,.55)},
 {name:"deck-side",eye:p(1.30,1.74,-.56),aim:p(-2.22,1.13,.64)},
 {name:"rack-medium",eye:p(.72,1.62,-1.59),aim:p(-2.23,1.15,.74)},
];
export function attachM03LookoutBenchmark(canvas:HTMLCanvasElement,renderer:T.WebGLRenderer,scene:T.Scene,site:{xyz:XYZ;path:XYZ[]}){
 const root=makeLookoutStyle(site);scene.add(root);
 let request:number|null=null;
 const meta={...root.userData.audit,origin:site.xyz};
 canvas.dataset.m03StyleAttached=JSON.stringify(meta);
 canvas.addEventListener("m03-style-shot",evt=>{
   const i=(evt as CustomEvent).detail;if(Number.isInteger(i)&&i>=0&&i<poses.length&&request===null)request=i;
 });
 const survey=new T.PerspectiveCamera(54,1,.07,120);survey.layers.enable(1);
 const lights=()=>{let n=0;scene.traverseVisible(o=>{if(o instanceof T.PointLight&&o.intensity>0)n++;});return n;};
 return (hour:number,clock:number)=>{
   if(request===null)return;
   const i=request;request=null;const q=poses[i],origin=v(site.xyz);
   survey.aspect=canvas.width/canvas.height;survey.position.copy(origin).add(v(q.eye));survey.lookAt(origin.clone().add(v(q.aim)));
   survey.updateProjectionMatrix();survey.updateMatrixWorld(true);
   const record=(on:boolean)=>{
     root.visible=on;renderer.info.reset();renderer.render(scene,survey);
     const {triangles,calls,points}=renderer.info.render;
     return {triangles,calls,points,realtimePointLights:lights(),png:canvas.toDataURL("image/png")};
   };
   const ordinaryCounters={...renderer.info.render};
   try{
     const before=record(false),after=record(true);
     canvas.dispatchEvent(new CustomEvent("m03-style-shot-finished",{detail:{i,name:q.name,eye:survey.position.toArray(),aim:origin.add(v(q.aim)).toArray(),
       fov:survey.fov,near:survey.near,far:survey.far,projection:survey.projectionMatrix.toArray(),clock,hour,width:canvas.width,height:canvas.height,meta,before,after}}));
   } finally{root.visible=true;Object.assign(renderer.info.render,ordinaryCounters);}
 };
}
