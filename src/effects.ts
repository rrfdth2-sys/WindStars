import {edgeLight,swordRipple} from "./animation/swordLight";
import { driveBeat,charges,beat,airBeat } from "./animation/beats";
import * as T from "three";
import { group, mesh, glow, V } from "./art";
import { PI, cos, sin, clamp } from "./land";
import { gust } from "./nature";
export class Effects {
  pool = new T.InstancedMesh(
    new T.OctahedronGeometry(1),
    new T.MeshBasicMaterial(),
    384,
  );
  data = Array.from({ length: 384 }, () => ({
    p: new V(),
    v: new V(),
    life: 0,
    color: 0,
    spark: false,
  }));
  cursor = 0;
  wave = new T.Mesh(
    new T.TorusGeometry(1, 0.012, 6, 80),
    new T.MeshBasicMaterial({ transparent: true }),
  );
  rune = new T.Group();
  light = new T.PointLight(0x73fdff, 0, 18);
  private trace = new Float32Array(49*6);
  private fading = new Float32Array(12);
  private history = new Float32Array(12*6);
  private flash=false;
  ripple=swordRipple();
  private sparkUp=new V(0,1,0);
  private sparkAxis=new V();
  private mote=new T.Object3D();
  private origin=new V();
  private top=new V();
  private count=0;
  private prior="";
  // Three strands of faceted light climb the actual blade. One draw call
  // only while charging, no particle allocations or extra point lights.
  private gathering = new T.InstancedMesh(
    new T.OctahedronGeometry(1),
    new T.MeshBasicMaterial({transparent:true,depthWrite:false}), 36);
  private chargeLight(bone:T.Object3D,name:string,t:number,power:number){
    const holding=name==="charge",release=name==="heavy"&&t<.22;
    const light=this.gathering;
    light.visible=(holding&&t>.215)||release;
    if(!light.visible)return;
    const phase=holding?t+.12:charges[(power||1)-1].at+t;
    const count=phase>=charges[2].at?36:phase>=charges[1].at?24:12;
    light.material.opacity=holding?clamp((t-.215)*10):1-t/.22;
    bone.updateWorldMatrix(true,false);
    light.matrix.copy(bone.matrixWorld);
    light.matrixWorldNeedsUpdate=true;
    light.count=count;
    const m=this.mote;
    for(let i=0;i<count;i++){
      const u=(t*1.6+i/12)%1;
      const a=2*PI*(u*.86+t*.43+Math.floor(i/12)/3);
      const r=(.042+.09*(1-u))*(release?1+5*t:1);
      m.position.set(r*cos(a),.22+.84*u,r*sin(a));
      m.rotation.set(.45*cos(a),0,.45*sin(a));
      m.scale.set(.015,.048,.015).multiplyScalar(.28+.8*sin(u*PI));
      m.updateMatrix();
      light.setMatrixAt(i,m.matrix);
    }
    light.instanceMatrix.needsUpdate=true;
  }
  swing = new T.Mesh(
    new T.BufferGeometry(),
    edgeLight(),
  );
  age = 3;
  size = 0;

