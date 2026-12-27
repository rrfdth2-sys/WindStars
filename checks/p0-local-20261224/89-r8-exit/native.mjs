// Restore only the original synthetic exterior input. Honor all real movement and UI guards.
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {symlinkSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
process.umask(0o077);
const [version,base,input,out,stock]=process.argv.slice(2);
assert(['83','85'].includes(version)&&out);
const root=resolve(base,version,'WindStars-R8-'+version);
const sha=b=>createHash('sha256').update(b).digest('hex');
const launch=join(root,'play.mjs');
const pin=version==='85'?['74636e77a3f098b42e6fe417f2eec1a813604585810327d8b762460331e9a5b8','c38473ffcd8e8e2d63ac82e57908296b4c81cf4928c32fff820eec01b61f9754']:['cc910f7a4ddcfb309dc9e33370ec793102057cbf6a648fa16e1fba5c45c0c090','21f94fd8d7e279ea0140755b1c459b9f6f659c8ec830a925b1d45ca50d484484'];
assert.equal(sha(read(launch)),pin[0]);
const h=await import(pathToFileURL(launch));
assert.equal(h.expected,pin[1]);assert.equal(h.validate().length,100);
const raw=read(input);
assert.equal(sha(raw),'490c5db22ec7ac2588ca9def9423b325d71fcd6d05c278e2fe74b3f579d719a6');
const d=JSON.parse(raw);assert.equal(d.prefs.quality,0);d.prefs.quality=1;
const seed=JSON.stringify(d),slot='windstars.save.2';
const pairs=[[slot,seed],['wind-stars-v1','{"open":[0,1],"found":[5,20]}'],['windstars.backup.pre2','{"open":[0],"found":[5]}'],['windstars.backup.import',seed],
 ...['windstars.u01-g-copy-v2.','windstars.u01-g-ridge-link-copy-v2.','windstars.m02-coach47.windstars.u01-g-m02-unified-copy-v2.','windstars.u01-g-jade-mirror-copy-v2.'].map(p=>[p+slot,seed])];

const code=resolve(base,version,'coach'),web=join(root,'web'),disk=resolve(stock,'inputs/field-habitat-v1/districts.json'),flora=resolve(stock,'inputs/flora.json');
assert.equal(sha(read(disk)),'5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4');
assert.equal(sha(read(flora)),'6dfcb5e33583a30bc7e730e3010c4a9a2188f3e94e620caf76ce272f26685b5c');
const paths=readdirSync(code,{recursive:true,withFileTypes:true}).filter(x=>x.isFile()).map(x=>join(x.parentPath,x.name).slice(code.length+1)).filter(x=>!x.startsWith('node_modules/')).sort((a,b)=>Buffer.compare(Buffer.from(a),Buffer.from(b)));
const digest=createHash('sha256');
for(const k of paths)digest.update(k+'\0').update(read(join(code,k))).update('\0');
const source=digest.digest('hex');assert.equal(paths.length,850);
assert.equal(source,version==='85'?'f756510e662f79334c4574245ee3b8e339555c117328c50d3c8499848f257a2f':'8e778eaaf8fd7584e9e202a3eb21ce3e5d0cb812aa0a0df8ccd4735f12fcf433');
const f=read(new URL('../85-r8/production.json',import.meta.url));
assert.equal(sha(f),'344c4769cc35879ff20cb72ab6fd26ef18f485c14539eaab2bbb1551449c74ae');
const flags=JSON.parse(f).allowList;if(version==='83')delete flags.VITE_WS_PRIVATE_P0_CABIN_85;
const template=read(join(code,'tools/m04-a/native-host.mjs'),'utf8');
assert.equal(sha(template),'c77807c23b4cbe4eea52cc1a68457a2257d3606e7d0890c7d229a9a5f0b41b13');
const pins={cold:sha(read(join(web,'v01f/return-closed.json'))),shaft:sha(read(join(web,'v01f/ridge-tide-site.json')))};
const adapter=(template.slice(0,template.indexOf('import {verify,pins,buildEnv}'))+
 'const buildEnv='+JSON.stringify(flags)+',pins='+JSON.stringify(pins)+';\n'+
 template.slice(template.indexOf('const require=createRequire'),template.indexOf('export async function withHost'))+
 'export async function withHost(base,run,seed){const mode="tour",{web,disk,flora}=base;browserAdapter(web);globalThis.HTMLButtonElement=UI;\n'+
 template.slice(template.indexOf('  process.env.NODE_ENV="production"')))
 .replace('class UI extends EventTarget{','const allUI=[]; class UI extends EventTarget{constructor(){super();allUI.push(this)}')
 .replace('querySelector(k){','querySelector(k){const got=this.children.find(b=>b?.dataset?.yard&&k===\'[data-yard="\'+b.dataset.yard+\'"]\');if(got)return got;')
 .replace('child.parent=this','child.parentElement=child.parent=this')
 .replace('remove(){} focus','remove(){this.removed=true} focus')
 .replace('append(...c){this.children','append(...c){for(const x of c)if(x&&typeof x==="object")x.parentElement=this;this.children')
 .replace('resolve(".m04-a-cache")','base.cache').replace('watch:null,hmr:false','watch:null,hmr:false,ws:false')
 .replace('sky.quality(0)','sky.quality(1)').replace('terrain(0)','terrain(1)').replace('collection,0);','collection,1);')
 .replace('game.courtSkills=true','canvas.parentElement=document.body;game.courtSkills=true')
 .replace('(await mod("cartography/m02-forge-cold-cohort.local")).armColdForge','(await mod("world/sealed-cells")).armSealedCells')
 .replace('run({...context,scene','run({...context,allUI,scene');
const output=resolve(out);mkdirSync(output);
symlinkSync(join(code,'node_modules'),join(output,'node_modules'),'dir');
const file=join(output,'host.mjs');write(file,adapter,{flag:'wx'});
const {withHost}=await import(pathToFileURL(file));
process.chdir(code);
const rows=[],marks=[],inputs=[],moves=[];
const report={version,web:pin[1],source,fixture:sha(raw),adapter:sha(adapter),rows,marks,inputs,moves,status:'HOLD'};
const dump=()=>write(join(output,'raw.json'),JSON.stringify(report)+'\n');
try{
 await withHost({web,disk,flora,cache:join(output,'cache')},async ctx=>{
   const {phys,world,game,handle,canvas:c,allUI,school,R,T}=ctx;
   const w=phys.world,s=()=>c.__p0SealedRead(),y=()=>JSON.parse(c.dataset.m02UnifiedYard||'null'),q=()=>JSON.parse(c.dataset.m02Coach||'null');
   console.log('boot',R.version(),w.colliders.len(),w.bodies.len(),s(),c.__p0Guard53(),c.__p0SolverRead());
   let anchor;const yaw=d.position.yaw,fx=Math.sin(yaw),fz=-Math.cos(yaw),rx=-fz,rz=fx;
   const project=v=>[(v[0]-anchor[0])*fx+(v[2]-anchor[2])*fz,(v[0]-anchor[0])*rx+(v[2]-anchor[2])*rz];
   const feet=()=>project(game.p.toArray());
   const visible=b=>{for(let x=b;x;x=x.parentElement)if(x.disabled||x.hidden||x.removed||x.inert)return false;return true};
   const buttons=()=>allUI.filter(b=>b.dataset.yard&&visible(b));
   const names=()=>buttons().map(b=>b.dataset.yard);
   let body,gateCollider,extra=[],origin,prev='';const dir=new T.Vector3();
   const readState=(input='')=>{
     anchor??=y().originalStation;const t=q(),u=s(),r=c.__p0SolverRead(),g=c.__p0Guard53(),b=c.__p0Coach67(),m=c.__p0Motion83(),e=c.__p0Cabin85?.();
     if(t&&!body){body=w.bodies.get(t.handles[1]);origin=t.handles}
     const n=body?.numColliders();
     if(n===15&&!extra.length)extra=Array.from({length:14},(_,i)=>body.collider(i+1));
     if(n===16&&!gateCollider)gateCollider=body.collider(15);
     const row={i:rows.length+1,step:u.steps,input,phase:t?.phase??'yard',seat:t?.seat.phase,ground:phys.grounded,deck:t?.deck??y()?.grounded,
      cabin:t?.coachFloor,cap:phys.capsule.isEnabled(),p:game.p.toArray(),feet:feet(),hp:game.health,hold:t?.hold,brake:t?.brake,
      lock:t?.lock,door:t?.door,fixed:t?.fixed,blocked:t?.blocked,legs:t?.legs,v:t?.v,dist:t?.travel.totalM,s:t?.s,body:t?.body,point:t?.point,
      active:u.active,total:u.total,reason:u.fallback,parts:w.colliders.len(),bodies:w.bodies.len(),masked:r.masked,scans:r.scans,bypass:r.bypass,
      restored:r.restored,solves:r.steps,trees:u.fullIndexes,changes:u.changes,woken:u.wokenHandles,retired:u.retiredHandles,
      guardEpoch:g.epoch,selected:g.selected,checks:g.checks,cohort:b.epoch,members:b.count,live:b.open,leaves:m.leaves,
      released:e?.released,failure:e?.failure,coach:e?.live,actual:n,validExtras:extra.filter(x=>x.isValid()).length,gateLive:!!gateCollider?.isValid(),
      old:pairs.filter(([k,v])=>localStorage.getItem(k)===v).length,
      secure:(!t||t.same&&t.receiver&&!t.donor&&t.shaft===null&&!t.hold&&t.id==='m02.ridge-tide.exchange.car.passenger'&&t.handles.every((h,i)=>h===origin[i]))
      &&g.vehicles===5&&g.lifts===2&&g.epoch===1&&u.buffers.length===2&&u.buffers.every(Boolean)&&!c.__p0Trip72};
     rows.push(row);
     if(row.i%200===0||row.phase!==prev){console.log(new Date().toISOString(),row.i,row.phase,row.seat,row.active,row.reason,row.actual,row.parts,row.masked,row.secure,row.old);prev=row.phase}
     assert(row.secure&&row.old===8&&row.total===7784&&row.bodies===1414&&row.step===row.i&&row.solves===row.i&&row.hp===100,JSON.stringify(row));
     return row;
   };
   const tick=(count=1,key='',slow=false)=>{
     const x=Number(key==='D')-Number(key==='A'),z=Number(key==='W')-Number(key==='S');
     const input=(slow?'Ctrl+':'')+key;
     if(inputs.at(-1)?.[0]!==input||inputs.at(-1).length!==2)inputs.push([input,0]);
     for(let j=0;j<count;j++){
       inputs.at(-1)[1]++;
       dir.set(x*rx+z*fx,0,x*rz+z*fz).clampLength(0,1);if(slow)dir.multiplyScalar(.56);
       const moved=handle.tick(1/60);if(!moved)game.tick(dir,false,false,yaw);
       world.tick(game.p);school.tick(1/60,game.p,1);
       if(handle.busy()){handle.draw(1);handle.restoreHero()}
       readState(input);
     }
   };
   const last=()=>rows.at(-1);
   const mark=name=>{
     const row=last(),buttons=names();
     const data={name,i:row.i,buttons,local:c.__p0LocalRead(),solver:c.__p0SolverRead(),s:s(),g:c.__p0Guard53(),c:c.__p0Coach67(),m:c.__p0Motion83(),b:c.__p0Cabin85?.(),t:q()};
     marks.push(data);
     console.log(name,row.i,buttons,row.ground,row.deck,row.cabin,row.feet,row.active,row.reason,row.parts,row.actual,row.cohort,row.members);
     return row;
   };
   const click=k=>{
     const b=buttons().filter(v=>v.dataset.yard===k);
     assert.equal(b.length,1,'no '+k+' in '+names());
     inputs.push(['click',k,rows.length]);b[0].click();
   };
   const wait=(label,test,max=2400)=>{for(let i=0;i<max;i++){tick();if(test(last()))return mark(label)}throw Error(label+' timeout')};
   const walk=(name,goal,inner=false)=>{
     const p=feet(),distance=()=>Math.hypot(...goal.map((x,i)=>x===null?0:x-feet()[i]));
     for(let k=0;k<7&&distance()>.094;k++){
       const delta=goal.map((x,i)=>x===null?0:x-feet()[i]),i=Math.abs(delta[0])>=Math.abs(delta[1])?0:1;
       const sign=Math.sign(delta[i]),key=i?(sign>0?'D':'A'):(sign>0?'W':'S'),fast=!inner&&Math.abs(delta[i])>3;
       let n=0;
       do{tick(1,key,!fast);n++}while((goal[i]-feet()[i])*sign>(fast?.46:.09)&&n<420);
       tick(18);if(n>=420)break;
     }
     const z=feet(),r=mark(name),error=Math.round(distance()*1000),move=Math.round(Math.hypot(z[0]-p[0],z[1]-p[1])*1000);
     moves.push({name,error,move,ground:r.ground});assert(r.ground&&error<(inner?135:160)&&(!inner||move>150),JSON.stringify(moves.at(-1)));
     return r;
   };
   tick(36);mark('start');assert(Math.abs(feet()[0]+12.8)<.2);
   const gate=feet()[1],atCoach=gate-.82;
   const approach=prefix=>{
    walk(prefix+'foot',[-4.1,null]);walk(prefix+'align',[null,gate]);walk(prefix+'up',[-.25,null]);
    walk(prefix+'berth',[null,atCoach]);walk(prefix+'platform',[0,null]);
   };
   approach('');assert(last().deck&&last().active===106);
   click('passenger');const arrived=wait('arrived',r=>r.phase==='docked');assert(arrived.legs===1&&arrived.parts===21793);
   tick(8);click('deploy');tick(3);const open=mark('open');assert(open.actual===15&&open.parts===21808);
   const t=q(),[a,b]=project(t.stand),[f,g]=project(t.foot),[edge]=project(t.edge);
   console.log('targets',a,b,f,g,edge);
   const aisle=walk('aisle',[a,g],true);assert(aisle.cabin);
   click('retract');tick(3);const lock=mark('refusal1');assert(lock.door&&lock.blocked===1);
   assert(walk('window',[a,b],true).cabin);click('sit');wait('seated',r=>r.seat==='seated',100);
   tick(8);click('depart');tick(31);const outbound=mark('outbound');assert(outbound.lock&&!outbound.cap&&outbound.actual===16&&outbound.v>0);
   const east=wait('east',r=>r.phase==='east');assert(east.lock&&east.v===0&&east.brake==='brake'&&east.legs===2);
   tick(8);click('return');tick(31);const inbound=mark('inbound');assert(inbound.lock&&!inbound.cap&&inbound.v>0);
   const home=wait('home',r=>r.phase==='docked');assert(home.door&&home.fixed&&home.v===0&&home.legs===3&&!home.lock&&!home.gateLive&&home.actual===15);
   tick(8);click('stand');const stood=wait('stood',r=>r.seat==='walk'&&r.cap&&r.ground,100);assert(stood.cabin);
   tick(12);walk('doorway',[a,g],true);const plate=walk('plate',[edge-.18,g],true);assert(plate.deck&&!plate.cabin);
   click('retract');tick(3);const lock2=mark('refusal2');assert(lock2.door&&lock2.blocked===2);
   const safe=walk('safe',[edge-.92,g],true);assert(safe.deck&&!safe.cabin);
   click('retract');tick();const closed=mark('closed');assert(!closed.door&&closed.actual===1&&closed.parts===21793&&!closed.gateLive&&!closed.validExtras);
   tick(83);mark('idle84');tick(156);mark('idle240');dump();
   walk('return-gate',[null,gate]);walk('down',[-4.1,null]);walk('outside',[-12.8,null]);tick(120);mark('rest');assert(!names().length);
   approach('again-');assert.deepEqual(names().sort(),['deploy']);
   click('deploy');tick(3);assert.equal(mark('reopened').actual,15);click('retract');tick(84);assert.equal(mark('reclosed').actual,1);
   report.status='FINISHED';
 },storage=>{for(const [k,v] of pairs)storage.setItem(k,v)});
} catch(e){report.error=String(e.stack).slice(0,1200);console.error(report.error);process.exitCode=1}
finally{dump()}

