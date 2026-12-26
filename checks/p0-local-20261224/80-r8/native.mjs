// Extend the pinned private 67 seal driver. Only the driver changes in standard runs.
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
process.umask(0o077);
const [arm,lane,...args]=process.argv.slice(2);
assert(['A','B','off'].includes(arm)&&['trip','brake','exit'].includes(lane)&&args.length===7,
 'node native.mjs A|B|off trip|brake|short CHECKS57 NATIVE67_SEAL WORK69 ROOT REC SEED NEW');
const [checks,input,work,root,rec,seed,out]=args.map(s=>resolve(s));
const sha=b=>createHash('sha256').update(b).digest('hex');
const pin=(f,h)=>{const b=read(f);assert.equal(sha(b),h,f);return b.toString()};
const lib=join(checks,'inputs.mjs');pin(lib,'a2430837ec2f331132e46f5c5d8099816e08228e881c7d255349cad56bbb3262');
const {source,webInventory,sub,baseEnv}=await import(pathToFileURL(lib));
const web=join(work,'web-coach'),src=source(root),base=source(join(process.env.B,'coach'));
assert.equal(base.sha256,'87aa56313129457671257ca308a2fafa9a08ff3c3e49364aa21604533746c82f');
const expected=arm==='A'?{buildSource:base.sha256,manifest:{sha256:'809381dba46ef1643a5ef86352706da4e96d5b29323122f6156e4eb4979e592a'}}:JSON.parse(read(join(work,'verification.json')));
const manifest=expected.manifest.sha256;
assert.equal(webInventory(web).manifest.sha256,manifest);
if(arm==='A')assert.deepEqual(src,base);
else assert.equal(src.sha256,expected.buildSource);
let code=pin(join(input,'yard.mjs'),'5f03a2c8c881ec3fc6f86e2fcb0b3367a2d450f020deca15cff2ea2999f62b89');
const host=pin(join(input,'host.ts'),'ec3698a99b01d1c6524917e3342c70f653506d7b13c0cc9814f253b4599770ef');
const fixture=JSON.stringify(JSON.parse(read(join(process.env.N65,'65-ride/private.json'))).privateFixture);
assert.equal(sha(fixture),'13062746e398e4bec6e12f01c24413609df137763647fd58ed1639920dc4b91a');
const edit=(a,b)=>code=sub(code,a,b);
function block(a,b,to){const i=code.indexOf(a),j=code.indexOf(b,i+1);assert(i>0&&j>i);edit(code.slice(i,j),to)}
edit('4dca70213cd2956c30b4655dc6f9a53df9fa74ad6529515d8fe926a9b8f18f41',src.sha256);
edit('d310977ee054925ca7608f2a5bbb91c2ad0ceac30c3ae60be991dc331221b406',manifest);
edit('const flags = {','const flags = { PRIVATE_P0_HEAD_80: "'+(arm==='B'?1:0)+'",');
edit('const lane="ride";','const lane="ride",mode72='+JSON.stringify(lane)+';');
edit("assert(!q.door&&!q.legs);","assert(!q.door&&q.legs===1&&q.lock&&q.seat.phase==='seated'&&!q.seat.capsule);");
edit("if(q.hold)assert(lane==='brake'","if(q.hold)assert(mode72==='brake'");
edit('    if(a?.door)audit.measure(a);',`    if(a?.door)audit.measure(a);
    const m72=report.samples.at(-1);
    if(a){
      Object.assign(m72,{v:a.v,dist:a.s,phase:a.phase,seat:a.seat.phase,door:a.door,lock:a.lock,cap:a.seat.capsule,
        fixed:a.fixed,gap:a.peakGap,ls:a.legs,controls:a.queued,clock:game.time,body72:a.body,point:a.point,permitted:a.permitted,
        analytic:a.travel.analytical80??0,heads:a.travel.headChecks,shapes:a.travel.shapeChecks,parts:w.colliders.len()});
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
edit('  meter.arm();','  meter.arm();report.initialCount=phys.world.colliders.len();');
edit('      const t62=performance.now();','      const cpu78=process.threadCpuUsage(),t62=performance.now();');
edit('      school.tick(step, game.p, 1);','      school.tick(step, game.p, 2);');
edit('      meter.end(performance.now()-t62);',`      const elapsed78=performance.now()-t62,delta78=process.threadCpuUsage(cpu78);
      meter.end(elapsed78);
      Object.assign(report.samples.at(-1),{cpu:(delta78.user+delta78.system)/1000,parts:w.colliders.len()});`);
edit("  mark('restored',verifyInitial());","  mark('restored',{legacyKeys:keysOK()});");
block("      assert(horizontal(game.p,access)<.05","    assert(!panel.hidden&&status().grounded",`      assert(phys.grounded&&horizontal(game.p,anchor)<.1);
    }
    const arrivalStart=report.ticks,preWalk=walkM,preClimb=climbTicks;
`);
edit("    mark('choose',{via:'original seven-step exterior ramp'","    mark('choose',{via:'pinned platform fixture'");
edit('     if(k===\'query\')readDepth++;','     if(k===\'query\'){readDepth++;if(name==="castRayAndGetNormal")m.normal=(m.normal||0)+1;}');
edit("    state67.update(JSON.stringify([report.ticks,a,", "    state67.update(JSON.stringify([report.ticks,a?{...a,travel:{...a.travel,analytical80:0}}:a,");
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
if(lane==='exit'){
 block("        click('depart');","      }\n    }\n  }\n  report.state67=",`        click('stand');stepUntil('walking',()=>q().seat.phase==='walk'&&!rail.busy(),40,1);tick(12);
        assert(phys.capsule.isEnabled()&&phys.grounded&&q().coachFloor);
        walk('door-line',aisle,.065);walk('edge',edge.clone().addScaledVector(f,-.18),.062);
        assert(q().deck&&phys.grounded&&!q().coachFloor);retract('plate-refused',false);
        walk('safe',edge.clone().addScaledVector(f,-.92),.075);retract('plate-clear',true);
        assert(!q().door&&!q().lock&&!rail.busy()&&q().deck&&phys.grounded);
        assert.equal(rail.yardTransferSaveTarget(),undefined);
        mark('safe-exit',{legacy:keysOK()});
`);
}

else block("        click('depart');","      }\n    }\n  }\n  report.state67=",drive);
edit('  assert(report.negative&&report.solver.bypass>0);',lane==='exit'?'  assert(!firstFallback&&keysOK()===8&&q().deck&&!q().door&&phys.grounded);report.end72={phase:q().phase,keys:keysOK(),ground:phys.grounded};':'  assert(report.end72);');

if(process.env.PROBE80){const {instrument}=await import('./negative.mjs');instrument(edit,block,process.env.PROBE80)}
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
assert.deepEqual(source(root),src);console.log('analytical',r.samples.at(-1)?.analytic,r.audit67);
console.log(arm,lane,r.state,r.state67,r.ticks,r.firstFallback,r.end72,r.guards.local);