  constructor(scene: T.Scene) {
    const geo=this.swing.geometry,indices:number[]=[];
    for(let i=0;i<96;i+=2)indices.push(i,i+1,i+2,i+1,i+3,i+2);
    geo.setIndex(indices);
    geo.setAttribute("position",new T.BufferAttribute(this.trace,3).setUsage(T.DynamicDrawUsage));
    geo.setAttribute("stroke",new T.BufferAttribute(new Float32Array(this.trace.length),3).setUsage(T.DynamicDrawUsage));
    this.swing.visible=false;
    this.swing.layers.set(1);
    this.swing.frustumCulled=false;
    this.pool.frustumCulled = false;
    const light=this.gathering;
    light.frustumCulled=light.matrixAutoUpdate=light.visible=false;
    light.layers.set(1);
    for(let i=0;i<36;i++)light.setColorAt(i,new T.Color([0x8bffff,0xffc360,0xfff6c5][Math.floor(i/12)]));
    scene.add(light,this.pool, this.wave, this.light, this.rune, this.swing,this.ripple);
    this.wave.rotation.x = -PI / 2;
    const mat = new T.MeshBasicMaterial({ color: 0x91faff });
    for (let r of [1, 3.6, 3.89])
      mesh(this.rune, new T.TorusGeometry(r, 0.026, 5, 72), mat).rotation.x =
        PI / 2;
    for (let i = 0; i < 12; i++) {
      let a = (i * PI) / 6,
        m = mesh(
          this.rune,
          new T.OctahedronGeometry(0.26),
          mat,
          cos(a) * 3.1,
          0,
          sin(a) * 3.1,
        );
      m.rotation.y = -a;
      m.scale.set(2, 0.21, 0.59);
      let ray = mesh(
        this.rune,
        new T.BoxGeometry(3.9, 0.034, 0.036),
        mat,
        cos(a) * 1.99,
        0,
        sin(a) * 1.99,
      );
      ray.rotation.y = -a + 0.54;
    }
  }
  emit(at: T.Vector3, color: number, n: number, power: number, spark=false) {
    for (let j = 0; j < n; j++) {
      let i = this.cursor++ % this.data.length,
        d = this.data[i],
        a = j * 2.4;
      d.p.copy(at);
      d.spark=spark;
      d.v
        .set(sin(a), Math.random() * 0.94, cos(a))
        .multiplyScalar(power * (0.32 + Math.random() * 0.74));
      d.life = spark ? .125+Math.random()*.205 : .48+Math.random()*.61;
      if(spark) d.v.y+=.52;
      this.pool.setColorAt(i, new T.Color(color));
    }
    if (this.pool.instanceColor) this.pool.instanceColor.needsUpdate = true;
  }
  bladeImpact(p:T.Vector3,normal?:T.Vector3,radius=3.2){
    this.flash=true;
    this.age=0;
    this.size=radius;
    this.wave.position.copy(p);
    this.ripple.position.copy(p);
    this.ripple.position.y+=.042;
    this.ripple.quaternion.setFromUnitVectors(this.sparkAxis.set(0,0,1),normal??this.sparkUp);
    this.ripple.scale.setScalar(this.size);
    this.light.position.copy(p);
    this.light.position.y+=.42;
    this.light.color.set(0x7bf3ff);
    this.emit(this.ripple.position,0x4ddffa,22,6.2,true);
    this.emit(this.ripple.position,0xffcf68,12,4.6,true);
  }
  pulse(p: T.Vector3, size: number, c: number) {
    this.flash=false;
    this.wave.position.copy(p);
    this.wave.position.y += 0.32;
    this.wave.material.color.set(c);
    this.size = size;
    this.age = 0;
    this.emit(this.wave.position, c, 80, size * 1.48);
    this.light.position.copy(p);
    this.light.position.y += 1.7;
    this.light.color.set(c);
  }
  // One reusable ribbon. Samples are endpoints from the completed skin pose.
  // Fold the same strip at the tip for two tapered lines. The helix
  // follows the real hand around the fall axis, even if the camera orbits.
  private spiralTrace(bone:T.Object3D, root:T.Vector3, weight:number){
    this.count=0;
    this.swing.material.uniforms.spiral.value=1;
    this.prior="spiral";
    const fade=T.MathUtils.smoothstep(weight,.46,.94);
    this.swing.visible=fade>0;
    if(!fade)return;
    bone.localToWorld(this.top.set(0,1.045,0));
    const offset=Math.atan2(this.top.x-root.x,this.top.z-root.z);
    const geo=this.swing.geometry,c=geo.attributes.stroke;
    for(let i=0;i<=48;i++){
      const u=Math.abs(i-24)/24, k=i*2;
      const angle=offset-5.8*u+(i<24?PI:0);
      const radius=.72*Math.sqrt(u);
      const x=this.top.x+(root.x-this.top.x)*u+sin(angle)*radius;
      const z=this.top.z+(root.z-this.top.z)*u+cos(angle)*radius;
      const y=this.top.y+u*3.16;
      const width=Math.sin(PI*u)*.14;
      const glow=fade*(1-u)*(i<24?.9:1.62);
      const p=k*3;
      this.trace[p]=x;
      this.trace[p+1]=y;
      this.trace[p+2]=z;
      this.trace[p+3]=x+sin(angle)*width*.46;
      this.trace[p+4]=y+width;
      this.trace[p+5]=z+cos(angle)*width*.46;
      c.setXYZ(k,0,u,glow);
      c.setXYZ(k+1,1,u,glow);
    }
    c.needsUpdate=geo.attributes.position.needsUpdate=true;
    geo.setDrawRange(0,48*6);
  }
  traceBlade(bone:T.Object3D,name:string,t:number,dt:number,spiral?:{active:boolean,invert:number,planted?:boolean},root?:T.Vector3,power=1){
    if(!dt)return;
    this.chargeLight(bone,name,t,power);
    if (spiral?.active && root) return this.spiralTrace(bone,root,spiral.planted?0:spiral.invert);
    const aerial = airBeat(name),drive=driveBeat(name);
    const skill=name==="heavy" || !!aerial;
    const center=aerial?.contact ?? (skill?charges[(power||1)-1].contact:(beat(name)?.contact??0));
    const active=drive?t>drive.delay+.046&&t<drive.contact+.052:name==="plungePrep" ? t>.085 : name==="plunge" ? t<.34 :
      (skill || name.startsWith("slash")) && Math.abs(t-center)<(skill?.165:.158);
    const continuous=name==="plunge" && this.prior==="plungePrep";
    if(this.prior!==name && !continuous || dt>.1)this.count=0;
    this.prior=name;
    for(let i=0;i<this.count;i++)this.fading[i]+=dt;
    while(this.count&&this.fading[this.count-1]>.15)this.count--;
    const history=this.history;
    if(active){
      if(drive){
        // Span across the advancing tip. A root-to-tip strip collapses
        // when the sword is moving parallel to its edge.
        const width=.115*Math.sin(Math.PI*clamp((t-drive.delay)/(drive.pulse+.068)));
        bone.localToWorld(this.origin.set(width,.89,-width*.61));
        bone.localToWorld(this.top.set(-width,1.078,width*.61));
      }else{
        bone.localToWorld(this.origin.set(0,.31,0));
        bone.localToWorld(this.top.set(0,1.078,0));
      }
      this.count=Math.min(12,this.count+1);
      this.fading.copyWithin(1,0,11);
      this.fading[0]=0;
      history.copyWithin(6,0,66);
      this.origin.toArray(history,0);
      this.top.toArray(history,3);
    }
    this.swing.visible=this.count>1;
    if(!this.swing.visible)return;
    const geo=this.swing.geometry,c=geo.attributes.stroke;
    this.swing.material.uniforms.spiral.value=0;
    this.swing.material.uniforms.gold.value=name==="thrust"||name==="heavy"||name==="slash4"||name==="wheelCut"?.83:
      name==="slash2"||name==="chase"?.27:0;
    // Four sections per pair smooth a fast tip across sparse samples.
    // The inside edge closes up toward the tail and the outside follows
    // the actual blade length (including the wall clearance correction).
    const last=this.count-1, sections=last*4;
    for(let i=0;i<=sections;i++){
      const j=Math.min(last-1,i>>2),u=i*.25-j;
      const age=T.MathUtils.lerp(this.fading[j],this.fading[j+1],u)/.15;
      const a=Math.max(0,j-1)*6,b=j*6,e=b+6,f=Math.min(last,j+2)*6;
      const p=i*6;
      for(let k=0;k<6;k++){
        const from=history[b+k],to=history[e+k];
        const m0=.5*(to-history[a+k]),m1=.5*(history[f+k]-from);
        this.trace[p+k]=from+u*(m0+u*(3*(to-from)-2*m0-m1+u*(2*(from-to)+m0+m1)));
      }
      const taper=.68*age*age;
      for(let k=0;k<3;k++)this.trace[p+k]+=taper*(this.trace[p+k+3]-this.trace[p+k]);
      const alpha=(1-age*age)*(skill?1.1:.96);
      c.setXYZ(i*2,0,age,alpha);
      c.setXYZ(i*2+1,1,age,alpha);
    }
    c.needsUpdate=geo.attributes.position.needsUpdate=true;
    geo.setDrawRange(0,sections*6);
  }
  draw(dt: number, p: T.Vector3, cast: boolean) {
    this.age += dt;
    let u = this.age / 0.66;
    this.wave.visible = !this.flash && u < 1;
    this.ripple.visible = this.flash && u < 1;
    this.ripple.material.uniforms.phase.value=clamp(u);
    this.wave.scale.setScalar(0.02 + this.size * Math.min(1, u));
    this.wave.material.opacity = 1 - clamp(u);
    this.rune.visible = cast;
    this.rune.position.copy(p);
    this.rune.position.y += 0.075;
    this.rune.rotation.y += dt * 2;
    this.light.intensity = cast ? 19 : this.flash ? 8*(1-clamp(u*3)) : 42 * (1 - clamp(u));
    gust.value.set(
      this.wave.position.x,
      this.wave.position.z,
      this.wave.scale.x,
      1 - clamp(u),
    );
    const m = this.mote;
    this.data.forEach((d, i) => {
      if (d.life > 0) {
        d.life -= dt;
        d.p.addScaledVector(d.v, dt);
        d.v.y -= dt * 10;
        m.position.copy(d.p);
        if(d.spark){
          m.scale.set(.012,.024+d.v.length()*.014,.012).multiplyScalar(clamp(d.life*10));
          m.quaternion.setFromUnitVectors(this.sparkUp,this.sparkAxis.copy(d.v).normalize());
        }else{
          m.scale.set(.038,.159,.038).multiplyScalar(clamp(d.life*4));
          m.rotation.set(0,0,i+d.life*5);
        }
      } else m.scale.setScalar(0);
      m.updateMatrix();
      this.pool.setMatrixAt(i, m.matrix);
    });
    this.pool.instanceMatrix.needsUpdate = true;
  }
}
