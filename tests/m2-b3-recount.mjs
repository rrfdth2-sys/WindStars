// Independent re-count of actual traces. Success means internal consistency;
// it never changes a physics, art, Forge, movement or release gate.
import fs from "node:fs";
import {createHash} from "node:crypto";
import assert from "node:assert/strict";
const hash=b=>createHash("sha256").update(b).digest("hex");
const [report,traces]=process.argv.slice(2);
const r=JSON.parse(fs.readFileSync(report)),raw=fs.readFileSync(traces),rows=JSON.parse(raw);
assert.equal(hash(raw),r.rolling.privateTraceSha256);
for(const [fn,expected] of Object.entries(r.sourceSha256))assert.equal(hash(fs.readFileSync("tests/"+fn)),expected,fn);
assert(r.hostUnchanged&&r.rolling.authority==="HOLD"&&r.rolling.physicsGate==="HOLD");
assert.equal(r.rolling.trials.length,rows.length);
assert(r.negatives.length>=14&&r.negatives.every(v=>!v.permit&&!v.handshake&&v.brake==="emergency"));
assert(r.stroke.samePhysicalBodies&&r.stroke.cycles.length>=6);
for(const c of r.stroke.cycles){
  assert.equal(c.final.locked,c.target);
  assert(c.final.catches.every(Boolean)&&!c.prematureLockTicks);
  for(const role of ["switch_blade_div_side","switch_blade_str_side","throw_lever","frog_point_movable"])
    assert(c.rodContactNs[role]>0);
}
assert(r.pin[0].lockContactNs>0&&r.pin[1].lockContactNs===0&&r.pin[0].maxTravelM<r.pin[1].maxTravelM);
const list=[];
for(const [i,t] of r.rolling.trials.entries()){
  const row=rows[i];
  assert.deepEqual([t.route,t.filletM,t.legs.length],[row.route,row.filletM,row.data.length]);
  assert.equal(t.assemblyKg,280);
  assert.equal(t.chassisKg+t.carrierKg.reduce((a,b)=>a+b,0),t.assemblyKg);
  for(const [j,l] of t.legs.entries()){
    const data=row.data[j],{frames}=data;
    assert.equal(frames.length,l.ticks);assert.equal(l.dir,data.dir);
    assert.equal(frames.filter(v=>v[9]).length,l.occupied);
    const total={missingSubsteps:0,unloadedSubsteps:0,tickLoadGaps:0,offSteelWheelTicks:0};
    for(const [k,w] of l.wheels.entries()){
      const blank=[],zero=[];
      for(const [n,f] of frames.entries()){
        assert.equal(n,f[0]);
        if(l.finished)assert.equal(f[8],t.route);
        const [absent,loaded,up,nose,other]=f[12+k];
        assert([absent,loaded].every(Number.isInteger)&&absent>=0&&loaded>=0&&loaded+absent<=t.substeps);
        assert(Number.isFinite(up)&&up>=0&&nose>=0&&other>=0);
        if(absent)blank.push(n);
        if(!loaded)zero.push(n);
        if(other>0)total.offSteelWheelTicks++;
        total.missingSubsteps+=absent;total.unloadedSubsteps+=t.substeps-loaded;
      }
      assert.deepEqual(blank,w.all.blankTicks);assert.deepEqual(zero,w.all.zeroTicks);
      total.tickLoadGaps+=zero.length;
      assert.equal(w.all.contacts,l.ticks-blank.length);
      assert.equal(w.all.positive,l.ticks-zero.length);
    }
    assert.equal(l.fullContactAndLoad,!total.missingSubsteps&&!total.tickLoadGaps&&l.wheels.every(w=>w.all.offRailNs===0));
    if(l.finished)assert(Math.abs(l.stop.errorM)<.05&&l.stop.speedMps<.001&&!l.unseatedSubsteps);
    list.push({route:t.route,filletM:t.filletM,dir:l.dir,ticks:l.ticks,finished:l.finished,...total});
  }
}
console.log(JSON.stringify({schema:"m2.private.trace-audit.v1",scope:"arithmetic only, not a new host run",list},null,2));
