// Extend the pinned private 67 seal driver. Only the driver changes in standard runs.
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
process.umask(0o077);
const [arm,lane,...args]=process.argv.slice(2);
assert(['A','B','off'].includes(arm)&&['trip','brake','short','owner','pin','occupied','wrongzone','speed','unknown','geometry','door','pose'].includes(lane)&&args.length===7,
 'node native.mjs A|B|off trip|brake|short CHECKS57 NATIVE67_SEAL WORK69 ROOT REC SEED NEW');
const [checks,input,work,root,rec,seed,out]=args.map(s=>resolve(s));
const sha=b=>createHash('sha256').update(b).digest('hex');
const pin=(f,h)=>{const b=read(f);assert.equal(sha(b),h,f);return b.toString()};
const lib=join(checks,'inputs.mjs');pin(lib,'a2430837ec2f331132e46f5c5d8099816e08228e881c7d255349cad56bbb3262');
const {source,webInventory,sub,baseEnv}=await import(pathToFileURL(lib));
const web=join(work,'web-coach'),src=source(root),base=source(join(work,'coach'));
assert.equal(base.sha256,'87aa56313129457671257ca308a2fafa9a08ff3c3e49364aa21604533746c82f');
const manifest='809381dba46ef1643a5ef86352706da4e96d5b29323122f6156e4eb4979e592a';
assert.equal(webInventory(web).manifest.sha256,manifest);
if(arm==='A')assert.deepEqual(src,base);
else assert.equal(src.sha256,'c00e9c8e2dae55065ae75fa74569572ba42495416d79825c020c863b0a35baf0');
let code=pin(join(input,'yard.mjs'),'5f03a2c8c881ec3fc6f86e2fcb0b3367a2d450f020deca15cff2ea2999f62b89');
const host=pin(join(input,'host.ts'),'ec3698a99b01d1c6524917e3342c70f653506d7b13c0cc9814f253b4599770ef');
const fixture=pin(join(input,'input.json'),'490c5db22ec7ac2588ca9def9423b325d71fcd6d05c278e2fe74b3f579d719a6');
const edit=(a,b)=>code=sub(code,a,b);
function block(a,b,to){const i=code.indexOf(a),j=code.indexOf(b,i+1);assert(i>0&&j>i);edit(code.slice(i,j),to)}
edit('4dca70213cd2956c30b4655dc6f9a53df9fa74ad6529515d8fe926a9b8f18f41',src.sha256);
edit('d310977ee054925ca7608f2a5bbb91c2ad0ceac30c3ae60be991dc331221b406',manifest);
edit('const flags = {','const flags = { PRIVATE_P0_TRIP_72: "'+(arm==='B'?1:0)+'",');
edit('const lane="ride";','const lane="ride",mode72='+JSON.stringify(lane)+';');
edit("assert(!q.door&&!q.legs);","assert(!q.door&&q.legs===1&&q.lock&&q.seat.phase==='seated'&&!q.seat.capsule);");
edit("if(q.hold)assert(lane==='brake'","if(q.hold)assert(mode72==='brake'");
edit('    if(a?.door)audit.measure(a);',`    if(a?.door)audit.measure(a);
    const m72=report.samples.at(-1);
    if(a){
      Object.assign(m72,{v:a.v,dist:a.s,phase:a.phase,seat:a.seat.phase,door:a.door,lock:a.lock,cap:a.seat.capsule,
        fixed:a.fixed,gap:a.peakGap,ls:a.legs,controls:a.queued,clock:game.time,body72:a.body,point:a.point,permitted:a.permitted,
        heads:a.travel.headChecks,shapes:a.travel.shapeChecks,parts:w.colliders.len()});
      if(a.lock){
        const coach=w.bodies.get(a.handles[1]),gate=coach.collider(15),loc=new V(0,.105,-.845).applyQuaternion(coach.rotation()).add(coach.translation());
        assert.equal(coach.numColliders(),16);assert(coach.isKinematic()&&gate.isValid()&&gate.parent()===coach&&gate.isEnabled()&&!gate.isSensor());
        assert(gate.containsPoint(loc)&&loc.distanceTo(gate.translation())<.00015);
        const h=gate.halfExtents();assert(Math.hypot(h.x-.465,h.y-.88,h.z-.035)<.00001);
        assert(!a.door&&!a.fixed&&a.seat.phase==='seated'&&!phys.capsule.isEnabled()&&a.peakGap<.001);
        if(report.gate72==null)report.gate72=gate.handle;
        assert.equal(report.gate72,gate.handle);
      }
    }
    if(firstFallback?.tick===report.ticks)console.error('first-fallback',firstFallback,canvas.__p0Trip72?.());
`);
const drive=`
        function push72(name){
          const before=canvas.__p0SealedRead(),n=w.colliders.len(),t=performance.now();
          click(name);
          const handler=performance.now()-t,after=canvas.__p0SealedRead();
          const record={name,at:report.ticks,handler,delta:w.colliders.len()-n,trees:after.fullIndexes-before.fullIndexes,active:after.active,
            fallback:after.fallback,d:canvas.__p0Trip72?.(),local:canvas.__p0LocalRead()};
          (report.buttons??=[]).push(record);console.error('button72',name,record.at,record.handler,record.delta,record.fallback,record.d);
          tick(1);
        }
        push72('depart');assert.equal(report.buttons[0].delta,1);
        tick(257);assert(q().phase==='outbound'&&q().s-arrived.s>3&&q().v>1&&q().lock);
        if(mode72==='brake'){
          const at=q();push72('stop');tick(29);
          assert(q().phase==='hold'&&q().hold==='user-stop'&&q().v===0&&q().s===at.s&&q().lock&&!q().door);
          assert(button('stand').disabled&&button('deploy').disabled&&!button('restart').disabled);
        }else if(mode72==='trip'){
          stepUntil('east',()=>q().phase==='east',1500);tick(8);
          assert(q().berth==='surface'&&q().brake==='brake'&&q().v===0&&q().lock&&q().legs===2&&!q().door);
          assert(button('stand').disabled&&button('deploy').disabled&&!button('return').disabled);
          push72('return');
          stepUntil('home',()=>q().phase==='docked',1800);tick(8);
          assert(q().berth==='platform'&&q().brake==='brake'&&q().v===0&&!q().lock&&q().door&&q().fixed&&q().legs===3);
          assert(q().seat.phase==='seated'&&!q().seat.capsule&&!button('stand').disabled);
          assert(!w.colliders.get(report.gate72));
          click('stand');stepUntil('walking',()=>q().seat.phase==='walk'&&!rail.busy(),40,1);tick(12);
          assert(phys.capsule.isEnabled()&&phys.grounded&&q().coachFloor);
          walk('door-line',aisle,.065);walk('edge',edge.clone().addScaledVector(f,-.18),.062);
          assert(q().deck&&phys.grounded&&!q().coachFloor);retract('plate-refused',false);
          walk('safe',edge.clone().addScaledVector(f,-.92),.075);retract('plate-clear',true);
          assert(!q().door&&!q().lock&&!rail.busy()&&q().deck&&phys.grounded);
          assert.equal(rail.yardTransferSaveTarget(),undefined);
          mark('safe-exit',{legacy:keysOK()});
        }
        report.end72={legacy:keysOK(),lockedTicks,liveSteps,metres,peakBody,motions,
          phase:q().phase,door:q().door,brake:q().brake,lock:q().lock,deck:q().deck,hold:q().hold,travel:q().travel,stage:canvas.__p0Trip72?.()};
        assert.equal(report.end72.legacy,8);
`;
block("        click('depart');","      }\n    }\n  }\n  report.state67=",drive);
edit('  assert(report.negative&&report.solver.bypass>0);','  assert(report.end72);');

