// Same live driver's controls as pickup, now with a named manual stop.
const details={autoChosen:false,peaks:{},origin:null,roll:null,parked:null,returned:null}
const train=()=>j(d.m02DualTrains)[2]
const live=()=>j(d.m02TideCall)
const journal=createHash('sha256')
function key(code,down){
 actions.push([n,code,down])
 assert(handle.keyEvent({code,repeat:false},down))
}
function selectDestination(id){
 const ui=nodes.find(x=>x.id==='m02-rail-controls'&&!x.hidden)
 const buttons=nodes.filter(x=>x.dataset.m02Destination===id&&ui.children.includes(x.parent)&&x.parent.dataset.m02Picker==='true'&&!x.parent.hidden&&!x.hidden&&!x.disabled)
 assert.equal(buttons.length,1,'No visible destination for '+id)
 actions.push([n,'manual',id]);buttons[0].click();details.autoChosen=true
}
function observeLeg(){
 const t=train()
 journal.update(JSON.stringify([n,t,live(),j(d.m02LiftRide),j(d.m02TideSwitch),phys.capsule.isEnabled(),d.m02RidePhase,phys.grounded])+'\n')
 details.peaks[phase]=Math.max(details.peaks[phase]??0,Math.abs(t[2]))
}
function journey(){
 const id=d.m02Station,first=train()[1]
 details.origin=first;details.station=id
 assert.equal(id,'m02.tide-ledge.b')
 phase='boarding';press('board');advance(54);mark('ride')
 assert(handle.mounted()&&handle.busy()&&!phys.capsule.isEnabled())
 phase='depart';key('KeyW',true);advance(54);key('KeyW',false);mark('moving')
 const initial=train()[2]
 assert(initial>0)
 phase='coast';advance(6);mark('coasting')
 details.roll=train().slice(1,3)
 assert(details.roll[1]>0&&details.roll[1]<=initial&&details.roll[0]>first)
 phase='select';press('auto');advance(1);selectDestination(id)
 phase='braking';advance(90);mark('stopped')
 details.parked=train()[1];assert(train()[2]===0&&details.parked-first>.1&&handle.mounted())
 phase='return';key('KeyS',true)
 for(let i=0;i<300;i++){
  advance(1)
  if(train()[2]===0&&Math.abs(train()[1]-first)<.05)break
 }
 key('KeyS',false);advance(24);mark('returned')
 details.returned=train()[1]
 assert(train()[2]===0&&Math.abs(details.returned-first)<.05&&handle.mounted())
 phase='exit';press('exit');advance(54);mark('landed')
 assert(phys.grounded&&phys.capsule.isEnabled()&&!handle.busy()&&j(d.m02ShaftDismount)?.capsuleEnabled&&phys.canStand(p))
 phase='rest';advance(36);mark('held')
 assert(phys.grounded&&phys.capsule.isEnabled()&&d.m02Station===id&&button('board'))
 details.completed=true
}
