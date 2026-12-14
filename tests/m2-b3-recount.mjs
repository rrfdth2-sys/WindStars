// Independent re-count of actual traces. Success means internal consistency;
// it never changes a physics, art, Forge, movement or release gate.
import fs from "node:fs";
import {createHash} from "node:crypto";
import assert from "node:assert/strict";
const hash=b=>createHash("sha256").update(b).digest("hex");
const [report,traces]=process.argv.slice(2);
const r=JSON.parse(fs.readFileSync(report)),raw=fs.readFileSync(traces),rows=JSON.parse(raw);
assert.equal(hash(raw),r.rolling.privateTraceSha256);
// Do not let an incomplete manifest select its own coverage, or choose
// arbitrary reader paths. Use the replay's dependency set at this source.
const required=["m2-b3-safety.mjs","m2-b3-roll.mjs","m2-b3-assembly.mjs","m2-b3-host.mjs",
     "m2-b3-reaction.mjs","m2-b3-shape-bound.mjs","m2-b3-stock.mjs","m2-native-rig.mjs","m2-steel-head.mjs","m01m2-seat-interlock.mjs","m01m-lever-gate.mjs"];
assert.deepEqual(Object.keys(r.sourceSha256).sort(),required.sort());
for(const [fn,expected] of Object.entries(r.sourceSha256))assert.equal(hash(fs.readFileSync("tests/"+fn)),expected,fn);
assert(r.hostUnchanged&&r.rolling.authority==="HOLD"&&r.rolling.physicsGate==="HOLD");
assert.equal(r.rolling.trials.length,rows.length);
assert(r.negatives.length>=14&&r.negatives.every(v=>!v.permit&&!v.handshake&&v.brake==="emergency"));
const strict=r.scenario==="steel-strict";
const protectedRun=strict||r.scenario==="steel-watch";
if(r.rolling.trials.some(t=>t.legs.some(l=>l.tripStop)))assert(protectedRun);
if(protectedRun)assert(r.rolling.critical&&!r.rolling.shunt);
const steel=r.scenario?.startsWith("steel-");
const slide=steel||r.scenario?.startsWith("slide-");
for(const [name,part] of Object.entries({guide_mask:"guard_branch",lock_mask:"locking_pin",blade_mask:"switch_blade_str_side",sensor_nose:"frog_point_movable",open_seat:"tie_04"})){
  const f=r.negatives.find(n=>n.kind===name);
  assert(f&&f.trip==="MISSING_SOLID"&&f.observed.locked===null&&f.observed.missing.includes(part));
}
assert.equal(new Set(r.negatives.map(n=>n.kind)).size,r.negatives.length);

