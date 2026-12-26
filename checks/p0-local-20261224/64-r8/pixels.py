"""Summarize the offline, fixed-camera tests. Output counts and hashes only."""
import json,sys
from pathlib import Path
assert __debug__ and len(sys.argv)==4,'python3 pixels.py Q1.json Q2.json NEW_REPORT'
report=dict(resolution=[1280,720],backend='SwiftShader',web='21ca3067338376477ff5ee986e548487e6e620011e3cdf1595ff860c894b91a2',modes={})
for q,path in enumerate(sys.argv[1:3],1):
 d=json.loads(Path(path).read_bytes())
 assert d['source']=='5f616e9d12c6d5a2fe46bd106fe94762756bbed652a7f3cde575927d0a381ad8' and d['web']==report['web'] and not d['errors']
 state=d['state']
 assert state['q']==q and state['hour']=='10:21' and state['view']==report['resolution']
 assert not state['adaptive'] and not state['original'] and state['guards']==[True,True] and state['active']==106
 assert 'SwiftShader' in state['webgl'] and d['resource']['samples']==4
 assert d['resource']['materials']==9 and d['resource']['boxes']==520
 mode=report['modes']['Q'+str(q)]={k:d[k] for k in ['resource','browser','assets']}
 mode.update(hour=state['hour'],programs=state['programs'],cases=[],shadowAndFinalRGBA=True,boxViews=0,changedBytesMax=0,reflect=dict(count=0,pixels=0,ab=0,aa=0,bb=0,maxAB=0,maxSelf=0,inside=0))
 expected=[['meadow','right','turn-back','left','tower-mirror','tower-top','shaft-low','yard','yard-edge','below','meadow-end'],
           ['meadow','tower-mirror','shaft-low','yard','right','turn-back']][q-1]
 assert [r['name'] for r in d['rows']]==expected
 for i,r in enumerate(d['rows']):
  a,b=r['before'],r['after']
  assert r['orderSame'] and r['floats']==r['matrices']*41 and r['repeatBytes']==0 and a['tri']==b['tri']
  assert a['passes']['shadow']==b['passes']['shadow'] and a['passes']['shadow']['supportCalls']==0
  assert r['matrices']==sum(p['boxes'] for p in a['passes'].values())
  assert set(a['passes'])==set(b['passes']) and ('post' in a['passes'])==(q==2)
  if i==0:assert r['matrices']==1040 and a['calls']-b['calls']==1022
  mode['boxViews']+=r['matrices'];mode['changedBytesMax']=max(mode['changedBytesMax'],b['changedBytes'])
  case=dict(pose=r['name'],calls=[a['calls'],b['calls']],triangles=b['tri'],passData={},arraysChanged=b['changedBytes'])
  for name,p in a['passes'].items():
   v=b['passes'][name]
   assert p['boxes']==v['boxes'] and p['tri']==v['tri']
   assert p['calls']-v['calls']==p['supportCalls']-v['supportCalls']>=0
   case['passData'][name]=[p['calls'],v['calls'],v['tri'],v['boxes'],v['supportCalls']]
  px=r['px']
  for name in ['main','shadow']:
   v=px[name]
   assert v['size']==(1280*720 if name=='main' else [1024,1536][q-1]**2)
   assert v['colors']>100 and v['base']==v['candidate'] and v['ab']['pixels']==0
   case[name+'Hash']=v['base']
   assert v['aa']['pixels']==v['bb']['pixels']==0
  if 'mirror' in px:
   v=px['mirror'];f=mode['reflect'];f['count']+=1;f['pixels']+=v['size']
   assert v['size']==[512*320,768*480][q-1] and v['colors']>100
   for k in ('aa','ab','bb'):f[k]+=v[k]['pixels']
   f['maxAB']=max(f['maxAB'],v['ab']['max']);f['maxSelf']=max(f['maxSelf'],v['aa']['max'],v['bb']['max'])
   f['inside']+=v['inside']
   case['mirror']={k:v[k] for k in ('aa','ab','bb','stable','footprint','inside','base','candidate')}
  mode['cases'].append(case)
 f=mode['reflect']
 assert f['count']==[6,4][q-1] and f['inside']==0
 assert max(f['maxSelf'],f['maxAB'])<=1 and f['ab']<=max(f['aa'],f['bb'])
 print('Q',q,'n',len(d['rows']),'boxes',mode['boxViews'],'max',mode['changedBytesMax'],'mirror',mode['reflect'])
report['passData']=['A calls','B calls','triangles each','box views each','B support calls']
with Path(sys.argv[3]).open('x') as f:json.dump(report,f,indent=1);f.write('\n')
