"""Small source transformation for the independent R8-69 candidate. All input files are pinned.
The 849 original hardlinks must remain read-only. Replace each edited name atomically."""
import sys, hashlib
from pathlib import Path
if not __debug__:raise SystemExit('assertions required')
code=Path(sys.argv[1]).resolve()
mode=sys.argv[2]
assert mode in ('off','on')
def original(k,sha):
    data=(code/k).read_bytes()
    assert hashlib.sha256(data).hexdigest()==sha,k
    return data.decode()
def write(k,value):
    p=code/k
    tmp=p.with_suffix(p.suffix+'.new52')
    with tmp.open('xb') as f: f.write(value.encode())
    tmp.replace(p)
def sub(s,needle,replacement):
    assert s.count(needle)==1,needle
    return s.replace(needle,replacement)
tool='tools/m02-unified-web.mjs'
choice='src/cartography/m02-speed-choice.ts'
ride='src/cartography/m02-world-ride.ts'
t=original(tool,'73cb972374e3e6c4723e0b67a20b388521fe943034266b12fa8a59be3aad93ed')
c=original(choice,'f5ff8acf58e7ea441742d0eb57b3aa416b7d39c45cf849b1eccdf909666a0d03')
r=original(ride,'3151740ce9d0d658a0cfd6167c7cecb4dd54c975239cb665f53fd78c173c0936')
t=sub(t,'const run=spawnSync(','''const riderSpeed=process.env.WS_M02_UNIFIED_RIDER_SPEED??"";
assert(["","0","1"].includes(riderSpeed),"Invalid rider speed option");
if(riderSpeed==="1"){
  assert(env.VITE_WS_PRIVATE_M02_R8_COACH==="1"&&!env.WS_ANDROID_RAIL_PREVIEW,"Private 69 Web only");
  env.WS_M02_UNIFIED_RIDER_SPEED="1";
}
const run=spawnSync(''')
write(tool,t)
c+='''
// The old numeric helper is intentionally tolerant. The human input port is strict.
export function riderChoice(value:number,upper:number,authorised:boolean){
  if(!authorised||!Number.isFinite(value)||!Number.isFinite(upper)||
     upper<cruiseMinMps||value<cruiseMinMps||value>upper||!Number.isInteger(value*10))return null;
  return speedChoice(value,upper,upper);
}

type Preset=typeof import("./rail-cart").railCartPreset;
type SpeedLane=RailLine["routes"]["main"];
/** Bound a manual request one fixed tick ahead. Only the original cart applies forces.
 * During a downward change, request the native brake until the lower setting is reached. */
export function riderDemand(lane:SpeedLane,s:number,d:1|-1,max:number,chosen:number,v:number,preset:Preset){
  const dt=1/60,speed=Math.abs(v);
  const cap=Math.min(chosen,railSpeedEnvelope(lane,s,d,max),railSpeedEnvelope(lane,s+d*max*dt,d,max));
  const roll=-d*lane.at(s).tangent[1]*preset.gravityFeel-preset.dragBaseMps2-speed*preset.dragSpeedFactor;
  // The stock controller starts its bounded safety brake above a 0.065 m/s dead band.
  if(speed+roll*dt>cap)return Math.max(.01,Math.min(cap,speed-.066));
  if(speed+(preset.tractionMps2+roll)*dt>cap)return Math.max(.01,Math.min(cap,speed));
  return cap;
}
'''
write(choice,c)
r=sub(r,'Envelope,speedChoice}', 'Envelope,riderChoice,riderDemand}')
r=sub(r,'&&!shaft&&!lift&&!o.lap?.automatic;', '''&&!shaft&&!lift&&!o.lap?.automatic&&
    !!through&&spec.id==="m02.silver-foothills"&&!o.pointDrive&&!turnout&&!sample&&!bank&&!trunk;''')
r=sub(r,'riderSpeedSelection===null||!mounted()?maximum:',
      'riderSpeedSelection===null||!mounted()||import.meta.env.VITE_WS_M02_UNIFIED_RIDER_SPEED==="1"&&(trip!=="off"||stopControl.view()?.mode==="AUTO")?maximum:')
