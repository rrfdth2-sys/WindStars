"""Verify first-eligible and same-tick UI commands against the three short signal runs."""
from pathlib import Path
import sys,json
from audit import j,sha,digest,lock,A,K,UI,TOAST,OFFERED,here,entry
assert __debug__
def check(d,label):
 data=(d/'ticks.local.jsonl').read_bytes()
 rows=list(map(json.loads,data.splitlines()))
 report=j(d/'complete.local.json')
 w=report['west'];meta=j(d/'meta.json')
 entry(d,meta,report)
 assert meta['source']==report['source']==(A if label=='A'else K)
 assert meta['label']==label and meta['code']==0 and meta['pairs']==sha((here/'pairs.mjs').read_bytes())
 assert meta['test']==sha((here/'west.mjs').read_bytes()) and meta['native']==sha((d/'yard.mjs').read_bytes())
 assert report['test']==sha((d/'yard.mjs').read_bytes()+(d/'host.ts').read_bytes())
 assert report['state']=='WEST_UI_RECORDED' and len(rows)==report['ticks']==316
 assert w['vehicle']=='m02.ridge-tide.loaded'
 if label=='UI':
  assert report['overlay']['virtualSource']==UI and report['overlay']['patch']==sha((here/'feedback.patch').read_bytes())
  assert report['overlay']==meta['ui']==j(d/'overlay.json')and report['overlay']['reversed']==K
 raw=[[p['after'],['rail',p['click']]if 'click'in p else ['keyboard',p['code'],p['down']]]for p in w['inputs']]
 assert raw==[[r['n']-1,q]for r in rows for q in r['input']]
 clicks=[(q['after'],q['click'])for q in w['inputs']if 'click'in q]
 assert clicks==[(24,'board'),(207,'west'),(208,'west'),(209,'west'),(209,'main'),(260,'main'),(260,'west')]
 assert all(q['flags']==OFFERED for q in w['inputs']if 'click'in q)
 assert w['messages']==([[i,TOAST] for i in [207,208,209,260]] if label=='UI' else [])
 taps=[i for i in w['inputs']if 'click'in i]
 for ix,t in enumerate(taps):
  expected=label=='UI'and ix in (1,2,4,6)
  assert t['newToast']==([[t['after'],TOAST]]if expected else [])
  assert t['before']==rows[t['after']-1]['label']
 assert rows[205]['v']>0 and rows[205]['arm']=='power'
 assert rows[207]['input']==[['keyboard','KeyW',False],['rail','west']]
 assert rows[259]['input']==[['keyboard','KeyW',True]]
 assert rows[310]['input']==[['keyboard','KeyW',False]]
 assert rows[209]['input']==[['rail','west'],['rail','main']]
 assert rows[260]['input']==[['rail','main'],['rail','west']]
 assert rows[209]['points']['stage']==rows[260]['points']['stage']=='unlock'
 assert all(rows[i]['points']['real']['locked']is None for i in (209,260))
 for n,r in enumerate(rows,1):
  assert r['n']==r['solves']==n and r['active']==106 and r['keys']==8 and r['health']==100
  assert r['fleet']==[5,2] and r['buffers']==[True,True]
  if n>=56:assert r['mounted']and not r['capsule']and r['seat']<.0001 and not r['blocked']
  if n<207:continue
  p=r['points']
  assert r['s']==2.55 and r['v']==0 and r['post']==rows[206]['post']
  assert r['buttons']==[OFFERED,OFFERED]and not p['real']['occupied']
  assert p['denied']==sum(t<n for t in (207,208,209,260))
  assert r['arm']==('power' if n in [207,260]else 'brake')
  if 210<=n<259 or 261<=n<310:
   assert p['pending']==('west'if n<259 else 'main') and p['real']['moving'] and not p['authorized']
  else:assert lock(p,'west'if 259<=n<=260 else 'main')
 return rows,dict(label=label,source=UI if label=='UI'else report['source'],trace=sha(data),
      driver=meta['native'],solves=len(rows),messages=w['messages'],clicks=clicks)
def compare(a,k,u):
 (aa,ar),(kk,kr),(uu,ur)=[check(d,l)for d,l in zip([a,k,u],['A','K','UI'])]
 reports=[j(path/'complete.local.json') for path in (a,k,u)]
 assert len({r['legacyInput']for r in reports})==len({digest(r['inputs'])for r in reports})==1
 assert reports[0]['flags']|{'VITE_WS_PRIVATE_P0_RAIL_127':'1','VITE_WS_PRIVATE_P0_TIDE_127K':'1'}==reports[1]['flags']==reports[2]['flags']
 for n,(x,y,z)in enumerate(zip(aa,kk,uu,strict=True),1):
  assert x.keys()==y.keys()==z.keys()
  assert all(x[h]==y[h]for h in x if h!='pre')
  if y['ui']:
   assert y['pre']==y['post']
   if n>4:assert x['pre']==aa[n-2]['post']
  assert all(y[h]==z[h] for h in y if h not in ['label','toasts'])
  if y['ui']:
   suffix=' · 西岔转辙中，请等待'if y['points']['real']['moving'] else ''
   assert z['label']==y['label']+suffix
 flags=[]
 for n in [206,207,208,209,210,258,259,260,261,309,310,316]:
  r=kk[n-1]
  flags.append(dict(n=n,xyz=r['post'],priorArm=kk[n-2]['arm'],priorMps=kk[n-2]['v'],sM=r['s'],mps=r['v'],arm=r['arm'],buttons=r['buttons'][0],
     afterPriorTick=r['input'],lockStatus=r['points'],labelK=r['label'],labelUI=uu[n-1]['label']))
 return dict(status='NATIVE_PANEL_ONLY',vehicle='m02.ridge-tide.loaded',runs=[ar,kr,ur],commonInputs=digest([q['input']for q in kk]),
     case=sha((here/'pairs.mjs').read_bytes()),sharedInputsAfterTick=[[r['n']-1,r['input']]for r in kk if r['input']],snapshots=flags)
if __name__=='__main__':print(json.dumps(compare(*map(Path,sys.argv[1:])),ensure_ascii=False,indent=1))