if(protectedRun){
  assert(r.gate==="ISOLATED_STATIONARY_ONLY"&&r.authority==="HOLD"&&r.throughDrive==="HOLD");
  assert(r.android==="NOT RUN"&&r.rolling.android==="NOT RUN"&&r.rolling.fixtureKg===280);
  // A previous test had blind spots at approach/apron, branching sleepers
  // and translated fixed rail heads, despite preserving collider handles.
  assert(r.negatives.length>=35);
  for(const [fault,name] of Object.entries({
    cut_closure:"closure_branch",cut_wing:"wing_branch_in",cut_blade:"switch_blade_div_side",
    offset_blade:"switch_blade_str_side",twisted_blade:"switch_blade_div_side",
    branch_exit_sensor:"branch_runout_1",straight_exit_disabled:"runout_right",
    entry_unloaded:"entry_left",branch_seat_disabled:"branch_tie_0.25",
    closure_dropped:"closure_branch",wing_rotated:"wing_branch_in",shrunken_entry:"entry_right"
  })){
    const n=r.negatives.find(v=>v.kind===fault);
    assert(n&&n.trip==="MISSING_SOLID"&&n.observed.locked===null&&n.observed.missing.includes(name),fault);
  }
}
if(steel){
  const w=r.stroke.slider;
  assert.equal(w.densityKgM3,7850);
  assert.equal(w.massKg.length,16);
  assert(Math.abs(w.totalKg-51.54953824017256)<1e-5);
  assert(Math.abs(w.physicalKg-w.totalKg)<1e-4);
  assert(w.sumIgnoringOverlapKg>w.totalKg);
}
if(slide||r.scenario?.startsWith("guard-")){
  const reference=JSON.parse(fs.readFileSync(slide?"checks/m2/b3-slide-geometry.json":"checks/m2/b3-guard-geometry.json"));
  assert.equal(r.privateCollisionSha256,reference.sha256);
  assert.equal(r.fixtureId,reference.asset);
  for(const [id,role] of Object.entries({guard_near:"guard_branch",guard_far:"guard_branch",wing:"wing_branch_in",closure:"closure_branch"})){
    const n=r.negatives.find(v=>v.kind===id);
    assert(n.trip==="MISSING_SOLID"&&n.observed.locked===null&&n.observed.missing.includes(role));
  }
}
assert(r.stroke.samePhysicalBodies&&r.stroke.cycles.length>=6);
for(const c of r.stroke.cycles){
  assert.equal(c.final.locked,c.target);
  assert(c.final.catches.every(Boolean)&&!c.prematureLockTicks);
  for(const role of ["switch_blade_div_side","switch_blade_str_side","throw_lever","frog_point_movable"])
    assert(c.rodContactNs[role]>0);
}
assert(r.pin[0].lockContactNs>0&&r.pin[1].lockContactNs===0&&r.pin[0].maxTravelM<r.pin[1].maxTravelM);
const sequence=r.rolling.schema==="m2.b3.rolling.single-rig.v1";
if(sequence){
  assert(r.deepSolve&&r.rolling.sameHardware&&r.rolling.apronIncluded);
  const meter=r.impulseWitness;
  assert.equal(meter.quantitativeAdmission,"HOLD");
  assert.deepEqual(meter.cases.map(v=>v.extra),[8,12]);
  for(const v of meter.cases){
    assert(v.loaded.every(n=>n===v.ticks*v.substeps)&&!v.incident);
    assert(Math.abs(v.gravityNs+v.deltaPyNs-v.expectedNs)<1e-6);
    assert(Math.abs(v.eventNs-v.manifoldNs)<.01);
    assert(Math.abs(v.relativeError-(v.eventNs-v.expectedNs)/v.expectedNs)<1e-6);
  }
  const {stiffnessNPerM:k,dampingNsPerM:c}=r.rolling.suspension;
  assert.equal(k,24000);
  const m=r.rolling.trials[0].carrierKg[0],sprung=(r.rolling.fixtureKg-4*m)/4;
  const reference=2*Math.sqrt(k*(m*sprung)/(m+sprung));
  assert(Math.abs(c-(r.rolling.critical?reference:720))<1e-8);
  assert(!(r.rolling.shunt&&r.rolling.critical));
  assert(r.rolling.hold!==null||r.rolling.changes.length===4);
  for(const [i,t] of r.rolling.trials.entries()){
    const c=r.rolling.changes[i],prev=r.rolling.trials[i-1]?.legs.at(-1)?.stop;
    assert.equal(t.route,i%2?"main":"branch");
    assert(t.targetMps===(r.rolling.shunt?1.2:t.route==="main"?2.5:1.5));
    assert(t.oneSet&&c.arrival>0&&c.unlockedTicks>0&&c.pawls.every(Boolean));
    assert(c.from!==c.to&&c.final===c.to&&c.to===t.route);
    assert(Math.abs(c.startX-(prev?prev.x:2.55))<1e-3);
    assert(c.maxCartDriftM<=.005);
    assert.equal(t.deniedWhileOccupied,t.legs.reduce((sum,l)=>sum+l.occupied,0));
    if(!r.rolling.hold)assert.equal(t.legs.length,2);
  }
}
const list=[];
const shapeData=Object.hasOwn(r.sourceSha256,"m2-b3-shape-bound.mjs");
for(const [i,t] of r.rolling.trials.entries()){
  const row=rows[i];
  assert.deepEqual([t.route,t.filletM,t.legs.length,t.targetMps],[row.route,row.filletM,row.data.length,row.targetMps]);
  assert.equal(t.assemblyKg,280);
  assert.equal(t.chassisKg+t.carrierKg.reduce((a,b)=>a+b,0),t.assemblyKg);
  for(const [j,l] of t.legs.entries()){
    const data=row.data[j],{frames}=data;
    assert.equal(frames.length,l.ticks);assert.equal(l.dir,data.dir);
    if(sequence){
      const previous=j===0?r.rolling.changes[i].startX:t.legs[j-1].stop.x;
      assert(Math.abs(frames[0][1]-previous)<.006);
      for(let k=1;k<frames.length;k++)assert(
        Math.hypot(...[1,2,3].map(axis=>frames[k][axis]-frames[k-1][axis]))<=.05);
    }
    assert.equal(frames.filter(v=>v[9]).length,l.occupied);
    const total={missingSubsteps:0,unloadedSubsteps:0,tickLoadGaps:0,offSteelWheelTicks:0};
    const spans={unknown:0,inconclusive:0,positive:0,worstM:0,missingOnGap:0};
    for(const [k,w] of l.wheels.entries()){
      const blank=[],zero=[];let unloaded=0;
      for(const [n,f] of frames.entries()){
        assert.equal(n,f[0]);
        if(l.finished)assert.equal(f[8],t.route);
        const [absent,loaded,up,nose,other]=f[12+k];
        assert([absent,loaded].every(Number.isInteger)&&absent>=0&&loaded>=0&&loaded+absent<=t.substeps);
        assert(Number.isFinite(up)&&up>=0&&nose>=0&&other>=0);
        unloaded+=t.substeps-loaded;
        if(absent)blank.push(n);
        if(!loaded)zero.push(n);
        if(other>0)total.offSteelWheelTicks++;
        total.missingSubsteps+=absent;total.unloadedSubsteps+=t.substeps-loaded;
      }
      const probes=w.zeroReactionChecks;
      assert.equal(probes.length,unloaded);
      assert.equal(new Set(probes.map(p=>p.tick+":"+p.sub)).size,unloaded);
      const samples=frames.map(()=>[0,0]);
      for(const p of probes){
        assert(Number.isInteger(p.tick)&&p.tick>=0&&p.tick<frames.length);
        assert(Number.isInteger(p.sub)&&p.sub>=0&&p.sub<t.substeps);
        assert([...p.centerM,p.treadY,p.vyMps].every(Number.isFinite));
        if(p.bearing){
          const b=p.bearing;
          assert(Number.isFinite(b.distanceM)&&b.distanceM<=.012001&&b.normalY>=.9);
          assert(Math.abs(b.topY-.18)<.002001);
          assert(!/guard|tie|deck|sleep/.test(b.role));
        }
        if(shapeData){
          assert(Object.hasOwn(p,"shape"));
          if(p.shape===null)spans.unknown++;
          else{
            const {axisAbsY:y,highestSteelY:b,lowestRimY:a,minSeparationM:d}=p.shape;
            assert([a,b,y,d].every(Number.isFinite)&&y>=0&&y<=1&&Math.abs(b-.18)<.002);
            const e=t.filletM;
            assert(Math.abs(a-(p.treadY-(.16-e)*Math.sqrt(1-y*y)-(.06-e)*y-e))<5e-8);
            assert(Math.abs(a-b-d)<3e-8);
            // 1 µm audit band > serialized roundoff, never a support threshold.
            if(d>1e-6){spans.positive++;spans.worstM=Math.max(spans.worstM,d);if(!p.manifold)spans.missingOnGap++;}
            else spans.inconclusive++;
          }
        }
        if(!p.manifold)samples[p.tick][0]++;
        samples[p.tick][1]++;
      }
      for(const [i,[blankN,freeN]] of samples.entries()){
        assert.equal(blankN,frames[i][12+k][0]);
        assert.equal(freeN,t.substeps-frames[i][12+k][1]);
      }
      assert.deepEqual(blank,w.all.blankTicks);assert.deepEqual(zero,w.all.zeroTicks);
      total.tickLoadGaps+=zero.length;
      assert.equal(w.all.contacts,l.ticks-blank.length);
      assert.equal(w.all.positive,l.ticks-zero.length);
    }
    assert.equal(l.fullContactAndLoad,!total.missingSubsteps&&!total.tickLoadGaps&&l.wheels.every(w=>w.all.offRailNs===0));
    if(shapeData){
      assert.equal(l.everyWheelSubstepLoaded,l.finished&&l.fullContactAndLoad&&total.unloadedSubsteps===0);
      assert.equal(spans.unknown+spans.positive+spans.inconclusive,total.unloadedSubsteps);
      total.verticalIsolation=spans;
      total.strictEveryWheelSubstep=l.everyWheelSubstepLoaded;
    }
    if(protectedRun){
      if(!l.tripStop)assert(!total.missingSubsteps&&(!strict||!total.unloadedSubsteps));
      else{
        const p=t.lost,s=l.tripStop,q=l.wheels[p.wheel].zeroReactionChecks.find(x=>x.tick===p.tick&&x.sub===p.substep);
        assert(!l.finished&&!l.observedLossTicks&&p.reason===(strict?"NO_TREAD_REACTION":"LOST_WHEEL_CONTACT")&&p.occupied&&p.lock===t.route);
        assert.equal(r.rolling.hold.reason,p.reason);
        assert(q&&q.manifold===strict&&p.shaftNs===0);
        if(strict){
          // This specific failure remained in the solver cache even though
          // the entire wheel had already lifted above every registered head.
          assert(q.shape?.minSeparationM>1e-6);
          assert(q.bearing?.distanceM>=q.shape.minSeparationM-1e-6);
          const empty=l.wheels.flatMap((w,i)=>w.zeroReactionChecks.map(z=>[z.tick,z.sub,i]));
          empty.sort((a,b)=>a[0]-b[0]||a[1]-b[1]||a[2]-b[2]);
          assert.deepEqual(empty[0],[p.tick,p.substep,p.wheel]);
          assert(l.everyWheelSubstepLoaded===false&&t.reverse==="NOT RUN"&&s.trigger===p.reason);
        }
        assert.equal(s.firstBrakeTick,p.tick+1);
        assert(Number.isFinite(s.signedTravelM)&&s.signedTravelM>0&&Math.abs(s.signedTravelM-p.dir*(frames.at(-1)[6]-p.projected))<1e-6);
        assert(s.protected&&s.refusedThrow&&s.held&&s.settledTicks>=12);
        assert.equal(s.rows.length,frames.length-s.firstBrakeTick);
        for(const [k,[tick,speed,cmd,force,v,station,busy]] of s.rows.entries()){
          assert.equal(tick,k+s.firstBrakeTick);
          const frame=frames[tick];
          assert(busy&&frame[9]&&frame[8]===t.route);
          assert.equal(frame[10],force);
          assert.equal(frame[6],station);
          assert([speed,cmd,force,v,station].every(Number.isFinite));
          assert(Math.abs(cmd)<=3.2&&cmd*speed<=1e-8&&force*speed<=1e-6);
          assert(Math.hypot(frame[4],frame[5])<=v+1e-6);
          if(tick>=s.firstStillTick)assert(v<=.001);
        }
        const [_,v,c]=s.rows[0];
        assert(Math.abs(c)===3.2&&Math.sign(v)===p.dir);
        assert(s.firstStillTick>=s.firstBrakeTick&&s.firstStillTick===frames.length-s.settledTicks);
        total.emergencyAfterLoss={trigger:p.tick,substep:p.substep,wheel:p.wheel,firstBrakeTick:s.firstBrakeTick,firstStillTick:s.firstStillTick,
          settled:s.settledTicks,travelM:s.signedTravelM,occupied:s.protected,switchDenied:s.refusedThrow};
      }
    }
    if(l.finished)assert(Math.abs(l.stop.errorM)<.05&&l.stop.speedMps<.001&&!l.unseatedSubsteps);
    for(const e of l.peakImpacts){
      assert(Number.isSafeInteger(e.tick)&&Number.isSafeInteger(e.substep));
      assert(e.tick>=0&&e.tick<l.ticks&&e.substep>=0&&e.substep<t.substeps);
      assert(e.impulseNs>=.5&&Math.abs(Math.hypot(...e.normal)-1)<.0001);
      assert([...e.pointM,e.gapM,e.centreY,e.vyMps].every(Number.isFinite));
    }
    const y=l.verticalImpulse;
    const tread=frames.reduce((sum,f)=>sum+f.slice(12).reduce((s,w)=>s+w[2],0),0);
    assert(Math.abs(tread-y.treadsNs)<1e-4);
    assert(Math.abs(y.residualNs-(tread+y.flangesNs-y.expectedNs))<1e-4);
    assert(Math.abs(y.expectedNs-9.81*280*l.ticks/60)<2.5);
    const peakXZ=Math.max(...frames.map(f=>Math.hypot(f[4],f[5])));
    assert(peakXZ<=l.peakSpeedMps+1e-6);
    // Contact describes a manifold even if its positive reaction momentarily
    // vanishes. Neither count is a waiver of the other.
    list.push({trial:i,residualFraction:y.fraction,targetMps:t.targetMps,peakMps:l.peakSpeedMps,route:t.route,filletM:t.filletM,dir:l.dir,ticks:l.ticks,finished:l.finished,...total});
  }
}
// Paired observation. The cut-out cannot get credit by changing speed,
// route, or rollout before the incident. Supply the exact private command
// trace from rolling-12 or rolling-14 (identical), not a new reconstruction.
let paired;
if(protectedRun){
  assert(process.argv[4],"reference trace required");
  const ref=JSON.parse(fs.readFileSync("checks/m2/b3-rolling-14.json"));
  assert.equal(r.privateCollisionSha256,ref.privateCollisionSha256);
  const unarmed=fs.readFileSync(process.argv[4]);
  assert.equal(hash(unarmed),ref.rolling.privateTraceSha256);
  const base=JSON.parse(unarmed);
  const idx=r.rolling.trials.findIndex(t=>t.lost?.reason===(strict?"NO_TREAD_REACTION":"LOST_WHEEL_CONTACT"));
  assert(idx>=0&&idx===r.rolling.trials.length-1);
  let matched=0;
  for(let i=0;i<idx;i++){
    assert.deepEqual(rows[i],base[i]);
    for(const l of rows[i].data)matched+=l.frames.length;
  }
  const t=r.rolling.trials[idx],p=t.lost,last=t.legs.length-1;
  assert.equal(rows[idx].route,base[idx].route);
  for(let l=0;l<last;l++){
    assert.deepEqual(rows[idx].data[l],base[idx].data[l]);matched+=rows[idx].data[l].frames.length;
  }
  const take=trace=>trace[idx].data[last].frames.slice(0,p.tick);
  assert.deepEqual(take(rows),take(base));matched+=p.tick;
  const proof=trial=>trial.legs[last].wheels[p.wheel].zeroReactionChecks.find(v=>v.tick===p.tick&&v.sub===p.substep);
  const first=proof(t);
  assert.deepEqual(first,proof(ref.rolling.trials[idx]));
  assert(first.shape.minSeparationM>1e-6&&first.manifold===strict);
  const action=t.legs[last].tripStop;
  assert(action&&action.protected&&action.refusedThrow&&action.held&&action.firstBrakeTick===p.tick+1);
  assert(Math.abs(base[idx].data[last].frames[action.firstStillTick][6]-rows[idx].data[last].frames[action.firstStillTick][6])>.05);
  paired={previousSha256:hash(unarmed),identicalTicksBeforeLoss:matched,trigger:idx,
    leg:last,firstLoss:first,brakeLatencySec:(t.substeps-p.substep-1)*r.rolling.hostStep/t.substeps,
    firstStillAfterSec:(action.firstStillTick-p.tick+1-(p.substep+1)/t.substeps)*r.rolling.hostStep,
    releaseAuthority:"HOLD"};
}
console.log(JSON.stringify({paired,schema:"m2.private.trace-audit.v1",scope:"arithmetic only, not a new host run",list},null,2));
