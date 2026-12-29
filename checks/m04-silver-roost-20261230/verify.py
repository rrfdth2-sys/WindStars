"""Local record consistency only. Does not simulate Web input or execute private files."""
from pathlib import Path
import json, hashlib, math, re
if not __debug__:
    raise SystemExit('Assertions required')
root=Path(__file__).resolve().parent
def raw(name):return (root/name).read_bytes()
def read(name):return json.loads(raw(name))
def digest(data):return hashlib.sha256(data).hexdigest()
def sha(name):return digest(raw(name))
checksums={}
for line in raw('SHA256SUMS').decode().splitlines():
    v,n=line.split('  ')
    assert re.fullmatch('[A-Za-z0-9._-]+',n) and n not in checksums
    assert not (root/n).is_symlink() and sha(n)==v,n
    checksums[n]=v
assert {f.name for f in root.iterdir() if f.is_file()}==set(checksums)|{'SHA256SUMS'}
a=read('audit.json')
assert a['base']=='bcba724f03f2086ca8ba4e57c21dbc6bdd364c98'
assert a['patchSHA256']==sha('roost.patch')=='8285cc4126e53eca02c0a0766a174d4a2ed5f48011e55c54a666a45b3f64f425'
assert a['files']==[860,863] and a['guards']==[87,90] and a['tsc']==0
assert all(a[k] for k in ('reverseExact','reapplyExact','duplicateRejected','isolatedProfile'))
assert [a[k] for k in ('effective','fixedAssets','storageTests','rejectedBeforeRead','reachable','deltaWebBytes')]==[57,70,30,6,29,9153]
assert a['verify']==['OK 101 '+a[k] for k in ('baseWeb','manifest')]
assert a['manifest']=='fefa51dd6a81babe789e78a84a99e02a517bec64146afb8c94962f3a345b1b81'
patch=raw('roost.patch').decode()
edits=re.findall(r'^diff --git a/(\S+) b/\1$',patch,re.M)
assert sorted(edits)==sorted(a['added']+a['changed'])
assert len(edits)==5
for k in a['added']:
    part=patch.split('+++ b/'+k+'\n',1)[1].split('diff --git ',1)[0]
    data=''.join(l[1:] for l in part.splitlines(keepends=True) if l.startswith('+'))
    assert '"'+k+'": "'+digest(data.encode())+'"' in patch
    if k.endswith('.json'):plan=json.loads(data)
p=read('native-walk.json')
assert p['origin']==plan['start']==[-112.5,6.17,-16] and plan['watch']==[-112.5,6.44,-20.5]
assert p['segment']==[[-111,-1],[-113,-27]]
s=p['samples']
assert len(s)==219 and not p['wall'] and all(not r[6] for r in s)
assert [r[0] for r in s]==list(range(1,220))
assert [r[1] for r in s]==['']*28+['W']*62+['']*62+['S']*62+['']*5
for k,step,stage in [('legStart',28,0),('watch',152,2),('finish',219,3)]:
    r=s[step-1]
    assert r[2:5]==p[k]['xyz'] and r[5] and r[8]==stage and r[9]==p[k]['hint']
    assert math.dist(r[2:5],plan['watch' if k=='watch' else 'start'])<.08
assert p['menuAfterReturn']==p['finish']['hint']=='已收录 · 月耳菌上的夜哨'
dist=[math.dist(l[2:5],r[2:5]) for l,r in zip(s,s[1:])]
assert max(dist)<.12
assert abs(sum(dist[27:151])-p['outbound'])<.0001 and abs(sum(dist[151:])-p['inbound'])<.0001
lateral=max(abs(26*(r[2]+111)-2*(r[4]+1))/math.hypot(26,2) for r in s)
assert abs(lateral-p['maxLateralM'])<1e-6 and lateral<.35
c=read('checks.json')
assert len(set(c['passed']))==29 and set(c['menus'])=={'tea','lake','mine'}
r=read('roost.json')
assert r['scenePhysics']==r['after']==p['physicsBefore']==p['physicsAfter']==[1,202,1015]
assert r['headStableDraws']==200 and r['instancesReferToOriginal'] and r['ownPointLights']==0
assert len(r['objects'])==5 and not any(obj['casts'] for obj in r['objects'])
assert sum(obj['newBytes'] for obj in r['objects'])==r['newBytes']==991480
for v in r['views']+r['handoffs']:
    subset=[i for i in r['objects'] if i['mesh'] in v['meshes']]
    assert len(subset)==v['draws'] and sum(i['triangles'] for i in subset)==v['triangles']
    assert sum(1 for i in subset if '/wings/' in i['mesh'])<=1
