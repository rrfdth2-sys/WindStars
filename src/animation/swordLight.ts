import * as T from "three";

// Across-blade coordinate, age and strength are carried by the same mesh for
// a slash or a spiral. Normal blending keeps the edge legible over bright sky.
export function edgeLight() {
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
    uniforms: { gold: { value: 0 }, spiral: { value: 0 } },
    vertexShader: `
      attribute vec3 stroke;
      varying vec3 band;
      void main(){
        band=stroke;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec3 band;
      uniform float gold,spiral;
      float line(float d,float w){
        float aa=min(.09,fwidth(d));
        return 1.-smoothstep(w,w+aa+.001,abs(d));
      }
      void main(){
        float x=band.x,t=band.y;
        float rim=line(x-.887,.022);
        float inside=line(x-(.56+.20*t+.08*sin(t*5.)),.008);
        float thread=line(x-(.34+.52*t*t),.006);
        float body=smoothstep(.04,.86,x)*(1.-smoothstep(.81,1.,x));
        vec3 ink=mix(vec3(.006,.29,.68),vec3(.94,.34,.042),gold);
        vec3 silk=mix(vec3(.02,.94,1.),vec3(1.,.77,.23),gold);
        vec3 col=mix(ink,silk,smoothstep(.34,.88,x));
        col=mix(col,vec3(.94,1.,1.),max(rim,inside*.73));
        col=mix(col,vec3(1.,.76,.27),thread*.92);
        float alpha=body*.64+rim*.95+inside*.48+thread*.54;
        if(spiral>.5){
          col=mix(vec3(.03,.61,.92),vec3(.76,1.,1.),line(x-.18,.075));
          alpha=(1.-x)*.85+line(x-.18,.05)*.67;
        }
        gl_FragColor=vec4(col,clamp(alpha*band.z,0.,1.));
        #include <colorspace_fragment>
      }`,
  });
}

// A single contact sheet. Two wave fronts, a short radial flash and
// broken gold filaments share the footprint of the actual sword hit.
export function swordRipple() {
  const mesh = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      forceSinglePass: true,
      uniforms: { phase: { value: 1 } },
      vertexShader: `
      varying vec2 plane;
      void main(){
        plane=uv*2.-1.;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
      fragmentShader: `
      varying vec2 plane;
      uniform float phase;
      float band(float d,float w){
        return 1.-smoothstep(w,w+min(.026,fwidth(d))+.0001,abs(d));
      }
      void main(){
        float r=length(plane);
        float a=atan(plane.y,plane.x+.00001);
        float t=phase;
        float front=.055+.87*(1.-pow(1.-t,3.));
        float d=front-r;
        float flicker=.5+.5*sin(a*7.+r*16.-t*13.);
        float halo=smoothstep(-.035,.02,d)*(1.-smoothstep(.018,.18,d));
        float rim=band(d,.006);
        float spiral=band(d-.073-.024*sin(3.*a-10.*t),.0025)*smoothstep(.17,.8,flicker);
        float inner=band(r-front*.54,.004)*(1.-t);
        float rays=pow(max(0.,cos(a*12.+.4*sin(a*9.)+.55*r)),12.)*
          (1.-smoothstep(.06,front*.78+.07,r))*(1.-smoothstep(.05,.45,t));
        float spark=(1.-smoothstep(0.,.16,r))*(1.-smoothstep(0.,.3,t));
        float op=halo*.55+rim+spiral+inner*.64+rays*.8+spark;
        vec3 c=mix(vec3(.006,.29,.69),vec3(.06,.91,1.),halo);
        c=mix(c,vec3(.87,1.,1.),max(rim,spark));
        c=mix(c,vec3(1.,.65,.12),max(spiral,rays));
        gl_FragColor=vec4(c,min(1.,op)*(1.-smoothstep(.18,1.,t)));
        #include <colorspace_fragment>
      }`,
    }),
  );
  mesh.visible = false;
  return mesh;
}