// All fault transforms are in this disposable test driver. No world/app file changes.
const faults={
 owner:['owner',''],
 pin:['snapshot','{...s,points:{...s.points,east:{...s.points.east,pin:null}}}'],
 occupied:['snapshot','{...s,occupied:{...s.occupied,east:["unknown"]}}'],
 wrongzone:['snapshot','{...s,vehicles:{...s.vehicles,passenger:{...s.vehicles.passenger,body:["shaft"]}}}'],
 speed:['snapshot','{...s,vehicles:{...s.vehicles,passenger:{...s.vehicles.passenger,vMps:2.4}}}'],
 unknown:['tag','{id:"unknown",group:"passenger-cabin-threshold"}'],
 geometry:['write','const h=gate.halfExtents();gate.setHalfExtents({...h,x:h.x+.01});assert.equal(p0().fallback,"dock55-unexpected-coSetHalfExtents");gate.setHalfExtents(h);'],
 door:['write','gate.setEnabled(false);assert.equal(p0().fallback,"dock55-unexpected-coSetEnabled");gate.setEnabled(true);'],
 pose:['write','const p=unit.nextTranslation();unit.setNextKinematicTranslation({...p,x:p.x+.3});assert.equal(p0().fallback,"dock55-unexpected-rbSetNextKinematicTranslation");unit.setNextKinematicTranslation(p);'],
};
const fault=faults[lane];
if(fault){
 const [what,value]=fault;
 assert(arm==='B');
 if(what!=='write'){
   let file='/cartography/m02-coach-service.local.ts',find='observed72=s;',put='observed72=phase==="outbound"&&rig.tick===1685?'+value+':s;';
   if(what==='tag'){
     file='/world/p0-coach67.ts';find='const t=rig.physical.get(c.handle);';
     put='const t=rig.tick===1685&&group==="passenger-cabin-threshold"?'+value+':rig.physical.get(c.handle);';
   }
   if(what==='owner'){
     file='/world/p0-coach67.ts';find='const {kind,actor,revision,train}=event';
     put='if(rig.tick===1685)event={...event,actor:rig.travel.passenger.c[0]};'+find;
   }
   edit("      name: 'pinned-r8-world',","      name: 'pinned-r8-world',\n      transform(source,id){if(!id.endsWith("+JSON.stringify(file)+"))return;const a="+JSON.stringify(find)+";assert.equal(source.split(a).length,2);return source.replace(a,"+JSON.stringify(put)+")},");
 }
 const test='        tick(39);assert(q().lock&&q().v>0&&report.ticks===1684&&!p0().fallback&&p0().active===106);\n'+
    '        const unit=w.bodies.get(q().handles[1]),gate=unit.collider(15);\n'+(what==='write'?value:'')+
    '\n        tick(8);assert(firstFallback?.tick===1685&&p0().active===7784&&q().lock&&!q().door&&q().v>0&&q().seat.phase==="seated"&&keysOK()===8);\n';
 block('        tick(257);','        report.end72=',test);
}

