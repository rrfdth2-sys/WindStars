"""Export only numeric summaries and digests. Do not copy deployment data, profiles or saves."""
from pathlib import Path
from hashlib import sha256
import csv,json,sys,re,os
assert __debug__ and len(sys.argv)==5,'export.py geometry|native|entry WORK BASE69 OUT'
os.umask(0o077)
mode=sys.argv[1]
w,base,out=map(Path,sys.argv[2:])
def sha(b):return sha256(b).hexdigest()
def read(p):return json.loads(p.read_bytes())
def save(file,data):
 with (out/file).open('x') as f:json.dump(data,f,indent=1,ensure_ascii=False);f.write('\n')
def digest(a):return sha(json.dumps(a,sort_keys=True,separators=(',',':')).encode())
def source(work):
 inp=read(work/'source.manifest.json');h=sha256()
 for k in sorted(inp):
  b=(work/'coach'/k).read_bytes();assert sha(b)==inp[k]
  h.update(k.encode()+b'\0'+b+b'\0')
 assert h.hexdigest()==read(work/'web-coach.json')['source'] and len(inp)==849
 files=read(work/'web.manifest.json')
 assert sha((work/'web.manifest.json').read_bytes())==read(work/'web-coach.json')['manifest']['sha256']
 data={r['name']:(work/'web-coach'/r['name']).read_bytes() for r in files}
 assert all(sha(data[r['name']])==r['sha256'] for r in files) and len(data)==100
 fixed={k:sha(v) for k,v in data.items() if not k.startswith('assets/') and k!='index.html' or k.endswith('.css')}
 names={k:re.sub(r'-[\w-]{8}\.js$','.js',k) for k in data if k.startswith('assets/') and k.endswith('.js')}
 assert len(names)==len(set(names.values()))==28
 code={}
 for k in [*names,'index.html']:
  v=data[k]
  for orig,new in names.items():v=v.replace(Path(orig).name.encode(),Path(new).name.encode())
  code[names.get(k,k)]=sha(v)
 return inp,fixed,code
def report(folder,arm,detail):
 r=read(folder/'private.json')
 assert r['arm75']==arm and r['lane75']==('survey' if detail else 'run')
 assert r['state']=='PASS_DASH' and r['settlement'] and r['path']['noRescueWarp']
 assert r['ticks']==len(r['samples'])==r['path']['worldSteps']==r['solver']['steps']==(388 if detail else 286)
 assert sha((folder/'yard.mjs').read_bytes()+(folder/'host.ts').read_bytes())==r['test']
 assert r['bootstrap']['buffers']==[True,True] and not r['bootstrap']['publicRoute'] and r['bootstrap']['empty']
 assert r['source']==read((base if arm=='A' else w/'on')/'web-coach.json')['source']
 selected=['position','action','animation','ground','speed','health','air','fly','climb','swim','layer','yard','clock70']
 series=r['samples'];C=r['case75']
 assert all(x['solves']==x['outers']==1 and x['health']==100 and x['extra70']==0 for x in series)
 assert all(not x['fallback'] and not x['bypass'] for x in series[:C['cleanSteps']])
 assert not r['candidateKeys'] or all(k.startswith('windstars.u01-g-m02-unified-copy-v2.') for k in r['candidateKeys'])
 p={k:r[k] for k in ['source','main','test','motion','ticks','initialCount','solver','dock62','path']}
 p.update(nonForge=r['initialCount']-r['bootstrap']['forgeCount'],guard=r['guards']['guard'],buffers=r['bootstrap']['buffers'],
   actor=digest([[x[k] for k in selected] for x in series]),props=digest([x['props70'] for x in series]),
   storage=digest([x['save70'] for x in series]),mixedHUD=digest([x['pose'] for x in series]),
   gameplay=digest([[x[k] for k in ['active','masked','reads','solves','covered','hot','fallback']] for x in series]))
 if detail:
  assert r['firstFallback']['tick']==387 and r['firstFallback']['why']==C['fault']['why']
  assert all(x['active']==7784 and x['fallback']==C['fault']['why'] for x in series[-2:])
  p["movement"]=p.pop("motion")
  p.update(C)
 else:
  assert not r.get('firstFallback') and not r['solver']['bypass']
  p.update(peakRSSKiB=r['peakRSSKiB'],far=r['far75'],throws=digest(C['throws']))
 return p,series
if mode=='geometry':
 a,f,u=source(base);b,g,v=source(w/'on')
 changed=[k for k in sorted(a) if a[k]!=b[k]]
 assert f==g and set(u)==set(v) and changed==['src/cartography/m02-s43-carrier.ts']
 result=dict(changed=changed,sameInputFiles=848,sameFixedAndCSS=len(f),fixedDigest=digest(f),
   normalizedChanges=[k for k in sorted(u) if u[k]!=v[k]])
 for arm in 'AB':
  p,series=report(w/('verify-'+arm),arm,True)
  p['eastTrace']=digest(p['throws'][:2])
  with (out/('support-'+arm+'.csv')).open('x') as file:
   writer=csv.writer(file,lineterminator='\n')
   writer.writerow(['section','hand','halfStep','tread_1e7','normal_1e7','ray_1e7'])
   for i,s in enumerate(p['support']):
    for row in s.pop('record'):writer.writerow([i,*row])
  result[arm]=p
 save('geometry.json',result)
elif mode=='native':
 result={}
 for item in ['A1','B1','B2','A2']:
  p,rows=report(w/'abba'/item,item[0],False)
  result[item]=p
  with (out/(item+'.csv')).open('x') as f:
   wr=csv.writer(f,lineterminator='\n')
   times=['cpu','sim','world','solve','rail','index','pre']
   other=['reads','trees','full','active','masked','scans','reused','revoked','solves','health','ground','action']
   wr.writerow(['step',*[k+'_us' for k in times],*other])
   for x in rows:wr.writerow([x['tick'],*[round(x[k]*1000) for k in times],*[x[k] for k in other]])
 save('native.json',result)
elif mode=='entry':
 for item in ['A1','B1']:
  r=read(w/('single-'+item)/'entry.json')
  assert r['item']==item and r['quality']==2 and r['offline'] and not r['errors']
  assert not any(k in str(r) for k in ['/tmp/','/workspace/','save.2','privateFixture'])
  save('entry-'+item+'.json',r)
else:raise ValueError(mode)
