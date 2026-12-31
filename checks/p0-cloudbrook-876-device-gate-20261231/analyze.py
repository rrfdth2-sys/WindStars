"""Recompute the desktop decision and review each real browser recording. No browser access needed."""
from pathlib import Path
import hashlib,json,math,subprocess,sys
assert __debug__
here=Path(__file__).resolve().parent
previous=here.parent/'p0-cloudbrook-frame-876-20261231'
def get(n):return json.loads((here/n).read_bytes())
def sha(buf):return hashlib.sha256(buf).hexdigest()
def q(a,p):
 x=sorted(v for v in a if v is not None)
 return x[math.ceil(p*len(x))-1] if x else None
def stats(a):return dict(p50=q(a,.5),p95=q(a,.95),low=min(a),high=max(a))
def decision():
 w=get('windows.json');v=w['observed']
 assert w['requirements']['minGiB']==6 and v['availableGiB']<6 and v['availableMiB']<6144
 assert w['desktopGameStarts']==w['desktopFilesTransferred']==w['usbOperations']==w['profileReads']==w['userAppsClosed']==0
 assert v['powerOnline']==[True]and v['powerLine']=='Online'and v['idleDisplay']=='unknown'
 assert v['make'].startswith('ASUSTeK') and any(g['Name']=='AMD Radeon RX 7700S'and g['Status']=='OK' for g in v['video'])
 r=get('kit-rebuild.json');assert r['matches']and r['observedSourceEqual']and r['files']==31 and r['rawSourceFiles']==876
 return {'windows':'NOT RUN. Low available RAM. User idle and in-game hardware acceleration unknown.',
  'osGiB':v['availableGiB'],'counterGiB':round(v['availableMiB']/1024,4),'minimumGiB':6,'android':'NOT RUN'}
def cloud():
 lease,review=get('lease.json'),get('web.json')
 pins=json.loads((previous/'private-readback.json').read_bytes())['verified']
 assert review['complete'] and review['untrustedStartBlocked'] and review['inputSeen'] and review['landingSeen'] and not review['problemsCount']
 assert lease['code']==0 and lease['result']=='finished'
 assert [x['reason']for x in review['captures']]==['manual','travel']
 assert lease['entered']and lease['held']and lease['released'] and lease['attempts']==1
 assert lease['driver']==sha((previous/'check-web.mjs').read_bytes())
 assert review['expected']==pins['pins']['observed']
 out={'scope':'Linux software WebGL measurement path only. Not a Windows or Android benchmark.',
  'bundleSha256':pins['sha256'],'manifest':review['expected'],'launcherSha256':lease['launcher'],
  'leaseSeconds':lease['elapsedS'],'exit':lease['code'],'driverComplete':review['complete'],'sessions':1,'records':[]}
 for c in review['captures']:
  k=c['reason'];assert k in ('manual','travel')
  path=here/(k+'.json')
  raw=path.read_bytes().rstrip(b'\n')
  assert sha(raw)==c['sha256'] and len(raw)==c['bytes']
  sample=json.loads(raw)
  checked=subprocess.run(['node',previous/'check-report.mjs',path],capture_output=True)
  detail=json.loads(checked.stdout)if checked.stdout else {}
  assert sample['source']==pins['pins']['source']and sample['status']=='complete'
  assert c['reason']==sample['reason']and c['stats']==sample['stats'] and c['support']==sample['support']
  f=sample['frames'];g=[x for x in f if x['phase']=='game'];assert g
  aligned=c['aligned'];assert len(aligned)==len(g)
  exported=bool(c['rawShown']and c['untrustedBlocked']and c['downloadMatched']and c['received'] and c['postRunByteReadback'])
  nativeOk=all(aligned)and len(set(aligned))==len(aligned)
  valid=all(x['quality']==2 and not x['adaptive']and x['resolutionScale']==1 and x['draws']>0 and x['triangles']>0
    and x['buffersOk']and not x['guardFallback']and x['meterComplete'] for x in g)
  visible=all(x['width']>0 and x['height']>0 for x in g)
  sim=sum(x['fixed']*x['fixedDtMs']/1000 for x in f)
  assert abs(sim-c['stats']['simulatedSeconds'])<=.001
  start,end=g[0],g[-1]
  assert all(x['steps']==x['solverCalls']==x['railCalls']==x['fixed'] and x['meterComplete']for x in g)
  assert all(x['gpuMs']is None and x['gcOverlapMs']is None and x['gcBeforeMs']is None for x in g)
  assert sample['support']['gc']=='unsupported'
  if k=='manual':
   assert any('keyboard'in x['input']for x in g)and start['layer']==end['layer']=='L0'
   assert not sample['support']['gpuRequested']
  else:
   assert start['afterTravel']==0 and start['layer']=='L-1'and len(sample['jumps'])==1
   assert sample['jumps'][0]['ownerSteps']+start['steps']==start['ownerSteps']
   assert sample['support']['gpuRequested']and start['gpuStatus']=='pending-at-stop'
  assert exported and nativeOk and valid and visible and checked.returncode==0
  metrics={k:stats([x[k]for x in g])for k in ('callbackMs','simMs','railMs','solverMs','planMs','sweepMs','queryMs','renderMs',
    'active','colliders','draws','triangles')}
  sums={k:sum(x[k]for x in g)for k in ('steps','solverCalls','railCalls','planCalls','sweepCalls','queryCount','stepRefreshes','otherRefreshes')}
  out['records'].append(dict(reason=k,verified=exported and nativeOk and valid and visible and checked.returncode==0,
   hashAlgorithm='SHA-256',sha256=c['sha256'],rawBytes=c['bytes'],elapsedMs=sample['elapsedMs'],stats=c['stats'],actualSimPerWall=round(sim*1000/sample['elapsedMs'],5),
   input=sorted(set(i for x in g for i in x['input'])),layers=sorted(set(x['layer']for x in g)),xyz=[start['xyz'],end['xyz']],
   buffers=[start['width'],start['height']],firstSerial=aligned[0],lastSerial=aligned[-1],matchedGameFrames=sum(bool(i)for i in aligned),allAligned=nativeOk,
   visibleAndExported=exported,highAndProtected=valid and visible,
   checkReportExit=checked.returncode,events=sorted(set(t['type']for t in sample['events'])),support=c['support'],counts=sums,perCallback=metrics))
 return out
print(json.dumps(dict(desktop=decision(),cloud=cloud()),indent=1,ensure_ascii=False))
