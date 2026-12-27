// Read-only diagnostics on the test host. The timed pass does not install Vite probes.
import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const vec=p=>[p.x,p.y,p.z],diff=(a,b)=>a.map((x,i)=>x-b[i]);
const handle=h=>Buffer.from(new Float64Array([h]).buffer).toString('hex');
const f=Math.fround,mm=x=>Math.round(1000*x);
export function observeSource(src,id){
 const put=(key,value)=>{
   assert.equal(src.split(key).length,2,key);src=src.replace(key,()=>value);
 };
 if(id.endsWith('/world/local-index.ts')){
   put('if(++changes>256)return false;', 'globalThis.watch90?.move(c,old,j,p,radius);if(++changes>256)return false;');
   put('return false;\n      }\n      return true;\n    }))return;', 'globalThis.watch90?.veto(c,leaf,name,box,ray,exclude,args);return false;\n      }\n      return true;\n    }))return;');
   put('const step=due;', 'globalThis.watch90?.beforeUpdate(due,invalid,age);const step=due;');
   put('rebuild.apply(this,args);\n      age=0;', 'rebuild.apply(this,args);\n      globalThis.watch90?.afterUpdate();age=0;');
   if(src.includes('continue; // stand90'))put('continue; // stand90','{globalThis.watch90?.skip(c);continue;} // stand90');
   return src;
 }
 if(id.endsWith('/cartography/m02-transfer-native-fixture.ts')){
   put('const norm=(p:RailVec)', 'globalThis.physical90=physical;const norm=(p:RailVec)');
   return src;
 }
 if(id.endsWith('/cartography/m02-docked-passenger.local.ts')){
   put('const ready=()=>{const b=read();','const ready=()=>{const b=read();globalThis.watch90?.ready(b);');
   return src;
 }
}
export function install(ctx,rows,report,trace,code){
 const {T,phys,R,game,hero,canvas:c,scene,nature}=ctx,w=phys.world,cap=phys.capsule,body=phys.body;
 const V=T.Vector3,now=()=>performance.now(),i=()=>rows.length+1;
 const colName=x=>x===cap?'player':globalThis.physical90?.get(x?.handle)?.id?.replace('m02.ridge-tide.exchange.','')??(x?'other':'miss');
 const sealed=()=>c.__p0SealedRead(),local=()=>c.__p0LocalRead(),data=()=>JSON.parse(c.dataset.m02Coach||'null');
 let cur,wall,version,stamp,queries,pose,plate,carrier,restore=0;
 const clock=report.clock=[],steps=report.detail=[],stream=report.stream=[],visual=report.visual=[],buttons=report.buttons=[];
 const focus=()=>i()>=3583&&i()<=3883;
 const active=()=>trace&&focus();
 const rig=()=>globalThis.physical90;
 const item=()=>cur??=( {i:i(),moves:[],veto:[],build:[],rays:[],ready:[],skip:0,trees:[],solve:[],writes:[]} );
 const rootCam=()=>[hero.root.position.toArray(),hero.root.quaternion.toArray(),...[-1,1].flatMap(s=>['thigh','calf','foot'].map(k=>hero.bone(k+s).quaternion.toArray()))];
 const clocked=(obj,key,which)=>{
   const fn=obj[key];assert.equal(typeof fn,'function');
   obj[key]=function(...a){
     if(!focus())return fn.apply(this,a);
     const row=item(),t0=now(),v=fn.apply(this,a),t1=now();row[which].push(t1-t0);return v;
   };
 };
 clocked(w.queryPipeline.raw,'update','trees');
 clocked(w.physicsPipeline.raw,'step','solve');
 const bit=cap.setEnabled;
 if(trace)cap.setEnabled=function(on){if(active())item().writes.push(['enabled',on]);return bit.call(this,on)};
 if(trace)for(const key of ['setTranslation','setNextKinematicTranslation']){
   const fn=body[key];body[key]=function(...a){if(active()&&i()<3619)item().writes.push([key,vec(a[0])]);return fn.apply(this,a)};
 }
 const indices=JSON.parse(read(join(code,'src/world/plots.json')));
 const shape=x=>{
   const type=R.ShapeType[x.shapeType()],p=vec(x.translation()),actual={type,id:handle(x.handle),p,enabled:x.isEnabled(),sensor:x.isSensor(),parent:x.parent()!==null};
   if(type==='Cylinder'){
     const r=x.radius(),h=x.halfHeight(),matches=nature.blockers.flatMap(([a,b,rad,lo,hi],j)=>
       f(a)===p[0]&&f(b)===p[2]&&f(rad)===r&&f((hi+lo)/2)===p[1]&&f((hi-lo)/2)===h?[j]:[]);
     const owners=[];
     for(const k of ['plants','stones'])for(const [j,[a,b,s]] of indices[k].entries()){
       if(f(a)===p[0]&&f(b)===p[2]&&f((k==='plants'?.34:.8)*s)===r)owners.push(k+'['+j+']');
     }
     const hits=[],mat=new T.Matrix4();
     scene.traverse(obj=>{
       if(!obj.isInstancedMesh||!obj.name.startsWith('cc0/'))return;
       for(let j=0;j<obj.count;j++){
         obj.getMatrixAt(j,mat);const e=mat.elements;
         if(e[12]===p[0]&&e[14]===p[2])hits.push([obj.name.split('/')[1],obj.material.name,j,e[13],hash(e)]);
       }
     });
     Object.assign(actual,{r,h,matches,owners,hits});
   }else if(type==='HeightField'){
     const ys=x.heightfieldHeights();Object.assign(actual,{n:[x.heightfieldNRows(),x.heightfieldNCols()],scale:vec(x.heightfieldScale()),min:Math.min(...ys),max:Math.max(...ys),hash:hash([...ys])});
   }else if(type==='TriMesh'){
     const v=x.vertices(),tri=x.indices();Object.assign(actual,{n:[v.length/3,tri.length/3],bounds:[0,1,2].map(j=>{const a=v.filter((_,k)=>k%3===j);return [Math.min(...a),Math.max(...a)]}),hash:hash([[...v],[...tri]])});
   }
   return actual;
 };
 let changesSeen=0;
 const oldStream=phys.stream;
 if(trace)phys.stream=function(p){
   const next=Math.floor(p.x/32)+','+Math.floor(p.z/32);
   if(next===this.center||i()<1180)return oldStream.call(this,p);
   const before=this.center,keys=new Set(this.chunks.keys()),drop=[];
   const [x,z]=next.split(',').map(Number);
   for(const [k,ls] of this.chunks){
     const [a,b]=k.split(',').map(Number);
     if(Math.abs(x-a)>1||Math.abs(z-b)>1)for(const col of ls)drop.push([k,col,shape(col)]);
   }
   const oldN=w.colliders.len(),newBodies=w.bodies.len(),v=oldStream.call(this,p),added=[];
   for(const [k,ls] of this.chunks)if(!keys.has(k))for(const col of ls)added.push([k,shape(col)]);
   const gone=drop.map(([k,col,sh])=>[k,sh,!col.isValid()&&w.colliders.get(col.handle)!==col]);
   const a={i:i(),p:p.toArray(),before,after:this.center,gone,added,delta:w.colliders.len()-oldN,bodies:w.bodies.len()-newBodies};
   stream.push(a);changesSeen++;console.log('stream',a.i,before,next,added.length,gone.length,a.delta);
   return v;
 };
 const watch=globalThis.watch90={
   move(x,old,j,p,r){if(active()&&i()<3619)item().moves.push([colName(x),x.isEnabled(),[...old.slice(j,j+3)],vec(p),r,handle(x.handle)])},
   veto(x,leaf,name,box,ray,exclude,args){
     if(!active())return;
     const o=ray&&vec(ray.origin);
     item().veto.push({who:colName(x),enabled:x.isEnabled(),id:handle(x.handle),kind:name,leaf:[leaf.min,leaf.max],bounds:[box.min,box.max],
       exclude:exclude===x.handle,ray:o&&[o,vec(ray.dir),args[3]],proof:!!leaf.proof});
   },
   beforeUpdate(due,invalid,age){if(active())item().reason={due,invalid,age}},
   afterUpdate(){if(active()){
     const caller=new Error().stack.split('\n').filter(a=>/local-index|m02-transfer-native-fixture|physics.ts|m02-coach-service|m02-docked-passenger/.test(a)).map(a=>a.trim().split(' (')[0]);
     item().build.push({...item().reason,caller,enabled:cap.isEnabled(),at:vec(cap.translation())});
   }},
   ready(b){if(active())item().ready.push(b)},
   skip(x){if(active()){assert(x===cap&&!cap.isEnabled());item().skip++}}
 };
 const ray=w.castRayAndGetNormal;
 if(trace)w.castRayAndGetNormal=function(...a){
   if(!active())return ray.apply(this,a);
   const n=item().trees.length,v=ray.apply(this,a),j=item().trees.length-n,who=colName(v?.collider);
   if(j||[.15,.16,.17,.24,.26].includes(a[1]))item().rays.push({max:a[1],hit:who,dy:v?.timeOfImpact,ny:v?.normal.y,built:j,origin:vec(a[0].origin)});
   return v;
 };
 const oldCreate=w.createCollider;
 if(trace)w.createCollider=function(...a){
   const x=oldCreate.apply(this,a);if(i()===1180&&!x.parent())plate=x;return x;
 };
 const checkSupport=(r,b)=>{
   const origin=game.p.clone().add(new V(0,.18,0)),ray=new R.Ray(origin,new V(0,-1,0)),found=[];
   for(const x of [b.collider(0),plate,...carrier]){
     if(!x?.isValid()||x.isSensor()||!x.isEnabled())continue;
     const hit=x.castRayAndGetNormal(ray,.26,true);
     const touch=cap.isEnabled()?x.contactShape(cap.shape,cap.translation(),cap.rotation(),.065):null;
     if(hit||touch)found.push({name:colName(x),hit:hit?.timeOfImpact,ny:hit?.normal.y,gap:touch?.distance,normal:touch?.normal1.y});
   }
   r.support=found;
 };
 return {
   action(k,act){if(!focus())return act();const n=item().trees.length,start=now();act();buttons.push([i(),k,now()-start,item().trees.length-n])},
   begin(){if(!focus())return;const a=item();a.first=a.trees.length;queries=sealed().queries;stamp=process.threadCpuUsage();wall=now()},
   draw(){if(active()&&i()<=3617)pose=rootCam()},
   finish(){if(!focus())return;const cost=now()-wall,cpu=process.threadCpuUsage(stamp),r=item();
     clock.push([i(),cost,(cpu.system+cpu.user)/1000,r.solve.slice(),r.trees.slice(),r.first,sealed().queries-queries]);},
   post(b){
     const row=rows.at(-1),k=row.i;
     if(k<3583||k>3883)return;
     const z=cur;
     assert.equal(z.i,k);assert.equal(z.solve.length,1);
     if(trace){
       if(!carrier){
         assert(rig()&&b&&plate);carrier=[...rig()].filter(([,x])=>x.group==='deck').map(([h])=>w.colliders.get(h));
         assert(carrier.length);report.plate=colName(plate);
         const q=b.rotation(),inv=new T.Quaternion(q.x,q.y,q.z,q.w).invert();
         report.cabin=Array.from({length:b.numColliders()},(_,j)=>{
           const x=b.collider(j),type=R.ShapeType[x.shapeType()];
           return {name:colName(x),type,enabled:x.isEnabled(),sensor:x.isSensor(),own:x.parent()===b,
             rel:new V(...diff(vec(x.translation()),vec(b.translation()))).applyQuaternion(inv).toArray(),
             geometry:j?vec(x.halfExtents()):[...x.vertices()]};
         });
         report.capsule={handle:handle(cap.handle),shape:R.ShapeType[cap.shapeType()],r:cap.radius(),h:cap.halfHeight()};
       }
       if(k<=3618||k===3684||k===3800){
         z.p=vec(cap.translation());z.bound=cap.parent()===body&&phys.capsule===cap&&cap.isValid()&&body.numColliders()===1&&body.collider(0)===cap;
         const doors=['left','right'].map(n=>scene.getObjectByName('coach.'+n+'-door')?.position.x);
         visual.push([k,hash([pose,rootCam(),game.p.toArray(),game.prev.toArray(),game.action,game.anim,doors]),doors]);
       }
       if(k>=3617)checkSupport(z,b);
       const l=local();z.local=[l.age,l.demand,l.explicit,l.stepBuilds,l.why.castRayAndGetNormal,l.why.periodic];
       z.plate=plate.isValid()&&plate.isEnabled();z.queries=sealed().queries;z.phase=data().seat;
       steps.push(z);
     }
     cur=pose=undefined;
   },
   done(){assert.equal(clock.length,301);if(trace)assert.equal(steps.length,301);console.log('measured',clock.length,steps.length,changesSeen)}
 };
}