assert [(v['draws'],v['triangles']) for v in r['views']]==[(4,10720),(1,632),(0,0),(0,0),(1,632),(4,10720)]
assert all(t['ray']>=t['distance']-.01 for t in r['targets'])
m=read('mesh.json')
assert m['eye']==r['watchEye'] and m['counts']['owl']['triangles']==10720
assert math.dist(m['target'],[p['watch']['xyz'][0],p['watch']['xyz'][1]+1.46,p['watch']['xyz'][2]])<1e-5
rays=read('rays.json')
assert rays['meshSHA256']==sha('mesh.json') and rays['sampleSpacingPx']==2
for name,hits,first in [('adult',650,607),('chick',363,332)]:
    item=rays['results'][name]
    assert sum(item['firstHit'].values())==item['silhouetteHits']==hits
    assert item['firstHit'][name]==first and item['nearFraction']==round(first/hits,5)
    assert all(item['firstHit'][k]==0 for k in ('soil','floor','treeline'))
if 'renders.json' in checksums:
    b=read('renders.json')
    assert b['resolution']==[992,600] and b['camera']==m['eye'] and b['target']==m['target']
    assert all(b[k]==m[k] for k in ('FOV','hour','wind'))
    expected=sum(v['triangles'] for v in m['counts'].values())
    for n,tri in [('before.jpg',expected-10720),('after.jpg',expected)]:
        assert b['images'][n]==dict(sha256=sha(n),triangles=tri) and raw(n)[:2]==b'\xff\xd8'
web=read('web.json')
status=read('status.json')
assert web['driver']==sha('walk.mjs') and web['fixtureSHA256']==p['fixtureSHA256']
assert web['manifest']==a['manifest'] and web['launcher']==a['launcher'] and web['fresh']
assert web['plateFailure']=='TimeoutError' and web['plateErrors'] and not web.get('plate')
assert status['baseline']==a['base'] and status['exit']==124 and status['totalLimitSeconds']==780
assert web['failure']=={'phase':'confirmed-synthetic-start','name':'TimeoutError'}
assert web['status']=='HOLD' and web['closed'] and not web['images']
assert all(row[-1]==1 for row in web['path']) and web['path'][-1][0]==48
assert b'Timeout 180000ms' in raw('web-excerpt.txt') and b'framenavigated' in raw('web-excerpt.txt')
assert b'Timeout 150000ms' in raw('web-excerpt.txt')
assert status['attempts']==1 and status['fromNaturalSpawn']=='NOT RUN' and status['hardware']=='NOT RUN'
assert status['rawSHA256']==sha('web.json') and status['productionPair']=='NOT RUN'
assert web['states'][0]['title']=='风语草原' and any(e['type']=='change' and e.get('id')=='saveFile' and e['trusted'] for e in web['events'])
for t in web['states']:
    assert t['quality']==2 and t['frame']==t['restored'] and not t['fallback'] and not t['bypass']
    assert t['buffers']==[1,1] and t['locked'] and not t['busy'] and not t['lost']
for n,i in web['images'].items():
    assert i['sha256']==sha(n+'.jpg') and i['bytes']==len(raw(n+'.jpg'))
assert [t['label'] for t in web['states']]==status['observed']
if status['productionLoop']=='PASS':
    assert web['status']=='CLOSED' and status['exit']==0 and not web['errors']
    assert '已收录' in web['states'][-1]['route']
    assert status['observed']==['spawn','forest','watch','turned','returned']
    assert [e['key'] for e in web['events'] if e['doc']==2 and e['type']=='keydown' and e['trusted']]==['KeyM','KeyW','KeyS']
else:
    assert status['productionLoop']=='HOLD' and 'returned' not in status['observed']
print('verified',len(checksums),'files | native 219 / 9.131 m | production',status['productionLoop'],'| stages',status['observed'])
