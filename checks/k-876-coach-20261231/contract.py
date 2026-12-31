"""Check only the current source and previously redacted star evidence. Never reads a browser profile."""
from pathlib import Path
import json,hashlib,subprocess,sys
assert __debug__
root=Path(__file__).resolve().parent
pkg,star=map(lambda p:Path(p).resolve(),sys.argv[1:])
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
read=lambda p:json.loads(p.read_bytes())
m=read(root/'inputs.json')
assert sha(root/'inputs.json')=='b04cb6f948f91749f5aad0483dc77a84283b899acd4c8c617650f8c88f802e85'
src=pkg/'brook/coach'
assert all(sha(src/k)==v for k,v in m['files'].items())
p=pkg/'brook/web1/observed.json'
assert sha(p)=='93ffd64a18bb4acece1d0fad05c87780ea06636131bd0db242c9667d2330bcb2'
flags=read(p)['effective']
want='M02_UNIFIED_YARD M02_UNIFIED_YARD_BENCH M02_UNIFIED_YARD_DOCK M02_UNIFIED_YARD_SEAT M02_YARD_SAFE_RELOAD M02_YARD_SHAFT_CLOSED_RECEIVER PRIVATE_M02_R8_COACH'.split()
assert len(flags)==57 and all(flags['VITE_WS_'+q]=='1'for q in want)
lines={}
def pins(label,file,need):
 b=(src/'src'/(file+'.ts')).read_text().splitlines()
 assert 'src/'+file+'.ts'in m['files']
 loc=[]
 for phrase in need:
  i=next(i for i,z in enumerate(b,1) if phrase in z and (not loc or i>=loc[-1]))
  loc.append(i)
 lines[label]=dict(file=file,lines=loc)
yard='cartography/m02-unified-yard.local'
coach='cartography/m02-coach-service.local'
pins('interlocks',yard,['prior.noPublicRouting!==true','Original closed shaft receiver not mounted','Missing coach interlocks'])
pins('dispatch',yard,['const availableForCoach=', 'safeFloor()', 'zone==="surface"', 'zone==="mine-store"', 'arm==="brake"', '召唤客车','!availableForCoach()', 'coach=mountCoachService(', 'coach.call()', 'coach?coach.yardTransferSaveTarget()'])
pins('arrival',coach,['function call()', 'startEmptyPassengerArrival()', 'phase="calling"', 'function recall(', 'waiting-area-lost','yard-complete','empty-passenger-arrive','phase="docked"', 'train.step(dt)', 'function open()', 's.shaft.authorisedVehicle!==null', 'rig.openBoarding("passenger"'])
pins('plate','cartography/m02-transfer-native-fixture',['function openBoarding(', 'const edge=new V(', 'const sill=p0.', 'length=delta.length()', 'length>=.40&&length<=.88', 'length+.046,.056,.75'])
pins('separateDockRoll','cartography/m02-transfer-travel',['function beginDockRoll(', 'role==="passenger"?.42:.58'])
pins('seat','cartography/m02-docked-passenger.local',['const duration=.42','function sit()', 'phys.grounded', 'host.save();host.clearFootInput()', 'setEnabled(false)','function stand()', 'phase="stand"', 'host.releasePhysics(game.p);host.save()'])
pins('view','cartography/m02-cabin-camera.local',['dataset.yard="vista"', 'outside=current','返回车内','aria-pressed','车外视野受阻'])
pins('dryFloor',coach,['const dryAnchor=', 'castRayAndGetNormal', 'group!=="deck"', 'waters.sample(anchor', 'phys.canStand(anchor)', 'return null','return anchor.clone()'])
pins('safeSave',coach,['function yardTransferSaveTarget()', '!rider.busy()', 'game.p.distanceTo(plate.sill)>2.5', 'return dryAnchor();'])
pins('save','main',['prepareV2Copy(localRailCandidateStorage(localStorage,','function save()', 'record(book.data.stars','rail?.yardTransferSaveTarget?.()', 'world.locate(yardSave,yaw)', 'yardSave===undefined', 'world.locate(p, yaw)', 'book.persist()', 'world.restore(book.data.position)','存档保护 · 无法还原原位置', 'dialog.addEventListener("close", save)', 'addEventListener("pagehide", save)'])
pins('persist','core/save',['persist() {','this.store.getItem(SLOT) === this.last','this.store.setItem(SLOT, raw)','legacyView(this.data)','this.store.setItem(OLD, legacy)'])
pins('restore','world/world',['restore(location: Location)','this.layer(p) !== location.layer', 'this.identify(p) !== location.region', 'this.phys.canStand(p, swimming)','this.phys.surface(p.x, p.y, p.z)'])
assert sha(star/'SHA256SUMS')=='46b7fe6bdb0e41d36f080c9f9565ff826830e1de9b4e8788e33a45d6fc2db451'
subprocess.run(['sha256sum','--check','--quiet','SHA256SUMS'],cwd=star,check=True)
assert sha(star/'verified.json')=='4d391e5324ea7025baac1cf04ea2c4ea874aa1f826392f9b0bb40d9d09422261'
assert subprocess.check_output([sys.executable,'-B','audit.py'],cwd=star)==(star/'verified.json').read_bytes()
old=read(star/'verified.json')
assert old['source']==m['source'] and old['web']==m['web']
s=old['storage']
assert s['starAndNonPositionProgressPreserved'] and s['actualProgressCounts']['stars']==1 and not s['unscopedOrBackupKeysObserved']
assert s['changedAcrossSecondRestart']==['clock','position']
checks=s['checkpoints']
assert len(checks)==5 and all(i['stars']==i['hud']==1 for i in checks)
out=dict(scope='876 source check and prior redacted Web trace verification only. No ride or save creation here.',buildFlags=want,observed=sha(p),lineAnchors=lines,
 previous=dict(commit=m['before'],verified=sha(star/'verified.json'),firstReceipt=old['firstReceipt'],followReceipt=old['followReceipt'],count=1,afterReopen=s['changedAcrossSecondRestart'],starHash=checks[-1]['starField'],priorProfileRead=False),
 distinction='Plate span is determined by edge and sill at the actual stop. The 0.42 m dock roll and 0.42 s pose blend do not measure the span.')
print(json.dumps(out,indent=2))
