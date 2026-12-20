// Explicit visual comparison only. No collision, terrain, save, avatar, light or traffic access.
import * as T from "three";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";
const HOUSE="windstars.base.network.jade-home-2", anchor=[134,8.14,172] as const;
export const SURFACE_VIEWS=[
 {eye:[149.8,18.55,198.4],at:[134,11.9,172.5],fov:43},
 {eye:[128.7,10.78,187],at:[134.65,11.12,177.55],fov:43},
 {eye:[114.6,21.8,186.4],at:[134,12.7,172],fov:45},
] as const;
function painter(color:number,kind:number){
 return new T.ShaderMaterial({side:T.DoubleSide,uniforms:{pigment:{value:new T.Color(color)},kind:{value:kind},floorY:{value:anchor[1]}},
 vertexShader:/* glsl */`
 uniform float floorY;
 varying vec3 w,n; varying float ao;
 void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz;
 n=normalize(mat3(modelMatrix)*normal);
 float h=p.y-floorY;
 ao=mix(.72,1.,smoothstep(-.48,3.2,h))*(1.-.10*exp(-14.*pow(h-3.52,2.)));
 gl_Position=projectionMatrix*viewMatrix*p;}
 `,
 fragmentShader:/* glsl */`
 uniform vec3 pigment; uniform float kind;
 varying vec3 w,n; varying float ao;
 void main(){
 vec3 norm=normalize(gl_FrontFacing?n:-n), sun=normalize(vec3(-.48,.84,.33));
 float light=max(0.,dot(norm,sun));
 float ramp=light>.69?1.11:light>.30?.91:.70;
 float sk=sin(w.x*13.33+w.z*19.3+w.y*17.9), b=sin(w.y*6.7+w.x*2.4+w.z*3.1);
 float paint=(.039*sk+.031*b+.031*sin(w.x*.93+w.z*2.63+w.y*3.17));
 if(kind>.5&&kind<1.)paint*=.48;
 if(kind<.5){
 float row=floor(w.z*3.8+.20*sin(w.y*2.));
 float lap=fract(w.z*3.8+.20*sin(w.y*2.));
 float tile=fract(w.x*3.12+mod(row,2.)*.5+.038*sin(w.y*11.+w.z*5.));
 paint+=.075*sin(row*2.08+floor(w.x*3.12)*3.33)
   -.20*(1.-smoothstep(.009,.07,lap))-.16*(1.-smoothstep(.007,.06,min(tile,1.-tile)));
 } else if(kind<1.5){
 float tier=floor(w.y*5.);float mortar=1.-smoothstep(.015,.075,fract(w.y*5.+.045*sk));
 float along=mix(w.x,w.z,abs(norm.x));
 float sep=fract(along*2.+.50*mod(tier,2.)+.04*b);
 paint+=(kind>.9?.16:.027)*sin(floor(along*2.)*3.1+tier*1.73);
 paint-=(kind>.9?.28:.038)*(mortar+1.-smoothstep(.015,.065,min(sep,1.-sep)));
 } else {paint+=.042*sin(w.y*19.+w.x*25.+2.*b);}
 vec3 view=normalize(cameraPosition-w);
 float rim=pow(1.-abs(dot(norm,view)),3.)*smoothstep(-.3,.69,dot(norm,sun));
 vec3 rgb=(pigment*(ramp+paint)*ao)+vec3(.16,.065,.016)*rim;
 gl_FragColor=vec4(rgb,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`
 });
}
function geometryStats(root:T.Object3D){
 let vertices=0,triangles=0,meshes=0,pointLights=0;
 function visit(o:T.Object3D){
  if(!o.visible)return;
  if(o instanceof T.PointLight)pointLights++;
  if(o instanceof T.Mesh){
   const i=o instanceof T.InstancedMesh?o.count:1,g=o.geometry,q=g.getAttribute("position");
   if(q){vertices+=q.count*i;triangles+=(g.index?.count??q.count)*i/3;meshes++;}
  }
  for(const c of o.children)visit(c);
 }
 visit(root);
 return {vertices,triangles,meshes,pointLights};
}
export function installSurfaceStyle(scene:T.Scene,canvas:HTMLCanvasElement){
 const existing=scene.getObjectByName(HOUSE);
 if(!existing||existing.position.distanceTo(new T.Vector3(...anchor))>1e-5)
  throw Error("Surface style: exact existing Jade residence anchor absent");
 const target=existing;
 const overlay=new T.Group();overlay.name="preview/m03/jade-home-2/style"; target.add(overlay);
 const r3Only=new T.Group(),r4Only=new T.Group();
 r3Only.name="preview/m03/surface-r3";r4Only.name="preview/m03/surface-r4";overlay.add(r3Only,r4Only);
 const realEaveBounds=target.children.filter((m):m is T.Mesh=>m instanceof T.Mesh&&
  m.geometry.getAttribute("position")?.count===490).map(m=>{
   m.updateMatrix();m.geometry.computeBoundingBox();return m.geometry.boundingBox!.clone().applyMatrix4(m.matrix);
 });
 if(realEaveBounds.length!==4)throw Error("Expected four original Jade eaves for banner audit");
 const palette={
  tile:painter(0x2a5365,0),tileRib:painter(0x326172,2),wall:painter(0xf1d7b7,.78),wood:painter(0x603a2b,2),
  edge:painter(0xc38144,2),stone:painter(0x968779,1.1),red:painter(0x9b422f,2),
  pot:painter(0x466b64,2),ridge:painter(0x294c61,2),rib:painter(0x35596a,2),panel:painter(0xe7caa7,.78),lamp:new T.MeshBasicMaterial({color:0xffbb58})
 };
 const originalSurface=new T.Group(),paintedSurface=new T.Group();
 originalSurface.name="preview/m03/original-face-batch";
 paintedSurface.name="preview/m03/recolored-face-batches";
 // Keep this one local subtree out of the global atlas batch. Reproduce the
 // reference renderer's exact solid-colour Lambert batch for A; all original
 // dynamic doors, original glass and colliders retain their real owners.
 target.userData.dynamic=true;
 const originalPieces:T.BufferGeometry[]=[],paintedPieces=new Map<T.Material,T.BufferGeometry[]>();
 let materialsChanged=0;
 const shades=new Map<number,T.Material>([[0x256268,palette.tile],[0x489495,palette.tileRib],
  [0xffdfaf,palette.wall],[0x764137,palette.wood],[0x502f36,palette.wood],
  [0xc57645,palette.red],[0xe2ae59,palette.edge],[0x999895,palette.stone]]);
 const fallback=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 for(const child of target.children){
  if(!(child instanceof T.Mesh)||!(child.material instanceof T.MeshStandardMaterial)||child.material.transparent||child.material.vertexColors)continue;
  child.updateMatrix();
  const after=shades.get(child.material.color.getHex())??fallback;
  if(after!==fallback)materialsChanged++;
  const src=child.geometry.index?child.geometry.toNonIndexed():child.geometry.clone();
  src.applyMatrix4(child.matrix);src.deleteAttribute("uv");
  const colors=new Float32Array(src.getAttribute("position").count*3);
  for(let i=0;i<colors.length;i+=3)child.material.color.toArray(colors,i);
  src.setAttribute("color",new T.BufferAttribute(colors,3));
  originalPieces.push(src);
  const painted=src.clone(); if(after!==fallback)painted.deleteAttribute("color");
  const bin=paintedPieces.get(after)??[];bin.push(painted);paintedPieces.set(after,bin);
  child.visible=false;
 }
 const face=(pieces:T.BufferGeometry[],material:T.Material,group:T.Group)=>{
  const geom=mergeGeometries(pieces);if(!geom)throw Error("Surface style facade local batch");
  const m=new T.Mesh(geom,material);m.castShadow=m.receiveShadow=true;group.add(m);
  for(const p of pieces)p.dispose();
 };
 face(originalPieces,fallback,originalSurface);
 for(const [mat,parts] of paintedPieces)face(parts,mat,paintedSurface);
 paintedSurface.visible=false;target.add(originalSurface,paintedSurface);
 const originalPlaque=target.children.find((p):p is T.Mesh=>p instanceof T.Mesh&&p.material instanceof T.MeshBasicMaterial&&
  p.material.map instanceof T.CanvasTexture&&Math.abs(p.position.y-2.94)<1e-7&&Math.abs(p.position.z-6.43)<1e-7);
 if(!originalPlaque)throw Error("Missing anchored original Jade plaque");
 const oldPlaque=originalPlaque;
 const visiblePlaque=oldPlaque.clone();
 visiblePlaque.position.set(0,2.70,6.68);visiblePlaque.scale.y=.80;
 r3Only.add(visiblePlaque);
 const r4Plaque=visiblePlaque.clone(),paper=document.createElement("canvas");
 paper.width=512;paper.height=104;
 const ink=paper.getContext("2d");
 if(!ink)throw Error("R4 local plaque painter unavailable");
 ink.fillStyle="#273c48";ink.fillRect(0,0,512,104);
 ink.strokeStyle="#d2a769";ink.lineWidth=4;ink.strokeRect(7,7,498,90);
 ink.fillStyle="#ffe2a6";ink.font="bold 66px serif";ink.textAlign="center";ink.fillText("栖灯驿",256,76,469);
 const plaqueMap=new T.CanvasTexture(paper);plaqueMap.colorSpace=T.SRGBColorSpace;
 r4Plaque.material=new T.MeshBasicMaterial({map:plaqueMap});
 r4Only.add(r4Plaque);
 let targetBatch=overlay;
 const bins=new Map<T.Group,Map<T.Material,T.BufferGeometry[]>>();
 function add(g:T.BufferGeometry,key:keyof typeof palette,x:number,y:number,z:number,rot=0){
  if(rot)g.rotateY(rot);
  g.translate(x,y,z);
  const mat=palette[key];const parentBins=bins.get(targetBatch)??new Map<T.Material,T.BufferGeometry[]>();
  const rows=parentBins.get(mat)??[];rows.push(g);parentBins.set(mat,rows);bins.set(targetBatch,parentBins);
 }
 const box=(key:keyof typeof palette,x:number,y:number,z:number,w:number,h:number,d:number)=>
  add(new T.BoxGeometry(w,h,d),key,x,y,z);
 const path=(key:keyof typeof palette,points:number[][],r:number)=>
  add(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),points.length*2,r,5,false),key,0,0,0);
 // Wrap the existing plinth and porch instead of constructing a second house.
 for(const x of [-4.4,4.4]){
  for(let j=0;j<3;j++)box("stone",x,-.31+j*.18,6.85-j*.13,1.78,.18,.35);
  box("stone",x,.10,6.18,.66,.35,.63);
  box("wood",x,1.39,6.18,.27,2.23,.28);
  box("edge",x,2.68,6.18,.55,.16,.47);
  for(let j=0;j<3;j++)box("edge",x,2.79+j*.12,6.18+j*.07,.51+j*.16,.12,.58);
  box("wood",x,.59,6.89,.16,1.16,.16);
  box("wood",x+Math.sign(x)*1.04,.59,6.89,.16,1.16,.16);
  box("edge",x+Math.sign(x)*.52,1.13,6.89,1.19,.13,.13);
  box("wood",x+Math.sign(x)*.52,.52,6.89,1.17,.075,.085);
  add(new T.LatheGeometry([[0,0],[.22,0],[.36,.08],[.40,.33],[.32,.52],[.21,.64],[.24,.69],[.17,.69]].map(p=>new T.Vector2(...p)),12),"pot",x-Math.sign(x)*.44,.02,6.23);
 }
 for(const x of [-.95,.95])box("wood",x,2.98,6.64,.033,.32,.032);
 box("stone",0,-.27,5.46,11.96,.59,.21);
 box("stone",0,-.49,6.95,12.25,.27,.13);
 box("stone",2.7,8.19,-3.2,.94,2.56,.91);
 box("edge",2.7,9.44,-3.2,1.15,.22,1.11);
 box("wood",2.7,9.55,-3.2,.76,.033,.73);
 for(const sign of [-1,1]){
  path("edge",Array.from({length:15},(_,i)=>{const a=(i/14)*2-1;return [a*7.29,6.91+.74*Math.abs(a)**6,sign*6.86];}),.09);
  path("red",Array.from({length:16},(_,i)=>{const a=(i/15)*2-1;return [a*7.13,6.79+.61*Math.abs(a)**6,sign*6.82];}),.067);
 }
 // Side-mounted warm lantern prop and its fading halo; not a real light.
 for(const sign of [-1,1]){
  const x=sign*2.18,y=2.58,z=5.65;
  box("wood",x,y+.39,z-.15,.09,.13,.47);
  add(new T.CylinderGeometry(.16,.23,.17,7),"edge",x,y+.16,z);
  add(new T.CylinderGeometry(.15,.12,.27,8),"lamp",x,y-.05,z);
  add(new T.CylinderGeometry(.14,.19,.10,7),"wood",x,y-.21,z);
  for(const h of [-1,1])for(const b of [-1,1])box("wood",x+h*.119,y-.01,z+b*.101,.022,.28,.023);
  const halo=new T.Mesh(new T.PlaneGeometry(.85,.91),new T.ShaderMaterial({
   transparent:true,depthWrite:false,side:T.DoubleSide,
   vertexShader:"varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
   fragmentShader:"varying vec2 q;void main(){float a=pow(max(0.,1.-2.*length(q-.5)),2.35)*.35;gl_FragColor=vec4(1.,.58,.18,a);}"
  }));
  halo.position.set(x,y-.01,z+.129); overlay.add(halo);
 }
 // A compact notice post and hand-painted swallow-tail banner, clear of door centre.
 box("wood",-3.25,.75,6.73,.12,1.5,.11);
 box("wood",-3.25,1.24,6.76,.69,.53,.10);
 box("wall",-3.25,1.24,6.822,.58,.41,.021);
 for(let j=0;j<3;j++)box("red",-3.25+(j===2?-.065:0),1.34-j*.096,6.84,.39-(j===2?.14:0),.023,.013);
 const shapeCloth=(cp:number[][])=>{
  const cloth=new T.BufferGeometry();
  cloth.setAttribute("position",new T.Float32BufferAttribute(cp.flat(),3));
  cloth.setAttribute("uv",new T.Float32BufferAttribute(cp.flatMap(v=>[v[0]+.5,1+v[1]/1.4]),2));
  cloth.setIndex([0,1,2,0,2,6,6,2,4,6,4,5,2,3,4]);cloth.computeVertexNormals();
  return cloth;
 };
 targetBatch=r3Only;
 box("wood",3.73,3.35,6.31,1.28,.067,.078);
 const oldCloth=shapeCloth([[-.47,0,0],[.47,0,0],[.44,-.92,.07],[.43,-1.28,0],[0,-1.07,.10],[-.44,-1.23,.04],[-.45,-.93,.07]]);
 add(oldCloth,"red",3.75,3.32,6.32);
 box("edge",3.75,3.106,6.369,.70,.048,.014);box("edge",3.75,2.67,6.416,.59,.041,.014);
 targetBatch=r4Only;
 // A short supported pennant, hung from the outboard front-right post
 // entirely in front of the real eaves. This is not an animated prop.
 box("wood",5.55,2.61,6.75,.09,.085,1.12);
 box("wood",5.55,2.55,7.29,.70,.045,.065);
 box("edge",5.28,2.52,7.29,.032,.082,.042);
 box("edge",5.82,2.52,7.29,.032,.082,.042);
 const newCloth=shapeCloth([[-.29,0,0],[.29,0,0],[.274,-.55,.046],[.26,-.82,.013],[0,-.69,.077],[-.26,-.79,.033],[-.28,-.54,.06]]);
 const flagPos=new T.Vector3(5.55,2.49,7.29);
 add(newCloth,"red",flagPos.x,flagPos.y,flagPos.z);
 box("edge",5.55,2.36,7.329,.425,.027,.017);
 box("edge",5.55,2.125,7.355,.352,.022,.016);
 newCloth.computeBoundingBox();
 const swing=newCloth.boundingBox!.clone().expandByVector(new T.Vector3(.06,.05,.14));
 const flagIntervals={staticFabricBox:{min:newCloth.boundingBox!.min.toArray(),max:newCloth.boundingBox!.max.toArray()},
  hypotheticalSwingBox:{min:swing.min.toArray(),max:swing.max.toArray()},
  eaveCount:realEaveBounds.length,actualClear:realEaveBounds.every(w=>!w.intersectsBox(swing)),
  frontClearM:swing.min.z-Math.max(...realEaveBounds.map(w=>w.max.z))};
 if(!flagIntervals.actualClear||flagIntervals.frontClearM<.19)throw Error("R4 pennant overlaps the original eave envelope");

 // Layered, blue ceramic closure in front of the unchanged visible ceiling
 // lip, and a rolled tiled crest. Existing ceiling/roof hull remains untouched.
 function roofRibbon(zys:number[][],half:number,color:keyof typeof palette,corner=.105){
  const vv:number[]=[],uv:number[]=[],ii:number[]=[];
  for(let q=0;q<=28;q++)for(let r=0;r<zys.length;r++){
   const [z,y]=zys[r],a=q/14-1;
   vv.push(a*half,y+corner*Math.abs(a)**7,z);uv.push(q/28,r/(zys.length-1));
   if(q<28&&r<zys.length-1){const k=q*zys.length+r;ii.push(k,k+1,k+zys.length,k+1,k+1+zys.length,k+zys.length);}
  }
  const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(vv,3));
  g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));g.setIndex(ii);g.computeVertexNormals();
  add(g,color,0,0,0);
 }
 for(const h of [-1,1]){
  roofRibbon([[3.46,7.40],[3.71,7.424],[4.08,7.45],[4.62,7.417],[5.08,7.373],[5.46,7.316]].map(([z,y])=>[z*h,y]),6.28,"tile",.047);
  roofRibbon([[5.23,7.346],[5.38,7.346],[5.48,7.316],[5.49,7.288]].map(([z,y])=>[z*h,y]),6.29,"ridge",.047);
  for(const z of [3.69,4.16,4.70,5.19]){
   const y=(z===3.69?7.431:z===4.16?7.455:z===4.70?7.427:7.372);
   path("rib",[[-6.23,y+.037,z*h],[-3.31,y+.01,z*h],[0,y,z*h],[3.31,y+.01,z*h],[6.23,y+.037,z*h]],.034);
  }
 }
 roofRibbon([[-.36,8.55],[-.29,8.61],[-.19,8.72],[0,8.865],[.19,8.72],[.29,8.61],[.36,8.55]],7.05,"ridge",.185);
 roofRibbon([[-.19,8.76],[-.11,8.847],[0,8.896],[.11,8.847],[.19,8.76]],7.13,"rib",.201);
 path("rib",[[-7.1,9.1,0],[-6.55,8.985,0],[-4,8.902,0],[0,8.896,0],[4,8.902,0],[6.55,8.985,0],[7.1,9.1,0]],.048);
 for(const side of [-1,1])for(const floor of [0,3.6]){
  // Small opaque infill fragments e.g. privacy panels, not entire side
  // windows. Old frames, remaining panes, and all real window colliders stay.
  box("panel",side*6.212,1.79+floor,-2.63,.022,1.54,.93);
  box("wood",side*6.227,1.79+floor,-3.11,.026,1.54,.05);
  box("wood",side*6.227,1.79+floor,-2.15,.026,1.54,.05);
 }
 for(const [group,materialBins] of bins)for(const [mat,rows] of materialBins){
  const g=mergeGeometries(rows);if(!g)throw Error("Surface preview geometry batch");
  group.add(new T.Mesh(g,mat));for(const row of rows)row.dispose();
 }
 overlay.visible=false;
 let on=false,revision="off";
 r3Only.visible=true;r4Only.visible=false;
 function frame(cam:T.PerspectiveCamera){
  const request=canvas.dataset.m03SurfaceStyle;
  const desired=request==="r4"?"R4":request==="on"?"R3":"off";
  if(desired!==revision){
   revision=desired;on=desired!=="off";overlay.visible=on;
   r3Only.visible=desired==="R3";r4Only.visible=desired==="R4";
   originalSurface.visible=!on;paintedSurface.visible=on;oldPlaque.visible=!on;
  }
  const id=canvas.dataset.m03SurfaceView; if(id===undefined)return;
  const v=SURFACE_VIEWS[Number(id)]; if(!v)throw Error("Unknown fixed view");
  cam.position.set(v.eye[0],v.eye[1],v.eye[2]);cam.lookAt(v.at[0],v.at[1],v.at[2]);cam.fov=v.fov;cam.updateProjectionMatrix();cam.updateMatrixWorld();
 }
 function capture(cam:T.PerspectiveCamera,renderer:T.WebGLRenderer,hour:number,quality:number,physics:number[]){
  if(canvas.dataset.m03SurfaceView===undefined)return;
  const {calls,triangles}=renderer.info.render;
  const lights=(root:T.Object3D)=>{let n=0;root.traverse(o=>{if(o instanceof T.PointLight)n++;});return n;};
  canvas.dataset.m03SurfaceReadback=JSON.stringify({on,revision,plaque:revision==="R4"?"栖灯驿":revision==="R3"?"村庄 2":null,flagIntervals:revision==="R4"?flagIntervals:null,id:canvas.dataset.m03SurfaceView,origin:target.position.toArray(),
   camera:{position:cam.position.toArray(),projection:cam.projectionMatrix.toArray(),quaternion:cam.quaternion.toArray(),fov:cam.fov},
   clock:hour,quality,physics,canvas:[canvas.width,canvas.height],wholeRender:{calls,triangles,pointLights:lights(scene)},
   residence:geometryStats(target),overlay:geometryStats(overlay),overlayAllLights:lights(overlay),materialsChanged:on?materialsChanged:0});
 }
 return {frame,capture};
}
