"""Replay evidence from the two one-off cold launches. No writes, profile, game engine or browser required."""
import hashlib,json,lzma,sys,statistics
from itertools import pairwise,groupby
from math import dist,isclose
from pathlib import Path
if not __debug__:raise SystemExit('assertions required')
here=Path(__file__).resolve().parent
sha=lambda b:hashlib.sha256(b).hexdigest()
def read(k): return (here/k).read_bytes()
def data(k):return json.loads(read(k))
def fetch():
 if len(sys.argv)>1:
  assert len(sys.argv)==3 and sys.argv[1]=='--raw'
  path=Path(sys.argv[2])
  def get(k):return json.loads((path/k).read_bytes())
  return get('lease.json'),[get('disk-%d.json'%i)for i in range(3)],[get('receipt-%d.json'%i)for i in (1,2)]
 seal=data('stream.json')
 assert seal['leaseSHA256']==sha(read('lease.json'))
 disks=[];records=[]
 for i,v in enumerate(seal['disks']):
  assert v['file']=='disk-%d.json'%i
  b=read(v['file'])
  assert v['sha256']==sha(b)and v['bytes']==len(b)
  disks.append(json.loads(b))
 for i,v in enumerate(seal['browsers'],1):
  assert v['file']=='resume-%d.json.xz'%i
  b=read(v['file'])
  assert v['sha256']==sha(b)and v['bytes']==len(b)
  raw=lzma.decompress(b)
  assert v['rawSHA']==sha(raw)and v['rawBytes']==len(raw)
  r=json.loads(raw)
  assert (v['samples'],v['contacts'],v['events'])==tuple(len(r[k])for k in ['frames','touch','events'])
  records.append(r)
 return data('lease.json'),disks,records
l,disks,browsers=fetch()
assert len(disks)==3 and len(browsers)==2
assert l['started']and l['restoredPath']and l['exclusive']and l['sameInodeBefore']and not l['lockedAfter']and l['sameOrigin']and l['exit']==0 and l['attempts']==1
assert l['diskScript']==sha(read('disk.py'))=='72e4371150e66ffbde16def09df4fbc2e4a3d3fb23993846919346ee19c6fdca'
assert l['driver']==sha(read('smoke.mjs'))=='e1973ec2bb29f1cdfd3bd2573dc746d48e96da7e63ab42a8c682fb32f8b27418'
assert sha(read('probe.py'))=='b952d3f602b33dd99c4508d480ec4f3a838506695904433d2fd850500259cefd'
assert [q['number']for q in l['sessions']]==[1,2]and all(q['unlocked']and not q['code']for q in l['sessions'])
assert l['source']=='5cb5bdcd19431db0ccfe3d9c0e7ce5f7bf16382f828192f9c4afca26a22bb219'
assert l['candidate']=='781bdc8e9b83e1d8d3b1b0cc7d8eeadac86451729c1a91cbcfea27db0089ac62'
assert l['launcher']=='d80771d1c5162fb889d9e0a7697550d57b5469fa93fca1988b1d77b53a1bf6ce'
assert l['game']=='78086dd9d88a842eef246a715835821ae2eaf5af1429c847b31d16a8941e67fe'
previous=l['previous']
assert previous['raw']=='f304f7d11fa9229dd05df5156365f846eb1105309bf4a6613b68fa38ab592f5c'
assert previous['lease']=='13e58c65ee4574c7b159a4c1da6d9ae73f498507ffbb96b1ad25f8d54c6cb73b'
assert previous['exit']['closed']and not previous['exit']['connected']and previous['finalStep']==733
assert previous['diskHash']==disks[0]['sha256']=='10c5d0c5e6d45307bb4821ce755f04ea59accad15ad7e318abab5b166c56cb86'
assert previous['slot']==disks[0]['fingerprints']==[[483,'c5a1aa0af0b88b0a04eb64dd6b9c6ff440d244ca31ddd6b80f152d60d8afe8a9'],[23,'8ff43eb2dbd69878dcd55906ceb8b0809f8149da4194022a02ba94b889ccb5e6'],[28,'f83be30066d08af066437408a351c1b1823d84380813d6d14a9a2fefec2ea185']]
assert disks[0]['writes']==[0,0,0]and disks[0]['bytes']==9342
for a,b in pairwise(disks):
 assert a['bytes']==b['prefixBytes']and a['sha256']==b['prefixSHA256']
 assert b['keysSHA']==a['keysSHA']and b['fingerprints'][1:]==a['fingerprints'][1:]
 assert b['writes']==[len(b['appended']),0,0]
 assert all(not(set(r['changes'])-{'clock.hour','position.xyz'})for r in b['appended'])
 assert b['latest']['primary']==b['fingerprints'][0]
 assert all(r['counts']==[0]*4 and r['high']and r['flow']and r['layer']=='L0'and r['yaw']==0 for r in [a['latest'],b['latest']]+b['appended'])

