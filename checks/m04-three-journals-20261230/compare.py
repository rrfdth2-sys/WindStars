"""Read previous receipts only. No browser, live saves or route replay."""
from pathlib import Path
import sys,hashlib,json
if not __debug__:raise RuntimeError('assertions required')
D=Path(__file__).resolve().parent
X,H=map(lambda k:Path(k).resolve(),sys.argv[1:])
files=[(X/'native.json','6fcc2359169ba1224ab675bbb76e3c0c01d4b02b6124b05b8311d3ae398dfe04'),
 (X/'checked.json','2f745877ca82f1eaa081e81fb0d3adf844ef5a0074872c78f9447c8d23987f95'),
 (X/'audit.json','7ff8c6c4f3ffe63c048957c29a2e8681b07a9907ac6256d009666a189758ee4d'),
 (H/'coverage.json','927a4ed6a327607aba9436f7f4cc3c7cdbf42347393f2eb15c359dc7fd57041f')]
for f,h in files:assert hashlib.sha256(f.read_bytes()).hexdigest()==h
load=lambda p:json.loads(p.read_bytes())
old,prior,audit,archive=[load(f)for f,h in files]
n,c,m=[load(D/f)for f in ('native.json','checked.json','compose.json')]
assert n['final'] and n['treeDigest']==m['candidate']==c['candidate']['tree'] and n['pins']==96
assert m['base']==audit['build'] and m['stock']==audit['source']==c['stock']['tree']
assert c['stockLauncher']=='OK 101 '+audit['compiledWeb']
assert archive['manifest']==audit['manifest'] and prior['candidate']['tree']==old['treeDigest']==audit['overlay']
h=prior['outputs']
assert all(h[k]==m['outputs'][k]for k in m['sameAsFour'])
assert set(h)-set(m['outputs'])==set(m['removedFromFourOnly'])
assert all(c['candidate']['watched'][k]==v for k,v in c['originalTourFiles'].items())
for key in ['main','transformed','compiled','hooks','scenery','licence','land','flora']:
 assert prior['candidate'][key]==c['candidate'][key]==c['stock'][key]
for k in ['mounted','bodySha','adapter','follow','beforeTour','afterTour','shell','material','assets','gates','shellRoots']:
 assert n[k]==old[k],k
assert n['resources']==[r for r in old['resources']if r['key']!='bower']
assert n['lod']=={k:t for k,t in old['lod'].items()if k!='bower'}
assert n['outside']==[{**r,'visible':{k:v for k,v in r['visible'].items()if k!='bower'}} for r in old['outside']]
ref={r['id']:r for r in old['events']}
cur={r['id']:r for r in n['events']}
samples={}
for label in ['spawn','arrive-fork','arrive-roost','arrive-windward','arrive-lake','arrive-prism','guide-roost','guide-windward','guide-cascade']:
 a,b=cur[label],ref['guide'if label=='guide-cascade'else label]
 for key in ['p','angle','gated','hint','ground','layer','colliders','bodies','owner']:
  assert a[key]==b[key],(label,key)
 assert a['surface']=={k:v for k,v in b['surface'].items()if k!='bower'}
 samples[label]={k:a[k]for k in ['p','angle','hint','layer','colliders','bodies']}
same=['sourceAsset','stockRidge','compiler','three','dependencies','unchangedPrefix','unchangedSuffix','ridgeBytes']
for k in same:assert audit['linked'][k]==c['staticOnly'][k]
before=audit['linked']['addedBytes']+audit['linked']['ridgeBytes']
storage={k:sum(r['bytes']for r in old['resources']if r['key']==k)for k in ['roost','windward','bower']}
hold=storage.pop('bower')
storage['cascade']=sum(r['bytes']for r in n['assets'])
assert sum(storage.values())==1955200 and hold==495260
assert before==36921 and before-c['incrementBytes']==9077
historical={}
for k in ['owl','cascade','windward','bower']:
 a=archive['web'][k];o=archive['sources'][k].copy()
 if k=='windward':o['commit']='c72fcb2b51ddd3ec7cbb3a11f10572823bf6ab79'
 assert (a['status']=='COMPLETE')==(k!='bower')
 historical[k]=dict(**o,status=a['status'],last=a['last'],hint=a['route'],failure=a['failure'],distanceXZ=a['metresXZ'])
result=dict(scope='Current CPU menu checks and previous four-site Web receipts kept separate. No new Web or handset result.',
 base=m['base'],candidate=m['candidate'],four=m['four'],archive='c72fcb2b51ddd3ec7cbb3a11f10572823bf6ab79',referencePins={f.name:h for f,h in files},
 previousWebOnly=historical,identicalArrivalAndGuide=samples,surfaceLOD=sum(map(len,n['lod'].values())),undergroundLOD=len(n['gates']),
 surfaceMeshes=len(n['resources']),undergroundMeshes=len(n['assets']),meshAttributesOrInstanceBytes=storage,excludedInstanceAndAttributeBytes=hold,
 staticLink=dict(same=same,priorExtraBytes=before,currentExtraBytes=c['incrementBytes'],saving=before-c['incrementBytes']))
print(json.dumps(result,ensure_ascii=False,indent=1))
