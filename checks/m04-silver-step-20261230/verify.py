"""Check the single Web HOLD and two isolated native runs without the private package."""
from pathlib import Path
import json,hashlib,math
if not __debug__:raise RuntimeError('assertions required')
root=Path(__file__).resolve().parent
load=lambda n:json.loads((root/n).read_bytes())
sha=lambda n:hashlib.sha256((root/n).read_bytes()).hexdigest()
c,w=load('compat.json'),load('web.json')
assert c['sourcePins']==87 and c['noMixedBuild'] and c['perchRequiresBower']
for node in c['separate'].values():
 assert node['pins']==90 and node['files']==864 and not node['otherDirectApply'] and node['reverseExact']
 assert set(node['conflicts'])=={'src/preview/m04-tour/tea.ts','tools/m04-69.mjs'}
assert w['status']=='HOLD' and w['fresh'] and w['closed'] and w['errors']==[] and w['loaded']==89
assert w['manifest']==c['web'][1] and w['driver']==sha('visit.mjs')
assert w['failure']=={'phase':'inbound','name':'Error','reason':'No qualifying telemetry: s'}
assert w['entry']=='https://appassets.androidplatform.net/index.html'
assert all(e['trusted'] for e in w['events'])
assert [e.get('id') or e['owl'] for e in w['events'] if e['type']=='click']==['atlas','ws-land','wayNavigate','silver']
assert [e['delta'] for e in w['events'] if e['type']=='wheel']==[-250]*3
for k,steps in [('keydown',[42,43,50,194]),('keyup',[42,43,110,194])]:
 assert [(e['key'],e['steps']) for e in w['events'] if e['type']==k]==list(zip(['KeyM','KeyM','KeyW','KeyS'],steps))
assert len(w['path'])==31 and all(
 s['quality']==2 and not s['auto'] and s['canvas']==[800,450] and
 s['locked'] and not any(s[k] for k in ['fallback','lost','busy','bypass']) and
 s['buffers']==[1,1] and s['restored']==s['steps'] for s in w['path'])
assert [(s['steps'],s['paper']) for s in w['path'][:6]]==[(36,False),(42,False),(42,True),(43,False),(43,True),(44,False)]
assert [s['steps'] for s in w['states']]==[36,43,44,110,194]
assert all(not s['paper'] for s in w['states'])
spawn,entrance,guide,watch,turn=w['states']
assert spawn['title']=='风语草原' and entrance['title']=='银月森林'
assert '金铃草' in guide['route'] and '站稳' in watch['route'] and '两只林鸮' in turn['route']
assert turn['ground'] and turn['steps']==w['path'][-1]['steps']
assert turn['renderer']==dict(calls=3265,triangles=5918749)
assert not any('已收录' in s['route'] for s in w['path'])
d=math.dist(entrance['p'][::2],turn['p'][::2])
assert 4.364<d<4.366
i=w['images']['turned']
assert i['pose']=={k:turn[k] for k in ('steps','p','route')}
assert sha('turned.jpg')==i['sha256'] and (root/'turned.jpg').stat().st_size==i['bytes']==195056
print('Web',w['failure'],round(d,4),'m')
def audit(k,stamp,near):
 n=load(k+'.json')
 assert n['treeDigest']==c['separate'][k]['digest'] and n['pins']==90 and n['phase']==k
 events={e['id']:e for e in n['events']}
 assert all(e['buffers']==[True,True] and not e['fallback'] and not e['block'] for e in n['events'])
 assert events['back']['ground'] and events['back']['route']==stamp and stamp in events['reopen']['menu']
 t=n['trace']
 assert [s[0] for s in t]==list(range(t[0][0],t[-1][0]+1))
 assert all(s[7:]==[1,1,''] for s in t)
 assert [s[5] for i,s in enumerate(t) if s[5] and s[5]!=t[i-1][5]]==['KeyW','KeyS']
 ds=[math.hypot(b[1]-a[1],b[3]-a[3]) for a,b in zip(t,t[1:])]
 assert max(ds)<.12 and abs(sum(ds)-n['moved'])<.00001
 assert math.dist(events['offer']['p'],events['back']['p'])<1.08
 assert (n['lod'][0]['batches'],n['lod'][0]['triangles'])==near
 assert all(not n['lod'][i]['triangles'] for i in [4,5,8])
 for p in n['coverage']['probes']:
  assert len(p['uncovered'])==48 and p['minFraction']==min(p['uncovered'])/p['silhouette']
 print(k,round(n['moved'],4),'m',events['back']['route'],[p['minFraction'] for p in n['coverage']['probes']])
 return n
a=audit('roost','已收录 · 月耳菌上的夜哨',(4,10720))
b=audit('perch','已收录 · 花粉渡风',(3,5564))
assert a['bodySha']==b['bodySha']
assert a['lod'][3]['triangles']==632 and b['lod'][3]['triangles']==0
for line in (root/'SHA256SUMS').read_text().splitlines():
 digest,name=line.split('  ')
 assert sha(name)==digest,name