def one(events,name,label=None):
 y,=[z for z in events if z['name']==name and (label is None or z.get('label')==label)]
 return y
def group(rows):return [k for k,g in groupby(rows)]
def flat(v):return v['p'][::2]
def idle(v):return v['ground']and not v['axis']and v['anim']=='idle' and v['cap']and not v['busy']
def verify(r,number,stop):
 pre,post=disks[number-1:number+1]
 assert r['round']==number and r['source']==l['source']and r['web']==l['candidate']and r['boot']==l['launcher']
 assert r['previousDisk']==pre['sha256']and r['driver']==l['driver']
 assert r['documents']==1 and not r['errors']and r['viewport']==dict(width=800,height=400)
 session,=r['runs']
 assert session['clean'] and not session['fresh']and session['openedAt']<session['closedAt']and session['files']>0
 events,frames,t=r['events'],r['frames'],r['touch']
 assert all(q['doc']==1 for q in events+frames+t)
 assert [q['ms']for q in events]==sorted(q['ms']for q in events)
 assert not any(q['name']in ['navigation','hold','shutdown-error']for q in events)
 ready=one(events,'ready')
 assert ready['ready']=='1'and ready['entry']and ready['coarse']and ready['multi']>0
 assert ready['res']==[800,400]*2 and ready['q']==2 and not ready['adaptive']and ready['documents']==1 and ready['bootId']==1
 assert not one(events,'open-request')['empty']
 for key in ['closed','shutdown']:
  s=one(events,key)
  assert s['closed']and not s['connected']
 mode=one(events,'closing')['mode']
 assert mode==['page-first','context-direct'][number-1]
 if number==1: assert one(events,'window-closed')['closed']
 else:assert not any(x['name']=='window-closed'for x in events)
 idx={q['n']:q for q in frames}
 assert len(idx)==len(frames)
 assert all(v['actor']==[65,28]and v['draw']['calls']>0 and v['draw']['triangles']>0 for v in frames)
 assert all(v['high']and v['sealed']and not v['unsafe'] and v['screen']==[800,400]for v in frames)
 assert all(v['buffers']==[True,True]and v['guard']==[7784,5,2]and v['closed']==[True]*6 for v in frames)
 assert all(v['solver']==[v['n'],v['n'],0]and not v['call'] and v['hp']==100 for v in frames)
 assert all(not v['busy']and v['cap']and not v['dialog']and not v['rideCSS']and not v['coach']and not v['service'] and v['phase']=='walk' for v in frames)
 assert all(v['car']==frames[0]['car']and not v['rail']and v['level'].startswith('L0')for v in frames)
 assert frames[0]['car'][0]=='m02.ridge-tide'and abs(frames[0]['car'][1]-1.8)<1e-6 and frames[0]['car'][2]==0
 assert all(v['colliders']==19369 and v['bodies']==627 for v in frames)
 gaps=[b['n']-a['n']for a,b in pairwise(frames)]
 assert min(gaps)>0
 assert all(v['trusted']and v['pointer']=='touch' and v['key']=='stick'and v['kind']!='pointercancel'and not v['off']for v in t)
 assert all(v['key']==v['under']for v in t if v['kind']in ['pointerdown','click'])
 cold=one(events,'restore')
 first=idx[cold['n']]
 assert idle(first)and first['ui'][0]==first['ui'][3]=='hit'
 assert cold['p']==first['p']==one(events,'snapshot','settled')['p'] and cold['priorXZ']==pre['latest']['xz']
 assert isclose(dist(flat(first),pre['latest']['xz']),cold['fromDiskXZ'])and cold['fromDiskXZ']<.08
 assert isclose(dist(flat(first),flat(stop)),cold['fromStopXZ'])and isclose(cold['p'][1]-stop['p'][1],cold['fromStopY'])
 beforeClose=one(events,'ready-to-close')
 assert beforeClose['mode']==mode and beforeClose['p']==idx[beforeClose['n']]['p']and idle(idx[beforeClose['n']])
 checks=[v for v in events if v['name']=='storage-check']
 assert all(v['version']==2 and v['world']=='windstars'and v['region']=='windstars.base.site.meadow'and v['layer']=='L0' and v['quality']==2 and not v['adaptive']for v in checks)
 assert all(v['fingerprints'][1:]==previous['slot'][1:]and v['visits']==v['stars']==v['items']==v['quests']==0 for v in checks)
 assert all(any(d['primary']==v['fingerprints'][0]and d['xz']==v['xz']for d in [pre['latest']]+post['appended'])for v in checks)
 assert checks[0]['label']=='cold'and isclose(dist(checks[0]['xz'],flat(first)),cold['fromColdSaveXZ'])
 updates=[v for v in events if v['name']=='native-storage-change']
 lifecycle=[v for v in events if v['name']=='lifecycle']
 for v in updates:
  assert v['key']==0 and v['event']=='domStorageItemUpdated'
  assert any(q['primary']==v['current']and q['xz']==v['xz']for q in post['appended'])
 for v in lifecycle:
  assert v['kind']in ['pagehide','visibilitychange']and v['trusted']
 return dict(process=number,browser=session['version'],entryMs=ready['ms'],closureMode=mode,elapsedMs=one(events,'shutdown')['ms'],filesSeen=session['files'],
  steps=[frames[0]['n'],frames[-1]['n']],frames=len(frames),maxStepGap=max(gaps),lostGroundSamples=[v['n']for v in frames if not v['ground']],contactCount=len(t),inputKeys=group(v['key']for v in t),
  diskEntry=pre['latest']['xz'],settled=first['p'],fromDiskXZ=cold['fromDiskXZ'],fromStopXZ=cold['fromStopXZ'],fromStopY=cold['fromStopY'],
  closing=beforeClose['p'],terminalDisk=post['latest']['xz'],terminalDistanceXZ=dist(flat(beforeClose),post['latest']['xz']),
  readyToCloseN=beforeClose['n'],closedStorageChanges=post['writes'],closeUpdated=post['latest']['primary']!=checks[-1]['fingerprints'][0],
  liveWriteReceipts=updates,lifecycleObserved=lifecycle)

