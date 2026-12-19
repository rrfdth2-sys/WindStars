import * as T from "three";
import {mergeGeometries,mergeVertices} from "three/addons/utils/BufferGeometryUtils.js";

type XYZ=[number,number,number];
const p=(x:number,y:number,z:number):XYZ=>[x,y,z];
const theme={rock:"#72848c",warmRock:"#817d72",dark:"#829097",dust:"#8b9bb2",oak:"#71553f",oakPale:"#b99667",iron:"#51585a",amber:"#fbc873",cyan:"#81ddd3"};
export const m03LookoutStyleName="m03.river-lookout.style-benchmark-v2.private";
const v=(a:XYZ)=>new T.Vector3(...a);

export function makeLookoutStyleV2(site:{xyz:XYZ;path:XYZ[]}){
 const root=new T.Group();root.name=m03LookoutStyleName;root.position.copy(v(site.xyz));
 const bands=new T.DataTexture(new Uint8Array([78,159,244]),3,1,T.RedFormat);
 bands.minFilter=bands.magFilter=T.NearestFilter;bands.needsUpdate=true;
 const toon=(color:string,emissive:string="#52616b",gain=.52,grainVisible=false)=>{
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
        "#include <emissivemap_fragment>\n#ifdef USE_COLOR\n totalEmissiveRadiance *= mix(vec3(0.23),vColor.rgb,0.84);\n#endif\n totalEmissiveRadiance += vec3(0.43,0.19,0.057)*vLampWarmth;"+(grainVisible?"\n#ifdef USE_MAP\n vec3 grainTone = texture2D(map,vMapUv).rgb;\n totalEmissiveRadiance *= mix(vec3(0.63),vec3(1.05,0.92,0.85),grainTone.r);\n totalEmissiveRadiance += vec3(0.110,0.057,0.027) * grainTone.r * (0.47+0.53*max(0.0,normal.y));\n#endif":""));
   };
   m.customProgramCacheKey=()=>"m03-lookout-v2-local-"+Number(grainVisible);
   return m;
 };
 const rock=toon(theme.rock,"#516471",.59),warmRock=toon(theme.warmRock,"#56676c",.58);
 const oak=toon(theme.oak,"#4e5f68",.35,true),iron=toon(theme.iron,"#4f5e69",.60);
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
 const dark=new T.Color("#43585f"),pale=new T.Color("#e8eee1");
 let seed=72913;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
 function tones(g:T.BufferGeometry,low=.46,hi=1){
   g.computeBoundingBox();const {min,max}=g.boundingBox!,q=g.getAttribute("position");
   const c=[];const a=new T.Color(), normal=g.getAttribute("normal");
   for(let i=0;i<q.count;i++){
     const h=T.MathUtils.clamp((q.getY(i)-min.y)/Math.max(.001,max.y-min.y),0,1);
     a.copy(dark).lerp(pale,T.MathUtils.lerp(low,hi,h));const face=normal?normal.getY(i)*.28+normal.getX(i)*.17-normal.getZ(i)*.14:0; const crease=T.MathUtils.clamp(.66+face+.17*Math.abs(Math.cos(q.getZ(i)*11+q.getX(i)*5)),.38,1.09);c.push(a.r*crease,a.g*crease,a.b*crease);
   }
   g.setAttribute("color",new T.Float32BufferAttribute(c,3));return g;
 }
 function add(tag:string,g:T.BufferGeometry,m:T.Material,pos:XYZ){
   const q=new T.Mesh(g,m);q.name=tag;q.position.copy(v(pos));root.add(q);return q;
 }
 function stone(pos:XYZ,w:number,h:number,d:number,r:number,m=rock){
   return shelf(pos,w,h,d,.12*Math.cos(r),m,r);
 }
 function board(tag:string,a:XYZ,b:XYZ,w:number,d:number,m=oak){
   const first=v(a),last=v(b),dir=last.clone().sub(first);
   const q=add(tag,tones(new T.BoxGeometry(w,dir.length(),d)),m,first.addScaledVector(dir,.5).toArray() as XYZ);
   q.quaternion.setFromUnitVectors(v(p(0,1,0)),dir.normalize());return q;
 }
 // Thin overlapping schist fans, keyed deeper into the existing west wall.
 // Vary the exposed edge, row count and gap rather than tiling oval stones.
 const wallX=-2.97,wallZ=.75;
 function shelf(pos:XYZ,depth:number,height:number,length:number,tilt:number,m:T.Material,twist=0,bevel=.035){
   const shape=new T.Shape();
   // Deliberate broken corners, not a low-poly ellipsoid. Scaled bevels retain a bright
   // cut edge and keep scattered small debris from taking on toy-like rounded profiles.
   const edge=[[-1,-.74],[-.42,-1],[.60,-.91],[.98,-.51],[.76,-.22],[.96,.40],[.38,.94],[-.74,.85],[-.96,.38]];
   for(let i=0;i<edge.length;i++){
     const [a,b]=edge[i],x=depth*(a+(rand()-.5)*.24),z=length*(b+(rand()-.5)*.19);
     if(i)shape.lineTo(x,z);else shape.moveTo(x,z);
   }
   shape.closePath();const bv=Math.min(bevel,height*.28,depth*.32,length*.24);
   const g=new T.ExtrudeGeometry(shape,{steps:1,depth:height,bevelEnabled:true,bevelSegments:1,bevelSize:bv,bevelThickness:bv*.82,curveSegments:1});
   g.rotateX(Math.PI*.5);g.translate(0,height*.57,0);
   const q=add("creased and bevelled slate",tones(g,.34,1),m,pos);q.rotation.set(.043*Math.sin(twist),twist,tilt);return q;
 }
 // Long weathered ribs under the fracture line, smaller splinters progressively downslope.
 const spine=toon("#536370","#40545d",.56);
 shelf(p(-3.62,1.01,-.25),.48,1.91,1.55,.03,spine);
 shelf(p(-3.67,1.11,1.64),.53,2.03,1.50,-.09,spine);
 for(const [z,len,y,cut] of [[-1.14,.92,.52,.07],[.12,1.00,.64,-.05],[1.27,1.18,.51,.05],[2.19,.64,.59,-.11]] as const)
    shelf(p(-3.05,.17,z),y,cut+.23,len,-.15,spine,.022);
 const shelves=[4,3,4,3,3,2,2];
 for(let row=0;row<shelves.length;row++)for(let j=0;j<shelves[row];j++){
   const z=-1.53+j*(3.65/shelves[row])+((row%2)*.27)+(rand()-.5)*.23;
   const wide=j===0||j===2,split=wide?.24:.12;
   shelf(p(wallX-.077*row+(rand()-.5)*.17,.17+row*.285+(rand()-.5)*.095,z),
      .51+rand()*.22,.105+rand()*.118+split*.19,.34+rand()*split*2.7,(rand()-.48)*.32,(row+j)%4===0?warmRock:rock,(rand()-.5)*.22);
 }
 // Load path: one dark backing rib individually contacts each end of the angular
 // voussoir skins; mildly overlapped keyed joints do not reveal background pinholes.
 const archY=1.31, innerZ=1.24, innerY=1.11, run=10;
 function ring(wall:number,front:number,a:number,b:number,pad:number,m:T.Material,trim:number,name:string) {
   const fn=(t:number,dy:number,dz:number)=>[wallZ+(innerZ+dz)*Math.cos(t),archY+(innerY+dy)*Math.sin(t)];
   const marks=[fn(a,0,0),fn(b,0,0),fn(b,.33+pad,.34+pad),fn(a+(b-a)*.52,.38+pad,.40+pad),fn(a,.35+pad,.34+pad)];
   const q=new T.Shape();marks.forEach(([z,y],i)=>i?q.lineTo(-z,y):q.moveTo(-z,y));q.closePath();
   const g=new T.ExtrudeGeometry(q,{steps:1,depth:front-wall,bevelEnabled:trim>0,bevelSegments:1,bevelThickness:trim*.85,bevelSize:trim,curveSegments:1});
   g.rotateY(Math.PI*.5);g.translate(wall,0,0);
   add(name,tones(g,.54,.95),m,p(0,0,0));
 }
 for(let i=0;i<run;i++){
   const a=i*Math.PI/run,b=(i+1)*Math.PI/run;
   ring(-3.45,-2.26,a-.02,b+.02,.01,spine,0,"embedded cut arch backing");
   ring(-2.67,-1.93+.084*Math.sin(i*2.70),a+.005,b-.005,.066*Math.sin(i*2.1),i%4===2?warmRock:rock,.018,"chamfered interlocking voussoir");
 }
 for(const z of [wallZ-1.42,wallZ+1.42])for(let i=0;i<4;i++){
   shelf(p(-2.66,.145+i*.325,z),.84-.029*i,.33,.34+.067*(i%2),.052*Math.sin(i),i===0?spine:rock,.06*Math.cos(i));
 }
 for(let i=0;i<29;i++){
   const x=-3.10+rand()*1.54,z=-1.65+rand()*4.71, foot=-.005+(.31-Math.min(.31,(x+3.1)*.18));
   const k=i<5?.22:i<13?.116:.063;
   const sx=k*(.87+rand()*.36),sy=k*(.54+rand()*.52),sz=k*(.73+rand()*.83),tilt=.25*(rand()-.50),twist=.65*(rand()-.5);
   const pos=p(x,foot-(i%4)*.03,z);
   if(i<13) shelf(pos,sx,sy,sz,tilt,i<4?spine:rock,twist,.013);
   else{
      // Small angular offcuts are five-sided shards rather than bevelled extrusions.
      // Keep that mesh topology below the original V2 vertex gate without changing the gate.
      const g=new T.BufferGeometry().setAttribute("position",new T.Float32BufferAttribute([
       -.93*sx,-.22*sy,-.51*sz, .79*sx,-.25*sy,-.92*sz, .88*sx,-.24*sy,.47*sz,
       -.72*sx,-.19*sy,.73*sz, -.25*sx,.65*sy,.17*sz, .47*sx,.40*sy,-.41*sz
      ],3)).setIndex([0,1,2,0,2,3,0,4,5,0,5,1,1,5,2,2,5,4,2,4,3,3,4,0]).toNonIndexed();
      const uvs=[], positions=g.getAttribute("position");
      for(let n=0;n<positions.count;n++)uvs.push(.5+.5*positions.getX(n)/sx,.5+.5*positions.getZ(n)/sz);
      g.setAttribute("uv",new T.Float32BufferAttribute(uvs,2));
      g.computeVertexNormals();add("thin chiseled floor chip",tones(g,.39,.95),rock,pos).rotation.set(tilt,twist,0);
   }
 }
 // Historic offcuts are visually grounded outside the pedestrian volume.
 board("part-buried sleeper end",p(-2.78,.04,-1.61),p(-1.76,.10,-1.40),.19,.105);
 board("split sleeper end",p(-2.44,.075,2.64),p(-1.67,.045,2.47),.17,.081);
 // Thin highlight/grain relief on the existing exterior rail face only;
 // do not replace its collision, geometry, posts or wood.
 for(const [y,w] of [[.961,.013],[.585,.010]] as const)
   board("rail face relief",p(-.597,y,-.94),p(-.597,y,.94),.012,w);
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
 glow("soft asymmetric lantern bloom",p(lx-.048,1.13,lz+.028),p(.33,.39,.34),"#efaf5c",.16);
 glow("cool wall distance haze",p(-3.57,2.09,1.60),p(.48,.92,1.97),"#79aaae",.085);
 // Wall-hosted veined pocket. Deep peg connects the parent rock to the roots;
 // unequal hexagonal prisms with sharply terminated tips break up the outline.
 shelf(p(-2.34,.18,-1.22),.84,.29,.45,-.12,spine,-.25);
 shelf(p(-1.78,.34,-1.18),.38,.28,.35,-.18,rock,-.13);
 shelf(p(-1.70,.415,-1.25),.28,.14,.28,-.11,warmRock,.17);
 const crystalRows=[[.07,.63,.15,-.27],[.25,.35,.067,.29],[-.12,.28,.079,-.32],[-.19,.23,.056,.48],[.15,.22,.067,-.24]];
 crystalRows.forEach(([z,h,r,t],i)=>{
   const body=new T.CylinderGeometry(r*.76,r,h*.66,6,1,false);body.translate(0,h*.27,0);
   const peak=new T.ConeGeometry(r*.76,h*.36,6,1,false);peak.translate(0,h*.78,0);
   const shape=mergeGeometries([body,peak])!;body.dispose();peak.dispose();
   tones(shape,.42,1.02);
   const q=add(i===0?"primary wall crystal":"daughter crystal",shape,crystal,p(-1.65+.064*Math.sin(i*2.3),.445,-1.36+z));q.rotation.set(t,-.20*i,-.30-.15*i);
 });
 for(let i=0;i<7;i++){
   const q=add("crystal root splinter",tones(new T.OctahedronGeometry(.029+rand()*.027),.45,.87),crystal,p(-1.53+(rand()-.50)*.25,.447+rand()*.057,-1.34+(rand()-.52)*.40));
   q.scale.y=1.3+rand()*.8;q.rotation.z=.5*rand();
 }
 glow("recessed cool seam bloom",p(-1.59,.67,-1.33),p(.27,.44,.36),"#67bfc1",.071);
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
 if(renderables>175||styleTriangles>12500||styleVertices>16500||site.path.length<8||!Number.isFinite(minPathClearance))throw Error("Benchmark budget/proof failed: "+[renderables,styleTriangles,styleVertices,site.path.length,minPathClearance].join("/"));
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
     const dist=at.distanceTo(lampPos),reach=1-T.MathUtils.smoothstep(dist,.10,1.03);
     const n=new T.Vector3().fromBufferAttribute(g.getAttribute("normal"),i).transformDirection(o.matrix);
     const ray=lampPos.clone().sub(at).normalize();
     const face=Math.max(0,n.dot(ray));
     const reflect=o.material===iron?1.16:o.material===oak?.38:.47;
     lit[i]=reach*reach*face*reflect;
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
 if(renderables>=15||styleTriangles>12500||styleVertices>16500)throw Error("Local styled geometry exceeds mobile sample budget");
 root.userData.audit={styleVertices,styleTriangles,renderables,sourceRenderables,minPathClearance,pathSamples:site.path.length,colliderDelta:0,realtimePointLightDelta:0};
 return root;
}
