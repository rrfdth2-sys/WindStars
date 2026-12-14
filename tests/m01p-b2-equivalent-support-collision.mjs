import assert from "node:assert/strict";
import {mkdirSync,writeFileSync,readFileSync} from "node:fs";
import {join} from "node:path";
import {createHash} from "node:crypto";
import {withBrowser,manual,ready} from "./browser.mjs";


const out=process.argv[2]||".studio-build/m01p-b2-contact-proof";
mkdirSync(out,{recursive:true});
const extended=false;
const hashes={"visual": "8d0ceecd484dfa2be0dbcaceb8c41f5c2d14457e3486f453dad189bf0893557d", "slab": "4c2c0d9f35e08789b04b47c851ada3392103d62a277ef31aaaafd4baa6a30360", "corrected": "725974449796ffc4a299144db0f3b28a9fd8b14736ff4e54fab3cc61fdc50134"};
const files={visual:process.env.M01P_B2_VISUAL,corrected:process.env.M01P_B2_CORRECTED,slab:process.env.M01P_B2_SLAB};
for(const [name,file] of Object.entries(files)) assert.equal(createHash("sha256").update(readFileSync(file)).digest("hex"),hashes[name]);
await withBrowser(async page=>{
 for(const [k,v] of Object.entries(files))await page.route("**/__b2_"+k+".glb", r=>r.fulfill({contentType:"model/gltf-binary", body:readFileSync(v)}));
 await manual(page);await page.goto("/");await ready(page);
 const result=await page.evaluate(async()=>{
  const {R,T,Physics,step,GLTFLoader}=await import("/tests/m01p-host-deps.ts");
  const loader=new GLTFLoader();
  const models=Object.fromEntries(await Promise.all(["visual","corrected","slab"].map(async k=>[k,(await loader.loadAsync("/__b2_"+k+".glb")).scene])));
  const proof=[];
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
   const deck=fixedBox(X+length/2,Y-.25,Z,length,.5,3.6,0x4d535c);

   const parts={}, swap=variant!=="baseline", sleepers=[];
   for(let s=.25;s<length;s+=.62)
    if(!swap||s+.12<4||s-.12>8) sleepers.push(fixedBox(X+s,Y+.035,Z,.24,.07,1.63,0x775946));
   const rail=(a,b)=>[-halves,halves].map(z=>fixedBox(X+(a+b)/2,Y+.124,Z+z,b-a,.112,railHalfW*2,0xacb3bf));
   const rails=swap?[...rail(0,4),...rail(8,length)]:rail(0,length);
   const mount=g=>{g.position.set(X+4,Y,Z);g.rotation.y=Math.PI/2;g.updateMatrixWorld(true);return g;};
   if(swap){
    if(visible)group.add(mount(models.visual.clone(true)));
    mount(models[variant==="slab"?"slab":"corrected"].clone(true)).traverse(m=>{
     if(!m.isMesh||(variant==="missingRight"&&m.name==="rail_running_right"))return;
     const p=m.geometry.attributes.position,v=V(0,0,0),pts=[];
     for(let i=0;i<p.count;i++)pts.push(...v.fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld).toArray());
     const ind=m.geometry.index?.array??Array.from({length:p.count},(_,i)=>i);
     if(variant==="corrected"&&m.name.startsWith("rail_running_")){
      // Prove the decoded local mesh is the boundary of one box BEFORE replacing its
      // collision representation: eight exact corners, two triangles covering each face.
      const verts=Array.from({length:p.count},(_,i)=>[p.getX(i),p.getY(i),p.getZ(i)]);
      const lo=[0,1,2].map(k=>Math.min(...verts.map(v=>v[k])));
      const hi=[0,1,2].map(k=>Math.max(...verts.map(v=>v[k])));
      const keys=verts.map(v=>v.map((x,k)=>x===lo[k]?0:x===hi[k]?1:9).join(""));
      if(ind.length!==36||keys.some(k=>k.includes("9"))||new Set(keys).size!==8||lo.some((x,k)=>x>=hi[k]))
       throw Error("rail not a cuboid: "+m.name);
      const uniqueFaces=new Map();
      for(let i=0;i<ind.length;i+=3){
       const tri=[keys[ind[i]],keys[ind[i+1]],keys[ind[i+2]]];
       const matches=[0,1,2].filter(k=>tri.every(c=>c[k]===tri[0][k]));
       if(matches.length!==1||new Set(tri).size!==3)throw Error("not a face triangle");
       const k=matches[0], key=k+":"+tri[0][k];if(!uniqueFaces.has(key))uniqueFaces.set(key,[]);
       uniqueFaces.get(key).push(tri);
      }
      if(uniqueFaces.size!==6)throw Error("missing box face");
      for(const tris of uniqueFaces.values()){
       const shared=tris[0].filter(c=>tris[1]?.includes(c));
       if(tris.length!==2||shared.length!==2||[0,1,2].filter(k=>shared[0][k]!==shared[1][k]).length!==2)
        throw Error("not a complete face with shared diagonal");
      }
      const center=V(...lo.map((x,k)=>(x+hi[k])/2)).applyMatrix4(m.matrixWorld);
      const flip=m.getWorldQuaternion(new T.Quaternion()), scale=m.getWorldScale(V(0,0,0));
      if(scale.toArray().some(c=>Math.abs(c-1)>1e-8))throw Error("unexpected non-unit GLB scale");
      const half=hi.map((x,k)=>(x-lo[k])/2);
      if(!proof.some(r=>r.name===m.name))proof.push({name:m.name,lo,hi,vertices:verts.length,triangles:ind.length/3,faces:uniqueFaces.size,centerWorld:center.toArray(),half});
      parts[m.name]=w.createCollider(fixed(C.cuboid(...half),...center.toArray()).setRotation(flip));
     }else{
      parts[m.name||"slab"]=w.createCollider(fixed(C.trimesh(new Float32Array(pts),new Uint32Array(ind)),0,0,0));
     }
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
    if(mover.x-X<6.4||mover.x-X>8.65)return [];
    const wheelRoles=["rearNegZ","rearPosZ","frontNegZ","frontPosZ"];
    const moving=Object.fromEntries([
      ...treads.map((c,i)=>["tread_"+wheelRoles[i],c]),...flanges.map((c,i)=>["flange_"+wheelRoles[i],c]),
      ["hull",hull],...(load?[["cargo",load]]:[])
    ]);
    const fixedRoles={...parts,...Object.fromEntries(rails.map((c,i)=>[swap?["proxyEntryNegZ","proxyEntryPosZ","proxyExitNegZ","proxyExitPosZ"][i]:["proxyFullNegZ","proxyFullPosZ"][i],c])),
     ...Object.fromEntries(sleepers.map((c,i)=>["proxySleeper"+i,c])),deck};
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
    if(envelope.some(t=>[deck,...sleepers,...rails].some(r=>contacts(t,r)>0)))supportLeak++;
    if(bumper&&envelope.some(t=>contacts(t,bumper)>0))barrierTicks++;
    last=Object.fromEntries(Object.entries(parts).map(([id,o])=>[id,[...treads,...flanges,...envelope].map(c=>{
      let n=0,j=0; w.contactPair(c,o,k=>{for(let i=0;i<k.numContacts();i++){n++;j+=Math.max(0,k.contactImpulse(i));}});return [n,j];
    })]));
    const now=sample();
    maxZ=Math.max(maxZ,Math.abs(now.z-Z));minY=Math.min(minY,now.y-Y);
    maxJump=Math.max(maxJump,Math.abs(now.x-previous.x));previous=now;
   };
   for(let i=0;i<50;i++)advance();
   return {last:()=>last,diagnoseSeam,body,sample,advance,sync,group,w,wheelPhase,visualAngles:()=>spokePivots.map(o=>o.rotation.z),stats:()=>({supportTicks,flangeTicks,supportLeak,barrierTicks,maxZ,minY,maxJump})};
  }

 const rows=[];
 for(const variant of ["baseline","corrected","slab","missingRight"]){
  for(const mode of ["brake","coast","guide"]){
   if((variant==="slab"&&mode!=="coast")||(variant==="missingRight"&&mode!=="guide"))continue;
   const shown=variant==="corrected"&&mode==="brake", a=rig(shown,false,60,scene,variant);
   const drive=[];for(let i=0;i<96;i++){a.advance("drive");const m=a.sample();drive.push([m.x-X,m.y-Y,m.z-Z,m.vx,a.last()]);}
   const approach=a.sample(), trace=[], seamContacts=[];let stop;
   for(let i=0;i<250;i++){
    if(mode==="guide"&&i===20)a.body.applyImpulse(V(0,0,-85),true);
    a.advance(mode==="brake"?"brake":"coast");
    const m=a.sample();
    if(!stop&&Math.abs(m.vx)<.04) stop={seconds:(i+1)*step,distance:m.x-approach.x,s:m.x-X};
    trace.push([m.x-X,m.y-Y,m.z-Z,m.vx,a.last()]);
    if(mode==="guide"&&i>=20){const contact=a.diagnoseSeam();if(contact.length)seamContacts.push({tick:i,s:m.x-X,y:m.y-Y,z:m.z-Z,vx:m.vx,contacts:contact});}
    if(shown&&i===45){camera.position.set(X+1.7,Y+2.15,Z+3.2);camera.lookAt(X+5.6,Y+.45,Z);camera.updateMatrixWorld();renderer.render(scene,camera);renderer.getContext().finish();}
   }
   rows.push({variant,mode,mass:a.body.mass(),approach,stop,drive,finish:a.sample(),stats:a.stats(),trace,seamContacts});
   a.w.free();
  }
 }
 return {dt:step,range:[4,8],rotationY:Math.PI/2,proof,rows,hostUnchanged:JSON.stringify([localStorage,sessionStorage,p.toArray(),phys.carriers.length])===old};
 });
 assert(result.hostUnchanged);
 const img=join(out,"b2-segment.png");await page.screenshot({path:img,timeout:90000});
 result.sha256=hashes;result.imageSha256=createHash("sha256").update(readFileSync(img)).digest("hex");
 writeFileSync(join(out,"b2-segment.json"),JSON.stringify(result)+"\n");
}, {viewport:{width:1136,height:540},deviceScaleFactor:1,isMobile:false,hasTouch:false});