r=sub(r,'  if(riderSpeedEnabled){','''  let syncRiderControls:(()=>void)|undefined;
  let chosenSpeed:number=originalLimitMps;
  if(riderSpeedEnabled){''')
r=sub(r,'slider.step=".05";','''slider.step=".1";
    slider.style.cssText="min-height:44px;width:min(34vw,208px);margin:0;accent-color:#e8c17a;touch-action:none";
    riderSpeedLabel.style.cssText="box-sizing:border-box;max-width:91vw;background:#141e25f7;border:1px solid #74634f;gap:7px;padding:2px 10px;font-size:13px;font-variant-numeric:tabular-nums";''')
start=r.index('    const read=document.createElement("span")')
end=r.index('  }\n  const chooser=',start)
r=r[:start]+'''    const panel=riderSpeedLabel,read=document.createElement("span");
    read.style.cssText="white-space:pre;line-height:1.4;text-align:right;min-width:6.4em";
    panel.append("目标车速",slider,read);output.after(panel);
    const brake=document.createElement("button");
    brake.type="button";brake.dataset.m02="brake";brake.textContent="制动";
    brake.style.cssText="background:#d2b481;color:#182126;border-color:#ebd5ae";
    key("auto").before(brake);
    const manual=()=>mounted()&&o.uiAvailable()&&!controls.hidden&&!receivingHold&&!o.claimBlocked?.()&&
      trip==="off"&&stopControl.view()?.mode!=="AUTO"&&!chooseOpen;
    const requested=()=>chosenSpeed;
    syncRiderControls=()=>{
      const allowed=manual(),v=vehicle.view();
      panel.hidden=!allowed;slider.disabled=!allowed;brake.hidden=!allowed;brake.disabled=!allowed;
      if(!allowed)return;
      const limit=railSpeedEnvelope(lane,v.s,v.direction,
        v.direction===1?originalLimitMps:Math.min(originalLimitMps,reverseCapMps));
      const chosen=requested(),effective=Math.min(chosen,limit);
      const value=chosen.toFixed(2)+" m/s",cap=limit.toFixed(2)+" m/s";
      const text=value+"\\n"+(v.direction===1?"前进":"倒车")+"上限 "+cap;
      if(read.textContent!==text){
        read.textContent=text;
        slider.setAttribute("aria-valuetext","目标 "+value+"，当前线路上限 "+cap);
      }
      panel.dataset.limit=String(limit);panel.dataset.effective=String(effective);
      panel.dataset.gear=String(v.direction);panel.dataset.arm=v.arm;panel.dataset.command=driver.view().label;
      panel.dataset.dwell=String(driver.view().dwell);panel.dataset.tick=String(v.tick);
      panel.dataset.reason=v.reason;panel.dataset.interventions=String(v.safetyInterventions);
    };
    slider.oninput=e=>{
      const value=riderChoice(slider.valueAsNumber,originalLimitMps,e.isTrusted&&manual()&&!slider.disabled&&!panel.hidden);
      if(value!==null)chosenSpeed=value;
      slider.value=String(requested());syncRiderControls?.();
    };
    brake.onclick=()=>{
      if(!manual())return;
      intent.clear();driver.park();note="制动停车";
    };
'''+r[end:]
r=sub(r,original(ride,'3151740ce9d0d658a0cfd6167c7cecb4dd54c975239cb665f53fd78c173c0936').splitlines()[898],
       '    if(import.meta.env.VITE_WS_M02_UNIFIED_RIDER_SPEED==="1")syncRiderControls?.();')
r=sub(r,'      const moving=vehicle.view();', '''      const moving=vehicle.view();
      if(import.meta.env.VITE_WS_M02_UNIFIED_RIDER_SPEED==="1"&&riderSpeedEnabled){
        const max=moving.direction===1?originalLimitMps:Math.min(originalLimitMps,reverseCapMps);
        riderSpeedSelection=riderDemand(lane,moving.s,moving.direction,max,chosenSpeed,moving.v,railCartPreset);
      }''')
write(ride,r)
