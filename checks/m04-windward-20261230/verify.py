"""Without the private game, check archived assertions and original image digests."""
import hashlib,json,math,sys
from pathlib import Path
if not __debug__: raise RuntimeError("assertions required")
root=Path(__file__).resolve().parent
load=lambda name:json.loads((root/(name+'.json')).read_bytes())
sha=lambda k:hashlib.sha256((root/k).read_bytes()).hexdigest()
check=load("checked")
a,b=load('stock'),load('windward')
m,vis,pair=map(load,['mesh','visibility','renders'])
assert check['patch']==sha('windward.patch') and check['reverseExact']
clean,candidate=check['clean'],check['candidate']
assert [a['treeDigest'],b['treeDigest']]==[clean['tree'],candidate['tree']]
assert a['pins']==clean['pins']==87 and b['pins']==candidate['pins']==90
assert a['phase']=='survey' and b['phase']=='windward' and a['bodySha']==b['bodySha']
assert not clean['tsc'] and not candidate['tsc']
for k in ('main','transformed','compiled','hooks','land','flora','scenery','licence'):assert clean[k]==candidate[k]
patch=(root/'windward.patch').read_text()
allowed={row.split(' b/')[1] for row in patch.splitlines() if row.startswith('diff --git ')}
assert len(allowed)==5 and allowed==set(check['outputs'])
assert {k for k in allowed if 'windward' not in k}=={'src/preview/m04-tour/tea.ts','tools/m04-69.mjs'}
for k in allowed:
 if 'windward' in k:
  new=patch.split('diff --git a/'+k+' b/'+k+'\n')[1].split('diff --git ')[0]
  payload=''.join(row[1:]+'\n' for row in new.splitlines() if row.startswith('+') and not row.startswith('+++'))
  assert hashlib.sha256(payload.encode()).hexdigest()==check['outputs'][k]==candidate['watched'][k]
added='\n'.join(row[1:] for row in patch.splitlines() if row.startswith('+'))
for name in ('localStorage','sessionStorage','requestAnimationFrame','setInterval(','setTimeout(','PointLight','addCollider','C.ball(','game.warp(','Math.random(','new T.MeshStandardMaterial'):
 assert name not in added,name
for run in (a,b):
 t=run['trace']
 assert [q[0] for q in t]==list(range(12,t[-1][0]+1))
 assert all(q[7:]==[1,1,''] for q in t)
 assert all(s['buffers']==[True,True] and not s['fallback'] and s['railClear'] and s['ground'] and s['layer']=='L+1'
            and not s['swim'] and not s['rider'] and not s['carrier'] for s in run['events'])
 distances=[math.hypot(e[1]-q[1],e[3]-q[3]) for e,q in zip(t,t[1:])]
 assert max(distances)<.12 and abs(sum(distances)-run['moved'])<.00001
 assert 10.45<run['moved']<10.46
for key,n in (('KeyW',72),('KeyS',69)):
 frames=lambda r:[t[1:5] for t in r['trace'] if t[5]==key]
 assert len(frames(a))==n and frames(a)==frames(b) and all(q[3] for q in frames(a))
old,now=[{s['id']:s for s in r['events']} for r in [a,b]]
for tag in ('site-3','view','back'):
 assert old[tag]['colliders']==now[tag]['colliders']
 assert old[tag]['bodies']==now[tag]['bodies']==627
 assert math.dist(old[tag]['p'],now[tag]['p'])<.001
assert now['site-3']['toast'].startswith("星落山峰") and "沿金环看偃松" in now['offer']['menu']
assert '松梢向哪一簇花偏' in now['question']['menu'] and '再看看' in now['retry']['route']
assert '顺原路回圆心' in now['solve']['route'] and now['solve']['steps']==227
assert b['viewDrift']<.001 and now['solve']['eye']==old['view']['eye']==m['eye']==pair['camera']
assert old['view']['target']==m['target']==pair['target'] and pair['FOV']==m['FOV']==53
assert pair['resolution']==[800,450] and pair['wind']==m['wind'] and pair['hour']==m['hour']
assert '已收录 · 风写在松梢'==now['back']['route'] and now['back']['route'] in now['reopen']['menu']
assert [t['step'] for t in b['history'] if '已收录' in t['route']]==[301]
assert now['cancel']['route']=='' and '结束风栖坡指引' in now['cancel']['menu']
assert math.dist(now['back']['p'],now['site-3']['p'])<.24
assert b['sharedMaterial'] and not b['shadow'] and vis['minHorizontalRadius']>8.29
assert len(b['assets'])==2 and sum(t['vertexBytes'] for t in b['assets'])==447720
assert [n['triangles'] for n in b['lod']]==[3544,3544,187,187,0,0,3544,187,0]
assert max(n['batches'] for n in b['lod'])==1 and not b['lod'][5]['batches']
assert vis['step']==m['step']==227
assert vis['results']['ice']['outsideCentre']>3000 and vis['results']['gold']['outsideCentre']>1400
for k,v in pair['images'].items():assert sha(k)==v['sha256']
original=sum(v['triangles'] for k,v in m['counts'].items() if k!='windward')
assert original==pair['images']['before.jpg']['triangles']==183851
assert pair['images']['after.jpg']['triangles']==original+3544
for row in (root/'SHA256SUMS').read_text().splitlines():
 h,n=row.split('  ')
 assert h==sha(n),n
print('Verified route, 141 matching key-on samples, stamp, LOD and local offline geometry pair.')
print('In-browser and handset windward trial NOT RUN.')
