"""Verify only the small public record. No private imports, input replay or renderer."""
from pathlib import Path
import hashlib,json,math,re
if not __debug__:raise SystemExit("Assertions required")
base=Path(__file__).resolve().parent
def raw(name):return (base/name).read_bytes()
def obj(name):return json.loads(raw(name))
def digest(name):return hashlib.sha256(raw(name)).hexdigest()
listed=set()
for row in raw('SHA256SUMS').decode().splitlines():
 h,n=row.split('  ')
 assert re.fullmatch('[a-zA-Z0-9._-]+',n) and n not in listed
 assert not (base/n).is_symlink() and digest(n)==h,n
 listed.add(n)
assert listed|{'SHA256SUMS'}=={p.name for p in base.iterdir() if p.is_file()}
a=obj('audit.json');s=obj('status.json');w=obj('run.json')
assert a['report']=='b1a71eb3829d8d108a887ed167ce4623c5388de8' and a['build']=='437291b92faa19561ae6b32c5e95fe442f11acd1'
assert a['roost']=='36b3435c700ca5bfb7595806be9aba0161608f9f'
assert a['patch']=='8285cc4126e53eca02c0a0766a174d4a2ed5f48011e55c54a666a45b3f64f425'
assert a['apkSHA256']=='6a990be8405edff03d64217997953863407b9178d3220b8c54fb6941e0e1f723'
assert a['source']=='5e555ce4340155d08b940ce6112091f95efc8b890721011e19605da052fc4d49'
assert a['sourceCounts']==[861,864] and a['sourceChecks']==[87,90]
assert a['assetChecks']==101 and a['unchangedWeb']==100 and a['linked']['addedBytes']==10292
assert all(a[k] for k in ('reverseExact','reapplyExact','duplicateRejected','originalReadback'))
assert a['linked']['reverseSame'] and a['linked']['factoryCallsReplaced']==1
assert a['verified']==['OK 101 '+a[k] for k in ('compiledWeb','manifest')]
assert a['manifest']==w['manifest']=='c90398396cc702ec975c0527931674b28113baca15b254b4bf2b4b9f980cdd55'
assert w['driver']==digest('visit.mjs') and s['rawSHA256']==digest('run.json')
assert s['attempts']==1 and s['hardware']=='NOT RUN' and s['naturalLongWalk']=='NOT RUN'
assert w['entry']=='https://appassets.androidplatform.net/index.html' and w['viewport']=={'width':800,'height':450}
assert w['stages'][0]['name']=='open' and [i['name'] for i in w['stages']].count('open')==1
assert [i['label'] for i in w['states']]==s['observed']
assert all(len(row)==7 and all(math.isfinite(x) for x in row[1:4]) for row in w['path'])
for name,img in w['images'].items():
 fn=name+'.jpg'
 assert fn in listed and digest(fn)==img['sha256'] and raw(fn)[:2]==b'\xff\xd8' and len(raw(fn))==img['bytes']
assert s['verdict']=='HOLD' and s['exit']==1 and w['closed'] and not w['errors']
assert digest('console.txt')==s['consoleSHA256']
assert s['failure']==w['failure']=={'phase':'click #ws-land','name':'TimeoutError','reason':'page.waitForFunction: Timeout 55000ms exceeded.'}
assert w['mapFrameIssue']=='TimeoutError' and not w['images']
assert s['trustedKeys']==['KeyM'] and s['trustClicks']==['atlas','ws-land']
assert [e['type'] for e in w['events']]==['keydown','keyup','wheel','wheel','wheel','click','click']
assert all(e['trusted'] for e in w['events']) and w['events'][-1]['id']=='ws-land' and w['events'][-2]['id']=='atlas'
assert [t['id'] for t in w['events'] if t['type']=='click']==s['trustClicks']
assert [t['key'] for t in w['events'] if t['type']=='keydown']==s['trustedKeys']
assert w['preview']=='传送至 L0 · X -112.5 / Z -15.9' and s['observed']==['spawn']
assert w['fresh'] and s['stageSamples']==0 and s['forestRoundTrip']=='NOT RUN'
a=w['states'][0]
assert a['steps']==a['restored']==48 and a['quality']==2 and not a['auto'] and not a['bypass'] and not a['fallback']
assert a['locked'] and a['buffers']==[1,1] and a['title']=='风语草原' and a['offline']
r=w['path']
assert [q[0] for q in r]==[36,42,48,54,56,62]
assert math.hypot(r[-3][1],r[-3][3]-115)<.05 and r[-3][0]==w['events'][-1]['steps']
assert not r[-2][4] and r[-1][4] and not r[-1][5] and abs(r[-1][2]-6.17)<.05
# The base map is 510 logical units wide. Wheel anchor remains fixed at max zoom 6.
b=w['stages'][3]['rect'];anchor=w['events'][2];tap=w['events'][-2]
def f(k,key):
 return 510*((anchor[k]-b[k])/b[key]-.5)+(tap[k]-anchor[k])*510/(6*b[key])
assert math.hypot(f('x','width')-r[-1][1],f('y','height')-r[-1][3])<.001
assert s['groundedAtStart']['xyz']==r[-1][1:4]
d=math.hypot(r[-1][1]+112.5,r[-1][3]+16)
assert d<.11 and abs(d-s['groundedAtStart']['horizontalOffsetM'])<1e-7
print('HOLD | 1 Web attempt | original map via trusted click | grounded at step 62 | offset %.6f m | no W/S | %d files'%(d,len(listed)))
