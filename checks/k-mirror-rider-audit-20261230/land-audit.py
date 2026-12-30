"""Strict offline check of this capture. A renderer-busy exit is never a Web success."""
from pathlib import Path
import json,hashlib,math,sys
assert __debug__
here=Path(__file__).resolve().parent
def check(p,expected):
 b=p.read_bytes()
 assert hashlib.sha256(b).hexdigest()==expected,p.name
 return b
patch=check(here/'landing.patch','ade820f5846aa2daa62121760c80c5c52fd513972a3e10a6470bb82e2b127920')
assert sum(s.startswith(b'+') and not s.startswith(b'+++') for s in patch.splitlines())==5
for f,h in {
 'land-build.py':'218729a92cfe7b02e8548ff4c2b94c01a620ef0ac7e0244cc99ef84ccdca9a7f',
 'land-edges.py':'a650beaed770b76d30c8fbf7dcafeefe9235b413bb6bd71b7f94688503e09033',
 'land-edges.mjs':'09d7859de9cb338ae7f6985e11223cae7afff3714e9906d05d4363588eb46f56',
 'land-web.py':'41128363a25fc55c5258507b5809fbb8b428f1684ee6167c318b8600bb4116dc',
 'land-touch.mjs':'94999c2fc49d6b660ca9f44b65749f8f9bcbab3100b354ecb3b0ddce4049b8f5'
}.items():check(here/f,h)
def evidence(name,source,h):
 p=(Path(sys.argv[1]).resolve()/source if len(sys.argv)>1 else here/('land-'+name+'.json'))
 return json.loads(check(p,h))
build=evidence('build','summary.json','2e7b0fc9dfab0d8e594481f7a23ab07a5dfa11f571edb204332628d702ff0d40')
status=evidence('status','status.json','8b1eba59986119d49b11f43a059b47bf2626a1d4d95224e9efc8662b6a7984de')
base=evidence('baseline','edges/base/edges.json','44afb5c54755e9935cbede90751a20e7389a3b4cdbcc6605bd19c629a38d2453')
test=evidence('optional','edges/optional/edges.json','cb3d9397f2125ef8ae8c024854a56fa281014dc0586779d91a7a5654a985762d')
assert build['original']=='5e555ce4340155d08b940ce6112091f95efc8b890721011e19605da052fc4d49'
assert build['candidate']=='2922a1726a93b953ae36c0bb5405dcc22dc75a86f597f551da5016b95c39c4d2'
assert build['only']=='src/perf-travel.ts' and build['public']==70 and build['entries']==101
assert build['pins']==87 and build['effective']==57 and build['tsc'] and not build['signed']
assert build['storage']==30 and build['rejectedEarly']==6 and build['byteIdenticalByPath']==86
assert build['originalApkUnchanged']==json.loads((here/'sources.json').read_bytes())['archive']
assert status['manifest']==build['web']=='867970f517a49d5e4f1ed5514ffd1f33aea1cd527fc5aafe041f4c3e7507b120'
assert build['verify']=='OK 101 '+build['web']
assert status['singleAttempt'] and not status['started'] and status['exit']==73 and 'renderer in use' in status['result']
if len(sys.argv)>1:
 out=Path(sys.argv[1]).resolve()
 assert not (out/'touch').exists()
 check(out/'test.mjs',status['script'])
 check(out/'web1/manifest.json',build['manifestFile'])
 check(out/'web1/runner/web/index.html',build['index'])
assert base['start']==test['start'] and base['open']==test['open']==[0]
assert base['bodySha']==test['bodySha']==json.loads((here/'landing-station.json').read_bytes())['bodySha']
assert base['start']['steps']==24 and base['start']['buffers']==[True,True] and not base['start']['fallback']
same=[];fixed=[];declined=[]
assert len(base['rows'])==len(test['rows'])==13
for i,(a,b) in enumerate(zip(base['rows'],test['rows'])):
 assert all(a[k]==b[k] for k in ['name','layer','x','z','ok','before'])
 assert a['before']==24+i*49
 name=a['name']
 if not a['ok']:
  assert i==12 and a['note']==b['note'] and '干地' in a['note']
  for t,row in [(base,a),(test,b)]:
   assert row['solverOnTap']==0 and row['point']==t['rows'][i-1]['foot']
  declined.append(name);continue
 for r in (a,b):
  assert r['end']==r['before']+49==r['restored'] and r['solverOnTap']==1 and not r['bypass']
  assert r['capsule'] and r['stand'] and r['health']==100 and r['dry'] and r['layer']==r['actual']
 assert b['usable'] and b['grounded']==16 and b['drift']<.15
 if a['usable']:
  assert a['point']==b['point'] and a['foot']==b['foot'] and a['grounded']==16
  same.append(name)
 else:
  assert a['grounded']==0 and b['layer'] in ('L-1','L-2')
  assert a['foot'][1]-b['foot'][1]>3 and math.dist(a['foot'][::2],b['foot'][::2])<.05
  fixed.append(name)
assert same==['open-mouth','lift-apron','high-approach','high-platform']
assert declined==['wrong-deck'] and len(fixed)==8
rows={r['name']:r for r in test['rows']}
assert rows['low-pixel-near']['board'] and rows['low-pixel-near']['station']=='m02.tide-ledge.b'
assert rows['slope-upper']['actual']=='L-1' and rows['slope-lower']['actual']=='L-2'
assert rows['high-platform']['actual']=='L0' and rows['under-high']['actual']=='L-2'
print('CPU 612 + 612 • stable preserved',len(same),'• stable restored',len(fixed),'• rejected',len(declined))
print('Web NOT RUN, renderer busy (73). HOLD. No change to APK.')
