import {safety} from './safety.mjs';
import assert from 'node:assert/strict';
export function adapt(code,arm,lane){
 const edit=(a,b)=>{assert.equal(code.split(a).length,2,a);code=code.replace(a,()=>b)};
 edit('  meter.arm();',`  meter.arm();
  let front77,coach77;
  const ctr77=()=>({nextP:0,nextQ:0,atP:0,atQ:0,enable:0,disable:0});
  let writes77=ctr77();
  const raw77=phys.world.bodies.raw;
  for(const [key,k] of Object.entries({rbSetNextKinematicTranslation:'nextP',rbSetNextKinematicRotation:'nextQ',rbSetTranslation:'atP',rbSetRotation:'atQ',rbSetEnabled:'enable'})){
   const old=raw77[key];assert.equal(typeof old,'function');
   raw77[key]=function(...args){
    if(args[0]===front77||args[0]===coach77)writes77[k==='enable'&&!args[1]?'disable':k]++;
    return old.apply(this,args);
   };
  }`);
 edit("      click('passenger');tick(1);",`      click('passenger');tick(1);
      [front77,coach77]=q().handles;`);
 edit('    const m72=report.samples.at(-1);',`    const m72=report.samples.at(-1);
    if(a){
      const stock=a.handles.slice(0,2).map(h=>w.bodies.get(h));
      m72.writes=writes77;m72.enabled=stock.map(b=>b.isEnabled()&&b.collider(0).isEnabled());m72.actual=stock.map(b=>[b.translation(),b.rotation()]);
      writes77=ctr77();
    }`);
 if(['matched','hazard','near','point','unknown','stop','pin','fault'].includes(lane)){
   edit('const seed=JSON.stringify(JSON.parse(here("input.json")));',`const seed=JSON.stringify(JSON.parse(read(join(root77,'A1/private.json'))).privateFixture);assert.equal(sha(seed),'13062746e398e4bec6e12f01c24413609df137763647fd58ed1639920dc4b91a');`.replace('root77','dirname(dirname(fileURLToPath(import.meta.url)))'));
   edit("  mark('restored',verifyInitial());","  mark('restored',{legacyKeys:keysOK()});");
   const a=code.indexOf("      assert(horizontal(game.p,access)<.05"),b=code.indexOf("    assert(!panel.hidden&&status().grounded",a);assert(a>0&&b>a);
   edit(code.slice(a,b),`      assert(phys.grounded&&horizontal(game.p,anchor)<.1);
    }
    const arrivalStart=report.ticks,preWalk=walkM,preClimb=climbTicks;
`);
 }
 if(lane==='matched'){
   const a=code.indexOf("        stepUntil('empty call'"),b=code.indexOf("      }\n    }\n  }\n  report.state67=",a);assert(a>0&&b>a);
   edit(code.slice(a,b),`        tick(131,6);
        assert(q().phase==='calling'&&q().permitted===132&&q().v>1&&q().deck&&!q().door&&!q().hold);
        assert(q().receiver&&!q().donor&&q().shaft===null&&p0().active===106&&!p0().fallback&&keysOK()===8);
        report.end72={legacy:keysOK(),phase:q().phase,s:q().s,v:q().v,heads:q().travel.headChecks,shapes:q().travel.shapeChecks};
`);
   return code;
 }
 return lane==="timed"?code:safety(code,arm,lane);
}
