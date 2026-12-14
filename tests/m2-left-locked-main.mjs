import assert from "node:assert/strict";
import {mkdirSync,writeFileSync,readFileSync} from "node:fs";
import {join} from "node:path";
import {createHash} from "node:crypto";
import {withBrowser,manual,ready} from "./browser.mjs";


const out=process.argv[2]||".studio-build/m01p-b2-contact-proof";
mkdirSync(out,{recursive:true});
const extended=false;
const hashes={"visual":"2f79f20612ca22d2a009cfa886b6a2bc477fa7cb7594b601b58755b3d34e8df3","corrected":"1f3c78f4cae42da4822cdd0ab86dd3c8128bb6cf927e60ed51afce3992a62634"};
const files={visual:process.env.M01M_MAIN_VISUAL,corrected:process.env.M01M_MAIN_COLLISION};
for(const [name,file] of Object.entries(files)) assert.equal(createHash("sha256").update(readFileSync(file)).digest("hex"),hashes[name]);
await withBrowser(async page=>{
 for(const [k,v] of Object.entries(files))await page.route("**/__b2_"+k+".glb", r=>r.fulfill({contentType:"model/gltf-binary", body:readFileSync(v)}));
 await manual(page);await page.goto("/");await ready(page);
 const result=await page.evaluate(async()=>{
  const {R,T,Physics,step,GLTFLoader}=await import("/tests/m01p-host-deps.ts");
  const loader=new GLTFLoader();
  const models=Object.fromEntries(await Promise.all(["visual","corrected"].map(async k=>[k,(await loader.loadAsync("/__b2_"+k+".glb")).scene])));
  const {scene,camera,renderer,phys,p}=debug;
  const old=JSON.stringify([localStorage,sessionStorage,p.toArray(),phys.carriers.length]);
  const Y=142, Z=31, X=-32, length=28, railHalfW=.03, railY=.18, halves=.53;
  const V=(x,y,z)=>new T.Vector3(x,y,z);
  const q=new T.Quaternion().setFromAxisAngle(V(1,0,0),Math.PI/2);
  const fixed=(v,x,y,z)=>v.setTranslation(x,y,z).setFriction(0).setRestitution(0);
  const C=R.ColliderDesc;
  function rig(visible=false,hazard=false,cargoMass=60,parent=scene,variant="baseline"){
   const physics=new Physics(), w=physics.world;
   if(Math.abs(w.timestep-step)>.000001)throw Error("wrong existing WindStars Physics dt");
   // Rendering is a one-way copy of the simulated body pose.
   // The only position write is initial placement on body creation.
   const group=new T.Group();const cart=new T.Group();group.add(cart);if(visible)parent.add(group);
   function mesh(parent,geo,color,x,y,z,rot){
    if(!visible)return;
    const m=new T.Mesh(geo,new T.MeshBasicMaterial({color}));m.position.set(x,y,z);
    if(rot)m.quaternion.copy(rot);parent.add(m);return m;
   }
   function fixedBox(x,y,z,sx,sy,sz,clr){
    mesh(group,new T.BoxGeometry(sx,sy,sz),clr,x,y,z);
    return w.createCollider(fixed(C.cuboid(sx/2,sy/2,sz/2),x,y,z));
   }
   const S0=4,S1=10.9;
   const floor=(s0,s1)=>fixedBox(X+(s0+s1)/2,Y-.25,Z,s1-s0,.5,3.6,0x4d535c);
   const deck=variant==="baseline"?[floor(0,length)]:[floor(0,S0),floor(S1,length)];

   const parts={}, swap=variant!=="baseline", sleepers=[];
   for(let s=.25;s<length;s+=.62)
    if(!swap||s+.12<S0||s-.12>S1) sleepers.push(fixedBox(X+s,Y+.035,Z,.24,.07,1.63,0x775946));
   const rail=(a,b)=>[-halves,halves].map(z=>fixedBox(X+(a+b)/2,Y+.124,Z+z,b-a,.112,railHalfW*2,0xacb3bf));
   const rails=swap?[...rail(0,S0),...rail(S1,length)]:rail(0,length);
   const mount=g=>{g.position.set(X+S0,Y,Z);g.rotation.y=Math.PI/2;g.updateMatrixWorld(true);return g;};
   if(swap){
    if(visible)group.add(mount(models.visual.clone(true)));
    mount(models.corrected.clone(true)).traverse(m=>{
     if(!m.isMesh||(variant==="missingNose"&&m.name==="frog_nose_right"))return;
     const p=m.geometry.attributes.position,v=V(0,0,0),pts=[];
     for(let i=0;i<p.count;i++)pts.push(...v.fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld).toArray());
     const ind=m.geometry.index?.array??Array.from({length:p.count},(_,i)=>i);
     parts[m.name||"slab"]=w.createCollider(fixed(C.trimesh(new Float32Array(pts),new Uint32Array(ind)),0,0,0));
    });
   }
   const bumper=hazard?fixedBox(X+7.4,Y+.72,Z,.48,1.44,1.38,0xb94831):null;
   const body=w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(X+2.55,Y+.805,Z)
    .setCanSleep(false).setCcdEnabled(true).lockRotations());
   function cartBox(x,y,z,sx,sy,sz,color,mass){
    mesh(cart,new T.BoxGeometry(sx,sy,sz),color,x,y,z);
    return w.createCollider(fixed(C.cuboid(sx/2,sy/2,sz/2),x,y,z).setMass(mass),body);
   }
   const hull=cartBox(0,-.16,0,2.40,.68,1.24,0x835444,220);
   const load=cargoMass ? cartBox(0,.413,0,2.04,.50,1.03,0xd69556,cargoMass) : null;
   const envelope=load?[hull,load]:[hull];
   const spokePivots=[];
   function rollingCylinder(x,z,r,half,color){
    mesh(cart,new T.CylinderGeometry(r,r,half*2,24),color,x,-.46,z,q);
    if(visible&&r===.16){
      const pivot=new T.Group();pivot.position.set(x,-.46,z+Math.sign(z)*(half+.005));
      cart.add(pivot);spokePivots.push(pivot);
      mesh(pivot,new T.BoxGeometry(.024,.205,.01),0xaf8150,0,0,0);
    }
    return w.createCollider(fixed(C.cylinder(half,r),x,-.46,z).setRotation(q).setMass(0),body);
   }
   const treads=[],flanges=[];
   for(const x of [-.78,.78])for(const side of [-1,1]){
    treads.push(rollingCylinder(x,side*halves,.16,.06,0x344458));
    flanges.push(rollingCylinder(x,side*.454,.212,.022,0xadb9c2));
   }
   const sample=()=>({x:body.translation().x,y:body.translation().y,z:body.translation().z,vx:body.linvel().x,vz:body.linvel().z});
   const initialX=body.translation().x;
   const wheelPhase=()=>-(body.translation().x-initialX)/.16;
   const sync=()=>{
    cart.position.copy(body.translation());cart.quaternion.copy(body.rotation());
    for(const pivot of spokePivots)pivot.rotation.z=wheelPhase();
   };
   const contacts=(a,b)=>{
    let m=0;
    if(a&&b)w.contactPair(a,b,k=>{m+=k.numContacts();});
    return m;
   };
   let supportTicks=0,flangeTicks=0,supportLeak=0,barrierTicks=0,maxZ=0,minY=Infinity,maxJump=0,previous=sample();
   let last={};
   const diagnoseSeam=()=>{
    const mover=sample();
    const wheelRoles=["rearNegZ","rearPosZ","frontNegZ","frontPosZ"];
    const moving=Object.fromEntries([
      ...treads.map((c,i)=>["tread_"+wheelRoles[i],c]),...flanges.map((c,i)=>["flange_"+wheelRoles[i],c]),
      ["hull",hull],...(load?[["cargo",load]]:[])
    ]);
    const fixedRoles={...parts,...Object.fromEntries(rails.map((c,i)=>[swap?["proxyEntryNegZ","proxyEntryPosZ","proxyExitNegZ","proxyExitPosZ"][i]:["proxyFullNegZ","proxyFullPosZ"][i],c])),
     ...Object.fromEntries(sleepers.map((c,i)=>["proxySleeper"+i,c])),...Object.fromEntries(deck.map((c,i)=>["deck_"+i,c]))};
   
    const rows=[];
    const coord=v=>[v.x-X,v.y-Y,v.z-Z];
    const localToWorld=(v,which)=>{
      if(!v)return null;
      const tr=which.translation(),rt=which.rotation();
      return coord(V(v.x,v.y,v.z).applyQuaternion(new T.Quaternion(rt.x,rt.y,rt.z,rt.w)).add(V(tr.x,tr.y,tr.z)));
    };
    for(const [movingRole,a] of Object.entries(moving))for(const [fixedRole,b] of Object.entries(fixedRoles))w.contactPair(a,b,(m,flipped)=>{
     const n=m.normal();
     const contacts=Array.from({length:m.numContacts()},(_,i)=>({
      distance:m.contactDist(i),normalImpulse:m.contactImpulse(i),
      a:localToWorld(flipped?m.localContactPoint2(i):m.localContactPoint1(i),a),
      b:localToWorld(flipped?m.localContactPoint1(i):m.localContactPoint2(i),b)
     }));
     const solver=Array.from({length:m.numSolverContacts()},(_,i)=>({point:coord(m.solverContactPoint(i)),distance:m.solverContactDist(i)}));
     if(contacts.length||solver.length)rows.push({movingRole,fixedRole,flipped,normalRaw:[n.x,n.y,n.z],contacts,solver});
    });
    return rows;
   };
   const advance=(mode="coast",brakeBudget=900)=>{
    const v=body.linvel().x, m=body.mass(), sign=Math.sign(v);
    body.resetForces(true);
    // Empirical rolling resistance, not a wheel-torque/suspension simulation.
    const drag=sign*Math.min(Math.abs(v)*m/step,108+34*Math.abs(v));
    const brake=mode==="brake"?sign*Math.min(brakeBudget,Math.max(0,Math.abs(v)*m/step-Math.abs(drag))):0;
    const traction=mode==="drive"?640:0;
    // The optional, separately audited A adapter requests net acceleration only.
    // A bounded motor compensates calibrated drag; solver alone advances pose.
    const motor=typeof mode==="number"?Math.max(-900,Math.min(640,mode*m+drag)):traction;
    body.addForce(V(motor-drag-brake,0,0),true);
    w.step();sync();
    if(treads.some(t=>rails.some(r=>contacts(t,r)>0)))supportTicks++;
    if(flanges.some(t=>rails.some(r=>contacts(t,r)>0)))flangeTicks++;
    if(envelope.some(t=>[...deck,...sleepers,...rails].some(r=>contacts(t,r)>0)))supportLeak++;
    if(bumper&&envelope.some(t=>contacts(t,bumper)>0))barrierTicks++;
    last=Object.fromEntries(Object.entries(parts).map(([id,o])=>[id,[...treads,...flanges,...envelope].map(c=>{
      let n=0,j=0; w.contactPair(c,o,k=>{for(let i=0;i<k.numContacts();i++){n++;j+=Math.max(0,k.contactImpulse(i));}});return [n,j];
    })]));
    const now=sample();
    maxZ=Math.max(maxZ,Math.abs(now.z-Z));minY=Math.min(minY,now.y-Y);
    maxJump=Math.max(maxJump,Math.abs(now.x-previous.x));previous=now;
   };
   for(let i=0;i<50;i++)advance();
   return {last:()=>last,diagnoseSeam,sections:Object.keys(parts),sampleSupport:()=>treads.map(t=>[...rails,...Object.entries(parts).filter(([key])=>key.endsWith("_left")||key.endsWith("_right")).map(([,v])=>v)].some(r=>contacts(t,r)>0)),body,sample,advance,sync,group,w,wheelPhase,visualAngles:()=>spokePivots.map(o=>o.rotation.z),stats:()=>({supportTicks,flangeTicks,supportLeak,barrierTicks,maxZ,minY,maxJump})};
  }

 const rows=[];
 for(const variant of ["baseline","locked-main","missingNose"]){
  const shown=variant==="locked-main";
  const a=rig(shown,false,60,scene,variant);
  const trace=[];let stopSet=false, settled=0, rendered=false;
  for(let tick=0;tick<620;tick++){
   const v=a.sample(),s=v.x-X;
   if(s>=12)stopSet=true;
   const cmd=stopSet?Math.max(-2.6,-Math.max(0,v.vx)/step):Math.min(1.5,Math.max(-2.6,(2.5-v.vx)/step));
   a.advance(cmd);const q=a.sample(),p=q.x-X;
   const edges=[4,5,6.12,8.8182520564,8.9982520564,9.2382520564,9.4182520564,10.9];
   const events=edges.some(k=>Math.abs(p+.78-k)<.16||Math.abs(p-.78-k)<.16)?a.diagnoseSeam():[];
   trace.push({tick,s:p,front:p+.78,rear:p-.78,y:q.y-Y,z:q.z-Z,vx:q.vx,vz:q.vz,
    supported:a.sampleSupport(),roles:a.last(),events,cmd,stopSet});
   if(shown&&!rendered&&p>9.75){
    camera.position.set(X+7.25,Y+2.35,Z+3.8);camera.lookAt(X+9.85,Y+.46,Z);
    camera.updateMatrixWorld();renderer.render(scene,camera);renderer.getContext().finish();rendered=true;
   }
   settled=stopSet&&Math.hypot(q.vx,q.vz)<=.001?settled+1:0;
   if(settled>=12||q.y-Y<.4||Math.abs(q.z-Z)>.42)break;
  }
  if(shown&&!rendered){
   const p=a.sample().x;camera.position.set(p-3.5,Y+2.4,Z+4);camera.lookAt(p,Y+.4,Z);
   camera.updateMatrixWorld();renderer.render(scene,camera);renderer.getContext().finish();
  }
  rows.push({variant,trace,sections:a.sections,mass:a.body.mass(),final:a.sample(),stats:a.stats()});a.w.free();
 }
 return {dt:step,range:[4,10.9],assembly:"locked MAIN, separate authored triangle roles, no test deck under candidate",rotationY:Math.PI/2,
  rows,hostUnchanged:JSON.stringify([localStorage,sessionStorage,p.toArray(),phys.carriers.length])===old,notRun:["diverge","turnout switching","A2 or mechanical locks","grade","player/rider","lateral disturbance qualification","Android","production"]};
 });
 assert(result.hostUnchanged);
 const img=join(out,"m2-left-locked-main-webgl.png");await page.screenshot({path:img,timeout:90000});
 result.sha256=hashes;result.imageSha256=createHash("sha256").update(readFileSync(img)).digest("hex");
 writeFileSync(join(out,"m2-left-locked-main.json"),JSON.stringify(result)+"\n");
}, {viewport:{width:1136,height:540},deviceScaleFactor:1,isMobile:false,hasTouch:false});