r,s=browsers
assert r['outcome']=='CHECK-PERIODIC' and s['outcome']=='CHECK-REOPEN'
ev=r['events']
u=one(ev,'ready-to-close')
front=verify(r,1,dict(p=previous['position']));repeat=verify(s,2,u)
assert 2<front['fromStopXZ']<2.4 and repeat['fromStopXZ']<.08 and not s['touch']
t=r['touch'];frames=r['frames']
idx={q['n']:q for q in frames}
assert all(v['ground']for v in frames+s['frames'])
assert len({q['id']for q in t})==1 and [q['kind']for q in t]==['pointerdown','gotpointercapture','pointerup','lostpointercapture','click']
down=t[0];up=t[2]
push,leg,release=[one(ev,k,'short-slope')for k in ['push','leg','release']]
assert push['n']<=down['n']<up['n']<release['n']==leg['n']
assert [push['x'],push['z']]==previous['position'][::2]
assert all(v['p']==idx[v['n']]['p']for v in [leg,release])
assert idle(idx[release['n']]) and any(v['axis']and v['anim']=='walk'for v in frames if down['n']<=v['n']<=up['n'])
assert all(not v['axis']for v in frames if v['n']>up['n'])
rows=[v for v in frames if down['n']<=v['n']<=release['n']]
assert rows[0]['n']==down['n']and rows[-1]['n']==release['n']
path=sum(dist(flat(a),flat(b))for a,b in pairwise(rows))
assert max(dist(flat(a),flat(b)) for a,b in pairwise(rows))<.25
assert isclose(dist(flat(idx[leg['start']]),flat(leg)),leg['d'])and leg['gap']<.115
assert isclose(dist(flat(leg),previous['position'][::2]),leg['gap'])
assert 2<path<2.5
stable=one(ev,'steady');span=one(ev,'idle-window')
assert stable['n']==release['n']==span['start'] and span['n']-stable['n']>=252 and span['newPrimary']and span['fromSave']<.05
assert all(idle(v)for v in frames if v['n']>=stable['n'])
assert isclose(dist(flat(stable),flat(idx[span['n']])),span['d']) and span['d']<.05
live=one(ev,'storage-check','natural')
early=one(ev,'storage-check','released')
assert early['n']>=stable['n'] and live['n']-stable['n']>=252
assert early['fingerprints'][0]!=live['fingerprints'][0]
assert isclose(dist(live['xz'],flat(idx[span['n']])),span['fromSave'])
auto=front['liveWriteReceipts']
match,=[q for q in auto if q['current']==live['fingerprints'][0]]
assert early['ms']<match['ms']<=live['ms']and match['previous']==early['fingerprints'][0]
assert len(disks[1]['appended'])>=2
timing={tuple(d['primary']):d['deltaGameSeconds']for d in disks[1]['appended']}
period=timing[tuple(live['fingerprints'][0])]-timing[tuple(early['fingerprints'][0])]
# Clock is updated once per render, in increments clamped to 0.1 s.
assert isclose(period,4,abs_tol=.00001) and len(auto)==2
assert [v['current']for v in auto]==[v['primary']for v in disks[1]['appended'][1:3]]
assert [v['previous']for v in auto]==[v['primary']for v in disks[1]['appended'][:2]]
assert disks[1]['writes']==[4,0,0]
assert front['closeUpdated'] and front['terminalDistanceXZ']==0
assert [v['kind']for v in front['lifecycleObserved']]==['pagehide']*2+['visibilitychange']*2
assert [v['capture']for v in front['lifecycleObserved']]==[True,False,True,False]
assert [v['hidden']for v in front['lifecycleObserved']]==[False,False,True,True]
assert all(v['xz']==front['terminalDisk']and v['n']==u['n'] for v in front['lifecycleObserved'])
assert one(ev,'closing')['ms']<=front['lifecycleObserved'][0]['ms']<=front['lifecycleObserved'][-1]['ms']<=one(ev,'window-closed')['ms']
assert front['terminalDisk']==repeat['diskEntry']
assert repeat['fromDiskXZ']==repeat['fromStopXZ']
assert abs(repeat['fromStopY'])<.05
assert all(o['maxStepGap']<=6 for o in [front,repeat])
assert not repeat['liveWriteReceipts'] and not repeat['lifecycleObserved'] and not repeat['closeUpdated']
assert disks[2]['writes']==[1,0,0] and disks[2]['fingerprints']==one(s['events'],'storage-check','cold')['fingerprints']
assert disks[2]['fingerprints']==one(s['events'],'storage-check','recheck')['fingerprints']
assert repeat['readyToCloseN']<240 and repeat['terminalDistanceXZ']>0
assert all(len(d['appended'])>0 and d['latest']==d['appended'][-1]for d in disks[1:])
assert disks[1]['appended'][0]['primary']==one(ev,'storage-check','cold')['fingerprints'][0]
assert all(x['primary']!=q['primary'] for x,q in pairwise(disks[1]['appended']))
assert front['terminalDistanceXZ']==0 and len(front['lifecycleObserved'])==4
assert isclose(disks[1]['latest']['deltaGameSeconds']-timing[tuple(live['fingerprints'][0])],.4,abs_tol=.00001)
assert all(r['changes']==['clock.hour','position.xyz']for d in disks[1:]for r in d['appended'])
report=dict(scope='High production Linux Chromium, two independent launches of the same isolated 878 QA profile; no other game sessions included',
 result='PASS same-origin periodic save and page-first resume. Direct context shutdown did not persist the final pose. Callbacks not observed, not proof of their absence.',
 previousEvidence='46be3dd51df9f1f2323438cfa5b3de8607cb527f',source=l['source'],web=l['candidate'],files=l['game'],launcher=l['launcher'],
 runSeconds=l['elapsedS'],initialStop=previous['position'],firstResume=front,secondResume=repeat,
 walk=dict(aimStart=leg['start'],aimStartToIdleNetXZ=leg['d'],down=down['n'],up=up['n'],steady=stable['n'],pressedXZ=flat(idx[down['n']]),releasedAtIdle=stable['p'],sampledXZ=path,pressToIdleNetXZ=dist(flat(rows[0]),flat(rows[-1])),fromPriorStopXZ=leg['gap'],trustedEvents=len(t),actions=group(v['anim']for v in rows)),
 save=dict(idleSteps=span['n']-span['start'],simulationSeconds=(span['n']-span['start'])/60,wallSeconds=(span['ms']-stable['ms'])/1000,driftXZ=span['d'],observedPrimaryIntervalGameSeconds=period,elapsedBetweenWriteReceiptsSeconds=(auto[1]['ms']-auto[0]['ms'])/1000,periodicToPageCloseSeconds=disks[1]['latest']['deltaGameSeconds']-timing[tuple(live['fingerprints'][0])],periodicToClosedDeltaXZ=dist(live['xz'],front['terminalDisk']),periodicSHA=live['fingerprints'][0][1],whenReadXZ=live['xz'],gapXZ=span['fromSave'],toSecondResumeXZ=dist(live['xz'],repeat['settled'][::2]),priorMain=previous['slot'][0][1],lastBeforeCold2=disks[1]['latest']['primary'][1],compatUnchanged=previous['slot'][1:],progress='empty throughout'),
 controls=dict(groundedAllSamples=True,sampledOnly=True,carrierNeverTaken=True,guard=frames[0]['guard'],mine=frames[0]['car'],buffers=frames[0]['buffers'],closed=frames[0]['closed'],colliders=frames[0]['colliders'],bodies=frames[0]['bodies']),
 notRun=['strict continuous ground and other prior failure cases','device and GPU measurements','nonempty progression and user profiles','unsafe phase save rejection','OS kill or power loss','third cold boot'])
print(json.dumps(report,indent=1,ensure_ascii=False))
