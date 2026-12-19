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
 const palette={
  tile:painter(0x2a5365,0),tileRib:painter(0x326172,2),wall:painter(0xf1d7b7,.78),wood:painter(0x603a2b,2),
  edge:painter(0xc38144,2),stone:painter(0x968779,1.1),red:painter(0x9b422f,2),
  pot:painter(0x466b64,2),lamp:new T.MeshBasicMaterial({color:0xffbb58})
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
 overlay.add(visiblePlaque);
 const bins=new Map<T.Material,T.BufferGeometry[]>();
 function add(g:T.BufferGeometry,key:keyof typeof palette,x:number,y:number,z:number,rot=0){
  if(rot)g.rotateY(rot);
  g.translate(x,y,z);
  const mat=palette[key];const rows=bins.get(mat)??[];rows.push(g);bins.set(mat,rows);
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
 box("wood",3.73,3.35,6.31,1.28,.067,.078);
 const cloth=new T.BufferGeometry(),cp=[[-.47,0,0],[.47,0,0],[.44,-.92,.07],[.43,-1.28,0],[0,-1.07,.10],[-.44,-1.23,.04],[-.45,-.93,.07]];
 cloth.setAttribute("position",new T.Float32BufferAttribute(cp.flat(),3));cloth.setAttribute("uv",new T.Float32BufferAttribute(cp.flatMap(v=>[v[0]+.5,1+v[1]/1.4]),2));
 cloth.setIndex([0,1,2,0,2,6,6,2,4,6,4,5,2,3,4]);cloth.computeVertexNormals();
 add(cloth,"red",3.75,3.32,6.32);
 box("edge",3.75,3.106,6.369,.70,.048,.014);box("edge",3.75,2.67,6.416,.59,.041,.014);
 for(const [mat,rows] of bins){ const g=mergeGeometries(rows);if(!g)throw Error("Surface preview geometry batch"); overlay.add(new T.Mesh(g,mat));for(const row of rows)row.dispose();}
 overlay.visible=false;
 let on=false;
 function frame(cam:T.PerspectiveCamera){
  const enable=canvas.dataset.m03SurfaceStyle==="on";
  if(enable!==on){
   on=enable;overlay.visible=on;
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
  canvas.dataset.m03SurfaceReadback=JSON.stringify({on,id:canvas.dataset.m03SurfaceView,origin:target.position.toArray(),
   camera:{position:cam.position.toArray(),projection:cam.projectionMatrix.toArray(),quaternion:cam.quaternion.toArray(),fov:cam.fov},
   clock:hour,quality,physics,canvas:[canvas.width,canvas.height],wholeRender:{calls,triangles,pointLights:lights(scene)},
   residence:geometryStats(target),overlay:geometryStats(overlay),overlayAllLights:lights(overlay),materialsChanged:on?materialsChanged:0});
 }
 return {frame,capture};
}
