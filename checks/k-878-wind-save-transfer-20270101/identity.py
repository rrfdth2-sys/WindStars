"""Authenticate the one closed QA profile and the two shipped runtimes before opening either one."""
from pathlib import Path
import hashlib,json,lzma,os,subprocess,sys,re
if not __debug__: raise SystemExit('enable checks')
sha=lambda b:hashlib.sha256(b).hexdigest()
def digest(f):return sha(f.read_bytes())
def read(p):return json.loads(p.read_bytes())
compact=lambda obj:json.dumps(obj,ensure_ascii=False,separators=(',',':')).encode()
def identity(work,seed,last,winglog,island,oldcold,wing,oldapp,newapp,pack,browser):
 assert seed==Path('/tmp/drybank-p1-wind-island-20270101/game')
 assert work==Path('/tmp')/'ws-k-878-wind-save-transfer-20270101'/'probe'
 assert not (work/'receiver').exists()
 assert seed.resolve()==seed and work.resolve()==work
 roots=[island,oldcold,wing,pack]
 hashes=['339f15ff38afc24043fe3835e9066819360aa55f4f6dcc1f66beab870c68fc87','c995621166ec0b0928b511c36632c6a6b5935e3bf356c7cb73e35bbd0c29fc64','5dcd3826185a3900dc132a6dfcae2ff5b50c84cb2a81f3c4506b19290e008581','174cc6e0f5f1e653e034e70dc0932ad8255d455c721ed8b01d524ec621511cbf']
 for d,h in zip(roots,hashes):
  assert digest(d/'SHA256SUMS')==h
  subprocess.run(['sha256sum','--quiet','--strict','--check','SHA256SUMS'],cwd=d,check=True)
 receipts=[]
 for d,p,n in zip(roots,[seed,last,winglog],['island','cold','wing']):
  s=read(d/'stream.json'); b=(p/(n+'.jsonl')).read_bytes()
  assert lzma.decompress((d/(n+'.jsonl.xz')).read_bytes())==b and sha(b)==s['sha256']
  assert digest(p/'lease.json')==digest(d/'lease.json') and read(p/'lease.json')['exit']==0
  rows=[json.loads(r)for r in b.splitlines()]
  assert rows[-1]['closed'] and rows[-1]['disconnected']
  receipts.append(dict(run=n,raw=sha(b),exit=digest(p/'lease.json'),closed=True))
 origin=read(oldcold/'origin.json');prev=read(oldcold/'after.json');info=origin['info'];src=read(wing/'origin.json')
 assert rows[0]['fresh']==False and rows[0]['profile']==info['profile']
 assert origin['wasFresh'] and origin['oldTrace']==receipts[0]['raw']==src['previousOrigin']
 assert rows[0]['priorTrace']==receipts[1]['raw']==src['priorTrace']
 home=seed/'.local/share/WindStars'
 directory=home/info['profile'];profile=directory/'Profile'
 assert os.listdir(home)==[info['profile']] and os.listdir(directory)==['Profile']
 assert not any(os.path.lexists(profile/n) for n in ('SingletonLock','SingletonCookie','SingletonSocket'))
 db=profile/'Default/Local Storage/leveldb'
 assert db.resolve()==db and set(os.listdir(db))=={'000003.log','LOG','LOG.old','CURRENT','MANIFEST-000001','LOCK'}
 log=db/'000003.log'
 assert not log.is_symlink() and log.stat().st_size==7154 and log.stat().st_mtime_ns<=(winglog/'lease.json').stat().st_mtime_ns
 data=log.read_bytes();assert sha(data)=='90050fadd46db89428dec26a8b398e688904da49f8bfdcacb5e95cfca53a475f'
 assert sha(data[:4056])==origin['singleLogSHA'] and sha(data[:5605])==prev['afterDigest']==rows[0]['singleLogSHA']
 prefix=b'_https://appassets.androidplatform.net\x00\x01windstars.mirror-perf.127k.windstars.u01-g-m02-unified-copy-v2.'
 main=prefix+b'windstars.save.2';mirror=prefix+b'wind-stars-v1'
 assert b'windstars.backup.' not in data and data.count(mirror)==data[:4056].count(mirror)==2
 assert sha(data.split(mirror)[-1][2:27])==origin['mirror']['sha256']
 writes=[]
 for m in re.finditer(re.escape(main),data):
  i=m.end();n=(data[i]&127)+128*data[i+1]-1
  assert data[i+2]==1
  raw=data[i+3:i+3+n];s=json.loads(raw)
  if len(writes)>=4:
   assert sha(compact([s[k]for k in origin['rewardKeys']]))==origin['rewardSHA']
   assert sha(compact({k:v for k,v in s.items()if k not in ('clock','position')}))==origin['stableSHA']
  writes.append(sha(raw))
 assert len(writes)==9 and writes[4]==origin['v2']['sha256']and writes[5:7]==prev['v2Append']
 assert s['stars']==['windstars.base.star.030'] and s['visits']==['windstars.base.trail.wind'] and s['position']['layer']=='L+1'
 assert s['prefs']['quality']==2 and s['prefs']['adaptive']==False
 x,y,z=s['position']['xyz'];assert [x,z+115]==src['savedXZ']
 m=read(pack/'package.json')
 assert newapp.name==Path(m['zip']['name']).stem and digest(newapp/'SHA256SUMS')==m['zip']['manifestSHA']
 assert sum(f.is_file() for f in newapp.rglob('*'))==123
 subprocess.run(['sha256sum','--quiet','--strict','--check','SHA256SUMS'],cwd=newapp,check=True)
 old=oldapp/'P1-Driving-QA/driving.mjs';new=newapp/'play.mjs'
 assert digest(browser)==info['chromium'] and digest(old)==info['launcher'] and digest(new)==m['launchSHA']
 assert digest(oldapp/'desktop-save.mjs')==digest(newapp/'desktop-save.mjs')==m['savePortSHA']
 assert m['profile']!=info['profile'] and m['web']=='781bdc8e9b83e1d8d3b1b0cc7d8eeadac86451729c1a91cbcfea27db0089ac62'
 for launcher,web in [(old,info['web']),(new,m['web'])]:
  check=subprocess.check_output(['node',launcher,'--verify'],env=dict(PATH=os.environ['PATH'],HOME=str(work),TMPDIR=str(work)),text=True)
  assert check.strip()=='OK 101 '+web
 return dict(receipts=receipts,manifests=hashes,oldLauncher=info['launcher'],oldWeb=info['web'],oldSource=info['qaSource'],oldProfile=info['profile'],newLauncher=m['launchSHA'],newWeb=m['web'],newSource=m['source'],newProfile=m['profile'],zip=m['zip']['sha256'],browser=info['chromium'],bridge=m['savePortSHA'],oldDisk=sha(data),prefixes=[4056,5605,len(data)],writes=writes,sourceMirror=origin['mirror']['sha256'],rewards=origin['rewardSHA'],stable=origin['stableSHA'],sourceXZ=[x,z+115],hour=s['clock']['hour'],stars=s['stars'],visits=s['visits'],unlocked=s['unlocked'],quests=len(s['quests']),items=len(s['items']),freshTarget=True,testOnly=True)
if __name__=='__main__':print(json.dumps(identity(*map(Path,sys.argv[1:])),indent=1))
