// Private, non-rendering full-map driver. Keep the 69 simulation, input path, avatar and safety checks.
import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
process.umask(0o077);
const [arm,mode,...args]=process.argv.slice(2);
const [k,n67,n65,work,rec,seed,out]=args.map(x=>resolve(x));
assert(['A','B'].includes(arm)&&['station','safety'].includes(mode)&&out);
const sha=b=>createHash('sha256').update(b).digest('hex');
function pin(path,expected){const b=read(path);assert.equal(sha(b),expected);return b.toString()}
const lib=join(k,'inputs.mjs');
pin(lib,'a2430837ec2f331132e46f5c5d8099816e08228e881c7d255349cad56bbb3262');
const {source,webInventory,sub,baseEnv}=await import(pathToFileURL(lib));
const root=join(work,'coach'),web=join(work,'web-coach'),s=source(root),m=webInventory(web).manifest.sha256;
assert.equal(s.sha256,arm==='A'?'87aa56313129457671257ca308a2fafa9a08ff3c3e49364aa21604533746c82f':'090b6aea0cfb2a9397d1b64a55dfb7010b00d5dc5c36bb569d6a74500d4ee817');
assert.equal(m,arm==='A'?'809381dba46ef1643a5ef86352706da4e96d5b29323122f6156e4eb4979e592a':'327ad52f8bfe9d618ab3aa358b97a80fe5adf61b0b7dc22da935c9e73fede2ed');
let code=pin(join(n67,'yard.mjs'),'5f03a2c8c881ec3fc6f86e2fcb0b3367a2d450f020deca15cff2ea2999f62b89');
const host=pin(join(n67,'host.ts'),'ec3698a99b01d1c6524917e3342c70f653506d7b13c0cc9814f253b4599770ef');
const fixture=JSON.stringify(JSON.parse(read(join(n65,'65-ride/private.json'))).privateFixture);
assert.equal(sha(fixture),'13062746e398e4bec6e12f01c24413609df137763647fd58ed1639920dc4b91a');
const edit=(a,b)=>code=sub(code,a,b);
const block=(a,b,to)=>{let i=code.indexOf(a),j=code.indexOf(b,i+1);assert(i>0&&j>i);edit(code.slice(i,j),to)};
edit('4dca70213cd2956c30b4655dc6f9a53df9fa74ad6529515d8fe926a9b8f18f41',s.sha256);
edit('d310977ee054925ca7608f2a5bbb91c2ad0ceac30c3ae60be991dc331221b406',m);
if(arm==='B')edit('const flags = {','const flags = { PRIVATE_P0_TIE_78:"1",');
edit('  meter.arm();','  meter.arm();report.initialCount=phys.world.colliders.len();');
edit('      const t62=performance.now();','      const cpu78=process.threadCpuUsage(),t62=performance.now();');
edit('      school.tick(step, game.p, 1);','      school.tick(step, game.p, 2);');
edit('      meter.end(performance.now()-t62);',`      const elapsed78=performance.now()-t62,delta78=process.threadCpuUsage(cpu78);
      meter.end(elapsed78);
      Object.assign(report.samples.at(-1),{cpu:(delta78.user+delta78.system)/1000,parts:w.colliders.len()});`);
edit('    if(a?.door)audit.measure(a);',`    if(a?.door)audit.measure(a);
    if(a)Object.assign(report.samples.at(-1),{phase:a.phase,seat:a.seat.phase,door:a.door,deck:a.deck,fixed:a.fixed,
      heads:a.travel.headChecks,shapes:a.travel.shapeChecks,point:a.point,v:a.v,permitted:a.permitted});`);
