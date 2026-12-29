// One continuation of the tide input, through the actual upper landing.
// Read the original displays and use the game's existing controls.
const details={phases:[],violations:[],moving:0,maxMovingWithPin:0,topM:0,westRead:0,firstMotion:null,lastMotion:null}
const journal=createHash('sha256')
const live=()=>j(d.m02TideCall),liftRead=()=>j(d.m02LiftRide),railRead=()=>j(d.m02DualTrains)?.[2],points=()=>j(d.m02TideSwitch)
function check(x,name){
 if(!x){if(!details.violations.includes(name))details.violations.push(name);return false}
 return true
}
function observeLeg(){
 const q=live(),t=liftRead(),a=railRead(),sw=points()
 journal.update(JSON.stringify([n,q,t,a,sw,d.m02Station,d.m02Blocker,d.m02RidePhase,phys.capsule.isEnabled(),phys.grounded,handle.mounted(),handle.busy()])+'\n')
 if(n<49||!q?.calling)return
 const label=q.block+'/'+(t?.phase??'-')
 if(details.phases.at(-1)?.[1]!==label)details.phases.push([n,label])
 check(!q.fault&&q.live,'lost call or shell')
 check(!handle.mounted()&&phys.capsule.isEnabled()&&phys.grounded,'platform')
 if(sw?.real?.locked==='west')details.westRead++
 if(t){
  details.topM=Math.max(details.topM,t.y)
  details.maxMovingWithPin=Math.max(details.maxMovingWithPin,t.movingWithPin)
  if(Math.abs(t.dy)>1e-9){
   details.moving++
   details.firstMotion??=n;details.lastMotion=n
   check(t.boltsClear&&!t.movingWithPin&&t.closed?.every(Boolean)&&t.clamped&&t.custody==='deck','vertical interlock')
   check(t.empty&&t.emptyGrant&&!t.rider&&t.owner===q.id&&a[2]===0,'empty custody')
  }
 }
}
function rideKey(code,down){
 actions.push([n,code,down])
 assert(handle.keyEvent({code,repeat:false},down),'key rejected')
}
function journey(){
 try{
  const home=railRead()[1]
  phase='call';press('call');advance(24);mark('called')
  assert(live().calling&&railRead()[2]>0&&!handle.busy())
  let oldBlock=''
  while(n<12580&&live()?.calling){
   phase=live().block
   if(phase!==oldBlock||n%1200===0){mark(phase+'-'+n);oldBlock=phase}
   advance(1)
  }
  mark('upper-arrival');details.endCall=n
  const upper=railRead()[1];details.fromM=home;details.upperM=upper
  check(n<12580&&!live().calling&&!live().fault&&railRead()[2]===0&&upper-home>100,'arrival')
  check(liftRead().phase==='dock'&&liftRead().side==='high'&&liftRead().permit,'landing')
  check(details.moving>0&&details.maxMovingWithPin===0&&details.westRead>0,'crossing')
  phase='arrived';advance(30);mark('upper-rest')
  if(!check(phys.grounded&&phys.capsule.isEnabled()&&!handle.busy()&&d.m02CanBoard==='true'&&Math.abs(railRead()[1]-upper)<1e-5,'can board'))return
  phase='boarding';press('board');advance(54);mark('onboard')
  if(!check(handle.mounted()&&handle.busy()&&!phys.capsule.isEnabled(),'boarded'))return
  phase='passenger-out';rideKey('KeyS',true);advance(150);rideKey('KeyS',false);mark('outbound')
  const out=railRead()
  phase='passenger-stop';advance(90);mark('outbound-brake')
  details.excursionM=upper-railRead()[1]
  check(out[2]<0&&details.excursionM>.5&&railRead()[2]===0,'reverse and brake')
  phase='passenger-back';rideKey('KeyW',true)
  for(let i=0;i<360;i++){
    advance(1)
    if(railRead()[2]===0&&Math.abs(railRead()[1]-upper)<.02)break
  }
  rideKey('KeyW',false);advance(60);mark('returned')
  details.returnErrorM=Math.abs(railRead()[1]-upper)
  if(!check(details.returnErrorM<.1&&railRead()[2]===0&&handle.mounted(),'returned to platform'))return
  phase='exit';press('exit');advance(54);mark('landed')
  check(phys.grounded&&!handle.busy()&&phys.capsule.isEnabled()&&phys.canStand(p),'safe dismount')
  phase='rest';advance(36);mark('held')
  check(phys.grounded&&!handle.busy()&&phys.capsule.isEnabled()&&Math.abs(railRead()[1]-upper)<.1,'safe rest')
  details.completed=true
 }catch(e){
   details.violations.push('CHECK_FAILED')
   console.error('Journey check',n,phase,String(e?.stack).slice(0,800))
 }
}
