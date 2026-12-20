import * as T from "three";
import { crystal, springCenter } from "../cartography/water/catalog";
import { waters } from "../cartography/water/map";
import type { Physics } from "../physics";

const atDepth=81.55;
type XYZ=[number,number,number];
export function crystalSeepSurvey(rootX:number,roofAt:(x:number,z:number)=>number){
  const y=crystal.points[0][1], startX=springCenter(atDepth),startZ=-atDepth;
  const roof=[-.51,0,.51].map(u=>roofAt(startX+u,startZ));
  if(!roof.every(h=>Number.isFinite(h)&&h>y+6&&h<2.3)||Math.max(...roof)-Math.min(...roof)>.26)
    return null;
  const top=Math.min(...roof)-.028;
  const endZ=-82.10, endX=springCenter(-endZ);
  const target=waters.sample({x:endX,y:y-.04,z:endZ},0);
  if(!target||target.body.id!==crystal.id||target.depth<.18||Math.abs(target.surfaceY-y)>.001)
    return null;
  return {lip:[startX-rootX,top,startZ] as XYZ,impact:[endX-rootX,y+.006,endZ] as XYZ,roof,
    basinY:target.surfaceY,basinDepth:target.depth};
}
function geom(pos:number[],uv:number[],idx:number[]){
  const g=new T.BufferGeometry();
  g.setAttribute("position",new T.Float32BufferAttribute(pos,3));
  g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
  g.setIndex(idx);g.computeVertexNormals();g.computeBoundingSphere();
  return g;
}
function film(base:T.ShaderMaterial,style:"veil"|"impact"){
  const m=base.clone();m.uniforms.clock=base.uniforms.clock;
  const original="gl_FragColor=vec4(col,mix(.6+.3*lace,.31+.39*strands,fall));";
  if(!m.fragmentShader.includes(original))throw Error("Crystal seep shared flow shader contract changed");
  m.fragmentShader=m.fragmentShader.replace(original,style==="veil"
    ? "float lump=.56+.25*sin(v*.27+sin(x*6.3+v*.10))+.17*cos(v*.13+x*16.);"
     +"float pulse=smoothstep(.60,.92,lump); float a=(1.-smoothstep(.20,.50,abs(x-.5)))*(.24+.37*lump);"
     +"vec3 wet=mix(vec3(.23,.40,.46),vec3(.69,.82,.84),.17+.65*pulse); gl_FragColor=vec4(wet,a);"
    : "float rim=1.-smoothstep(.14,.50,abs(x-.5)); float attack=pow(max(0., y),2.); vec3 pale=mix(vec3(.25,.40,.46),vec3(.70,.78,.78),lace*.57); gl_FragColor=vec4(pale,rim*attack*(.10+.26*lace));");
  if(style==="veil")m.vertexShader=`
    uniform float clock;attribute float lanePhase;varying vec2 flowUV;
    void main(){
      float t=-uv.y;flowUV=vec2(uv.x,uv.y+.086*lanePhase);
      float free=smoothstep(.04,.29,t)*(1.-smoothstep(.68,1.,t));
      vec3 p=position;
      p.x+=.09*free*sin(clock*1.1-t*12.+lanePhase);
      p.z+=.064*free*cos(clock*.97-t*10.+lanePhase);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`;
  return m;
}
export function mountCrystalSeep(root:T.Group,phys:Physics,fall:T.ShaderMaterial,surface:T.ShaderMaterial){
  phys.world.updateSceneQueries();
  const roofAt=(x:number,z:number)=>{
    const start=-7.3;
    const h=phys.ray(new T.Vector3(x,start,z),new T.Vector3(0,1,0),13);
    return h<13?start+h:NaN;
  };
  const spec=crystalSeepSurvey(root.position.x,roofAt);
  if(!spec)return null;
  const {lip,impact}=spec;
  const group=new T.Group();group.name="s4/crystal-spring-watercourse";root.add(group);
  group.userData.survey=spec;
  const pos:number[]=[],uv:number[]=[],idx:number[]=[],phase:number[]=[];
  // Separate lanes of unequal sheet width and depth. Measured mouth and
  // landing stay anchored; only the free fall drifts laterally.
  const widths=[.30,.24,.134], phases=[.33,2.11,4.70];
  for(let j=0;j<3;j++){
    const start=pos.length/3;
    for(let i=0;i<=13;i++){
      const u=i/13,t=u*u,group=phases[j],free=Math.sin(Math.PI*u);
      const pinch=.80+.19*Math.sin(u*8.9+group)+.13*Math.sin(u*14.2-group);
      const width=widths[j]*pinch*(.77+.68*t);
      const x=lip[0]+(impact[0]-lip[0])*t+[-.22,.064,.31][j]+free*.22*Math.sin(u*6.8+group);
      const z=lip[2]+(impact[2]-lip[2])*t+[-.08,.08,.02][j]+free*.18*Math.sin(u*5.8+group);
      const y=lip[1]+(impact[1]-lip[1])*t;
      for(const side of [-1,0,1]){
        pos.push(x+width*side,y,z+free*(side*.067+(1-Math.abs(side))*.095)*Math.cos(u*7.3+group));
        uv.push((side+1)*.5,-u);phase.push(group);
      }
      if(i)for(let side=0;side<2;side++){
        const k=start+3*i+side;idx.push(k-3,k,k-2,k-2,k,k+1);
      }
    }
  }
  const veilMesh=geom(pos,uv,idx);
  veilMesh.setAttribute("lanePhase",new T.Float32BufferAttribute(phase,1));
  const veil=new T.Mesh(veilMesh,film(fall,"veil"));
  veil.name="s4/crystal-fall-feathered";group.add(veil);
  // Short dispersed wet landing is on the old shared water plane, exactly,
  // and extends down the existing crystalline creek. No collider is added.
  const landing:number[]=[],luv:number[]=[],li:number[]=[];
  for(let j=0;j<6;j++){
    const d=-impact[2]+j*.26,x=springCenter(d)-root.position.x,half=.43+j*.052;
    for(const s of [-1,1]){
      landing.push(x+s*half,impact[1]+.004,-d);luv.push(s>0?1:0,1-j/5);
    }
    if(j)li.push(j*2-2,j*2,j*2-1,j*2-1,j*2,j*2+1);
  }
  const wet=new T.Mesh(geom(landing,luv,li),film(surface,"impact"));
  wet.name="s4/crystal-fall-landing";wet.renderOrder=2;group.add(wet);
  // A shallow, irregular shaded cut *under* the existing ceiling. This is
  // one continuous matte mineral lip with no shelves projecting into play.
  const rim:XYZ[]=[
    [lip[0]-.78,lip[1]-.023,lip[2]-.27],
    [lip[0]-.51,lip[1]+.013,lip[2]-.42],
    [lip[0]+.36,lip[1]+.011,lip[2]-.36],
    [lip[0]+.70,lip[1]-.022,lip[2]-.16],
    [lip[0]+.71,lip[1]-.057,lip[2]+.12],
    [lip[0]+.28,lip[1]-.095,lip[2]+.19],
    [lip[0]-.25,lip[1]-.125,lip[2]+.205],
    [lip[0]-.68,lip[1]-.073,lip[2]+.10],
  ];
  const a:number[]=[],b:number[]=[],ix:number[]=[];
  a.push(lip[0]-.062,lip[1]-.101,lip[2]+.055);b.push(.97,.5);
  for(const [j,r] of rim.entries()){
    a.push(...r);b.push(j>=4?.51:.16,.5);
    ix.push(0,j+1,1+(j+1)%rim.length);
  }
  const patina=new T.ShaderMaterial({
    side:T.DoubleSide,transparent:true,depthWrite:false,uniforms:{slate:{value:new T.Color(0x223244)}},
    vertexShader:`varying float blend;void main(){blend=uv.x;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform vec3 slate;varying float blend;void main(){
      gl_FragColor=vec4(slate,blend);
      #include <colorspace_fragment>
    }`,
  });
  const seam=new T.Mesh(geom(a,b,ix),patina);seam.name="s4/crystal-fall-wet-seam";seam.renderOrder=4;group.add(seam);
  return group;
}
