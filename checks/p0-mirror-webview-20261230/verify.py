"""Check the public records without requiring the app or the private fixture."""
from pathlib import Path
import json,hashlib
from pairs import pair
assert __debug__
d=Path(__file__).resolve().parent
def read(k):return json.loads((d/k).read_bytes())
files=(d/'SHA256SUMS').read_text().splitlines()
names=[]
for row in files:
 h,p=row.split('  ')
 assert Path(p).name==p and p not in names
 assert hashlib.sha256((d/p).read_bytes()).hexdigest()==h
 names.append(p)
assert set(names)=={p.name for p in d.iterdir()if p.is_file() and p.name!='SHA256SUMS'}
delivery,logic,fixture,types=(read(n+'.json')for n in ['delivery','logic','pair-check','types'])
assert delivery['v2']and delivery['v3']and delivery['crc']and delivery['zipalign4']
assert delivery['apkBytes']==16317323 and delivery['apkSHA256']==logic['apk']=='6a990be8405edff03d64217997953863407b9178d3220b8c54fb6941e0e1f723'
assert [delivery[k]for k in ('assetDigests','sourceFiles','pins','effectiveFlagCount')]==[101,861,87,57]
assert delivery['android']['hardwareAccelerated']and not delivery['android']['activityOverride']
assert delivery['mainRafSites']==3 and delivery['tokens']['__p0Frames55']==1
assert delivery['webgl2Request']and delivery['defaultPreference']and not delivery['deviceRun']
assert not logic['installed'] and logic['duplicateRejected'] and logic['reverseChecked']
assert logic['patch']==hashlib.sha256((d/'capture-only.patch').read_bytes()).hexdigest()
assert types['strict'] and types['noEmit'] and types['diagnostics']==0 and types['files']==363
assert types['source']==logic['sourceFile']==delivery['files']['src/cartography/m02-full-world-perf.local.ts']
assert types['candidate']==logic['candidate']
a,b,c=[logic['observed'][k] for k in ['apk','original','candidate']]
assert a==b
assert all(a[k]==c[k]for k in ('active','activeTraceRows','publicJSON','tests'))
assert a['activeTraceRows']==a['publicJSON']['rows']==150
assert a['publicJSON']['hash'].startswith('b0d439ddec87')
assert a['active']['sealed']==300 and a['active']['dock']==150
assert a['tests']['sequence']==[[8,0],[9,1],[33,2],[50,3],[100,6],[120,6],[250,6],[500,6],[16,0],[17,1]]
assert a['tests']['atlas']==a['tests']['background']=='interrupted'
assert a['tests']['oneCallbackRows']==0 and a['tests']['ceilingRows']==2400
assert a['tests']['pinch']and a['tests']['stickReset']and a['tests']['backgroundReset']
assert a['tests']['quality']==[[.86,725,335,False],[1.25,1055,487,True],[1.8,1519,702,True],[2,1688,780,True]]
before=a['idle'];after=c['idle']
for k in ('step','world','solver','rays','update','render','grade','reflect','post','raf','tail'):assert before[k]==after[k]
assert all(before[k]==520 for k in ('raf','render','post','grade','reflect'))
assert before['world']==before['solver']==before['step']==520*6
assert before['rays']==before['update']==520*7
assert before['clock']==519*(6+6*8+4)==30102
assert before['sealed']==before['dock']==519 and before['retained']==512
assert before['colliderRead']==571 and after['colliderRead']==52
assert after['clock']==after['sealed']==after['dock']==after['retained']==0
v=a['publicJSON']['initialThree']
assert pair(v,0)['preceding']is None and pair(v,1)==fixture['longestGap']
assert fixture['longestGap']['signedDifferenceMs']==57.75 and fixture['negativePreservedMs']==-129.25
assert fixture['cameraWithHold']==fixture['cameraReleasedBeforeNext']==1
assert not fixture['positionsExported'] and fixture['invalidRejected']==7
assert read('decision.json')['status']=='OFF_PENDING_DEVICE'
print('PASS',len(files),'hashes, APK/source agreement, 520 idle callbacks, 150 recorded rows, paired delay, release and quality controls. OFF_PENDING_DEVICE')