mkdirSync(out);
for(const [name,content] of [['yard.mjs',code],['host.ts',host],['input.json',fixture]])write(join(out,name),content,{flag:'wx'});
const child=spawnSync(process.execPath,[join(out,'yard.mjs'),root,web,join(rec,'field-habitat-v1/districts.json'),join(rec,'flora.json'),seed],
 {cwd:out,env:baseEnv(),encoding:'utf8',maxBuffer:32*1024*1024,stdio:['ignore','pipe','inherit']});
const line=child.stdout?.split('\n').find(s=>s.startsWith('C03_REPORT '));assert(line,child.error);
const r=JSON.parse(line.slice(11));r.arm72=arm;r.lane72=lane;
write(join(out,'private.json'),JSON.stringify(r),{flag:'wx'});
assert.equal(child.status,0,r.error);assert.equal(r.source,src.sha256);assert.equal(r.test,sha(code+host));
assert.equal(r.main,base.files['src/main.ts']);assert(r.settlement&&r.path.noRescueWarp);
assert.equal(r.path.worldSteps,r.ticks);assert.equal(r.ticks,r.samples.length);assert.equal(r.ticks,r.solver.steps);
assert.deepEqual(source(root),src);
console.log(arm,lane,r.state,r.state67,r.ticks,r.firstFallback,r.end72,r.guards.local);
