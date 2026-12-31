"""Compare independent Web observations with like-for-like CPU stops. Never append them to the run.
With no arguments, needs the two Web evidence directories from the parent commit in ../."""
from pathlib import Path
import sys,math,json,hashlib,lzma
if not __debug__:raise RuntimeError('Assertions required')
here=Path(__file__).resolve().parent
profiles={
  "coach/inputs": {
    "path": "checks/k-876-coach-20261231/inputs.json",
    "sha256": "b04cb6f948f91749f5aad0483dc77a84283b899acd4c8c617650f8c88f802e85",
    "blob": "fd4a99bf6d354ef16afce64a4be267e22aa80489"
  },
  "coach/verified": {
    "path": "checks/k-876-coach-20261231/verified.json",
    "sha256": "6676762e9b823ccfb40339b37ad7e80a5f8f33e46df5a767f816031180ca83c8",
    "blob": "f7a624e0b51a0d461822c879987d5181a821d79e"
  },
  "save/identity": {
    "path": "checks/k-876-save-20261231/identity.json",
    "sha256": "1f995c678acf77d8318f5fbb89a3a63c64c0b0e3b4b11053629c720446f7208a",
    "blob": "e3d7d5e3865aacc30c41f41b07bd2ca3d6781689"
  },
  "save/verified": {
    "path": "checks/k-876-save-20261231/verified.json",
    "sha256": "db8d3106a366c0492970526e6ff84c906ace5ed8f71e973ac2c646df59af46b7",
    "blob": "e5e810f6c0163eb8ddd432d7c58d7556c5c19d2e"
  }
}
source='f4772542793df5b79c9cb0d54689c5415bd406b8'
if len(sys.argv)==3:
 loc={'coach':Path(sys.argv[1]),'save':Path(sys.argv[2])}
else:
 assert len(sys.argv)==1
 loc={k:here.parent/('k-876-'+k+'-20261231')for k in ['coach','save']}
def prior(k):
 profile=profiles[k]
 name=profile['path'].split('/')[-1]
 data=(loc[k.split('/')[0]]/name).read_bytes()
 assert hashlib.sha256(data).hexdigest()==profile['sha256']
 assert hashlib.sha1(b'blob '+str(len(data)).encode()+b'\0'+data).hexdigest()==profile['blob']
 return json.loads(data)
def local(fn):return json.loads((here/fn).read_bytes())
coach=prior('coach/verified');ci=prior('coach/inputs')
mine=prior('save/verified');mi=prior('save/identity')
who=local('identity.json')
for i in [ci,mi]:
 assert i['flags']==who['flags']==57 and i['launcher']==who['launcher']
 assert i['staticMatched']==who['originalAssets']==70 and i['playFilesMatched']==120
 assert i['webFiles']==who['fileCount']==101 and i['web']==who['web']
assert ci['zipHash']==mi['zipHash']=='f7d3949eae1bb9028b2b41117a4ec4445441afe2aacf1a4b9f28a4b57454fae3'
assert ci['source']==mi['trees'][-1]['source']==who['source']==coach['source']
assert coach['web']==mine['web']==who['web']
assert mine['sampledGuard']==coach['guards']['guard']==[7784,5,2]
assert mine['bothBuffersPresent'] and coach['guards']['buffers']==2
assert coach['touch']['trustedAll'] and coach['highAll'] and not coach['adapting']
assert coach['coach']['stages']==['calling','docked']
assert 'yard/depart' not in coach['touch']['buttons'] and 'yard/return' not in coach['touch']['buttons']
def records(stage):
 part=local(stage+'/part.json')
 for block in part['chunks']['frames']:
  data=(here/stage/block['file']).read_bytes()
  assert hashlib.sha256(data).hexdigest()==block['sha256']
  for b in lzma.decompress(data).splitlines():yield json.loads(b)
surface=list(records('ashore'))
one=lambda label:next(q for q in surface if q['phase']==label)
atStop=one('yard:deploy')
wc=coach['coach']
assert atStop['coach']['id']==wc['id'] and atStop['coach']['brake']==wc['lastBrake']=='brake'
assert atStop['coach']['v']==wc['lastSpeed']==0
assert abs(atStop['coach']['total']-wc['measuredM'])<1e-6
assert atStop['coach']['permitted']==wc['arrival']['permitted']
assert atStop['coach']['edge']==coach['plate']['edge'] and atStop['coach']['sill']==coach['plate']['sill']
for k in ('enter','leave'):
 assert coach['plate']['crossings'][k]['groundAll'] and coach['plate']['crossings'][k]['middle42cmBracketed']
sit=next(q for q in surface if q['coach'] and q['coach']['seat']=='seated')
distWindow=math.dist(sit['p'],wc['seated'])
distExit=math.dist(surface[-1]['p'],wc['exit']['position'])
assert distWindow<.1 and distExit<.2
r={'note':'Separate Web sessions, independent reference only. No through-Web or device result. Same descriptors are not shared live objects.','sourceRef':source,'web':who['web'],'source':who['source'],'reports':profiles,'joinedSteps':0,'coachStop':{'id':wc['id'],'railM':wc['measuredM'],'permitted':atStop['coach']['permitted'],'brake':wc['lastBrake'],'plateEdgeAndSillIdentical':True,
 'windowPositionDiff3DM':round(distWindow,7),'exitPositionDiff3DM':round(distExit,7),'WebContactedSeat':True,'WebSeatedDeparture':False}}
if (here/'low/part.json').is_file():
 arrival=list(records('low'))[-1]
 assert arrival['board'] and not arrival['mounted'] and arrival['cap'] and arrival['ground']
 assert mine['station']==arrival['station'] and mine['stoppedCar'][:3]==[arrival[k] for k in ('load','s','v')]
 dist=math.dist(mine['disembarkPosition'],arrival['p'])
 assert dist<.2
 r['mineStop']={'key':arrival['station'],'stopped':mine['stoppedCar'][:3],'exitPositionDiff3DM':round(dist,7),'WebStationaryRefresh':mine['seatedReload']['boardAvailable'],'WebMovingDescent':False}
print(json.dumps(r,indent=2,ensure_ascii=False))
