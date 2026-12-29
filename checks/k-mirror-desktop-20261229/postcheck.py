"""Re-read only the generated synthetic downloads after all three processes exit.
No Profile, saved browser state, externally supplied save, or file content is logged.
"""
from pathlib import Path
import json,hashlib,sys,math,re
if not __debug__:raise RuntimeError('assertions required')
root=Path(sys.argv[1]).resolve()
here=Path(__file__).resolve().parent
def sha(b):return hashlib.sha256(b).hexdigest()
def load(p):return json.loads(p.read_bytes())
def report(k):return load(root/(k+'.json'))
def canonical(v):return json.dumps(v,ensure_ascii=False,separators=(',',':')).encode()
s=report('sessions')
assert s['status']=='PASS'and s['driver']==sha((here/'driver.mjs').read_bytes())and s['script']==sha((here/'sessions.py').read_bytes())
assert s['manifest']==load(here/'build.json')['manifest']
assert (root/'inputs-summary.json').read_bytes()==(here/'inputs-summary.json').read_bytes()
runs=s['runs'];assert [r['mode']for r in runs]==['A','B','restart']
for r in runs:
 assert r['verifiedAfterExit']and r['exit']==0
 assert sha((root/(r['mode']+'.json')).read_bytes())==r['evidence']
a,b,c=[report(m)for m in ['A','B','restart']]
results=[];files={};decoded={}
for label,ledger,exports in [('A',runs[0]['afterExit'],a['exports']),('B',runs[2]['afterExit'],b['exports']+c['exports'])]:
 folder=root/('home-'+label)/'Downloads'/'WindStars'
 assert folder.resolve()==folder
 names={sha(p.name.encode()):p for p in folder.iterdir()}
 assert set(names)=={e['name']for e in ledger}
 for e in exports:
  p=names[e['nameTag']]
  assert e['label']not in files
  assert re.fullmatch('WindStars-'+('previous'if e['previous']else 'save')+'-[0-9a-f]{32}[.]json',p.name)
  assert p.is_file()and not p.is_symlink()and p.stat().st_mode&0o777==0o600
  value=p.read_bytes()
  assert 0<len(value)==e['bytes']<=1048576 and sha(value)==e['file']==e['artifact']
  env=json.loads(value)
  assert set(env)=={'kind','payload','sha256'} and env['kind']=='windstars-save'
  assert env['sha256']==e['payloadHash']==sha(env['payload'].encode())
  body=json.loads(env['payload']);q=e['data']
  assert body['saveSchemaVersion']==q['schema']==2
  assert body['position']=={k:q[k]for k in ['region','layer','xyz','yaw']}
  for k,h in q['fieldHash'].items():assert sha(canonical(body[k]))==h
  for k in ['clock','prefs']:assert sha(canonical(body[k]))==q[k]
  results.append(dict(label=e['label'],group=label,file=sha(value),content=env['sha256'],bytes=len(value)))
  files[e['label']]=value;decoded[e['label']]=body
 if label=='B':
  p=names[runs[1]['priorFiles'][0]['name']]
  assert p.name=='WindStars-save-'+'0'*32+'.json' and not p.is_symlink()
  assert p.read_bytes()==b'private synthetic sibling\n'
assert len(results)==10
assert files['primary']==files['repeat']
assert files['B-start']==files['B-start-backup']
assert files['B-before']==files['B-original-backup']==files['restart-backup']
for key,zone,stars,quest,volume,shake in [('primary','silver',[4,12,22],'dawn',.37,False),('B-before','mirror',[9],'dusk',.69,True)]:
 d=decoded[key]
 assert d['unlocked']==['windstars.base.site.'+z for z in ('meadow',zone)]
 assert d['stars']==['windstars.base.star.%03d'%n for n in stars]
 assert d['quests']==['windstars.cloud-harbor.'+quest+'.beacon']
 assert d['prefs']['quality']==2 and d['prefs']['shake']==shake and d['prefs']['volume']==volume and not d['prefs']['adaptive']
base=decoded['primary'];dist=[]
for key in ['B-current-before-refresh','B-before-restart','restart-current']:
 d=decoded[key]
 assert {k:v for k,v in base.items()if k!='position'}=={k:v for k,v in d.items()if k!='position'}
 assert all(base['position'][k]==d['position'][k]for k in ['region','layer','yaw'])
 dist.append(math.dist(base['position']['xyz'],d['position']['xyz']))
 assert dist[-1]<=.25
print(json.dumps(dict(script=sha(Path(__file__).read_bytes()),sessions=sha((root/'sessions.json').read_bytes()),
 verifiedAfterAllExits=results,sameRepeatBytes=True,sameOldBackupBytes=True,sameProgressPreferencesAndClock=True,
 unrelatedSiblingPreserved=True,positionDifferencesMetres=dist),indent=2))