edit("  mark('restored',verifyInitial());","  mark('restored',{legacyKeys:keysOK()});");
block("      assert(horizontal(game.p,access)<.05","    assert(!panel.hidden&&status().grounded",`      assert(phys.grounded&&horizontal(game.p,anchor)<.1);
    }
    const arrivalStart=report.ticks,preWalk=walkM,preClimb=climbTicks;
`);
edit("    mark('choose',{via:'original seven-step exterior ramp'","    mark('choose',{via:'pinned platform fixture'");
edit('  assert(report.negative&&report.solver.bypass>0);',`  assert(!firstFallback&&!p0().fallback&&p0().active===106&&keysOK()===8);
  const result=q();
  report.outcome78={phase:result.phase,velocity:result.v,legs:result.legs,hold:result.hold,lock:result.lock,door:result.door,
    deck:result.deck,legacy:keysOK(),closed:result.receiver&&!result.donor&&result.shaft===null,heads:result.travel.headChecks,
    shapes:result.travel.shapeChecks,grounded:phys.grounded,bodyCount:w.bodies.len(),buffers:canvas.__p0SealedRead().buffers};`);
if(mode==='safety'){
 edit('const lane="ride";','const lane="brake";');
 edit("      name: 'pinned-r8-world',",`      name: 'pinned-r8-world',
      transform(source,id){
        if(!id.endsWith('/cartography/m02-coach-service.local.ts'))return;
        const k='const {phys,game,canvas}=host';assert.equal(source.split(k).length,2);
        return source.replace(k,'globalThis.rig78=rig;'+k);
      },`);
 edit("        stepUntil('speed',()=>q().v>.45,220);",`        tick(278,6);assert.equal(q().tick,303);
        const device=globalThis.rig78,point=device.feedback('east');
        assert.equal(point.occupied.length,2);assert.equal(device.request('east','store'),false);
        assert(device.points.east.stage==='dock'&&device.points.east.goal===0&&q().v>.45);
        report.safety78={tick:q().tick,occupied:point.occupied.length,throwRefused:true,before:q().v};`);
 edit("        assert.equal(after.hold,'user-stop');",`        assert.equal(after.hold,'user-stop');assert.equal(after.s,before.s);assert.equal(after.v,0);
        assert.equal(after.permitted,before.permitted);
        Object.assign(report.safety78,{after:after.v,advance:after.s-before.s,grants:after.permitted-before.permitted});`);
}else{
 edit("        mark('called',{m:arrived.s});",`        mark('called',{m:arrived.s});
        report.arrival78=report.ticks;
        tick(48,6);assert(q().v===0&&q().deck&&!q().door&&q().phase==='docked');`);
 edit("        const on=q();assert(on.door&&on.fixed&&on.ground);",`        const on=q();assert(on.door&&on.fixed&&on.ground);
        report.docked78=report.ticks;tick(72,6);
        assert(q().fixed&&q().door&&q().v===0&&q().deck);`);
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
mkdirSync(out);
for(const [name,data] of [['yard.mjs',code],['host.ts',host],['input.json',fixture]])write(join(out,name),data,{flag:'wx'});
const child=spawnSync(process.execPath,[join(out,'yard.mjs'),root,web,join(rec,'field-habitat-v1/districts.json'),join(rec,'flora.json'),seed],
 {cwd:out,env:baseEnv(),encoding:'utf8',maxBuffer:32*1024*1024,stdio:['ignore','pipe','inherit']});
const line=child.stdout?.split('\n').find(x=>x.startsWith('C03_REPORT '));assert(line,child.error);
const r=JSON.parse(line.slice(11));write(join(out,'private.json'),JSON.stringify(r),{flag:'wx'});
assert.equal(child.status,0,r.error);assert.equal(r.source,s.sha256);assert.equal(r.test,sha(code+host));assert.equal(r.main,s.files['src/main.ts']);
assert(r.settlement&&r.path.noRescueWarp&&r.outcome78.closed&&r.outcome78.buffers.every(Boolean));
assert.equal(r.ticks,r.path.worldSteps);assert.equal(r.ticks,r.samples.length);assert.equal(r.ticks,r.solver.steps);
assert.deepEqual(source(root),s);
console.log(arm,mode,r.state,r.ticks,r.outcome78,r.audit67,r.safety78);

