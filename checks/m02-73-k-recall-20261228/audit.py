"""Standalone receipt cross-check, including negative copies. No game files needed."""
import csv,json,hashlib,copy
from pathlib import Path
assert __debug__
d=Path(__file__).resolve().parent
sha=lambda name:hashlib.sha256((d/name).read_bytes()).hexdigest()
def read():
 data={k:json.loads((d/(k+'.json')).read_bytes()) for k in ['stage','build','native','logic','regression']}
 for k in ['low','high','entry']:
  assert sha(k+'.csv')==data['native'][k]
  table=list(csv.DictReader((d/(k+'.csv')).read_text().splitlines()))
  data[k]={int(t['n']):t for t in table}
  assert len(data[k])==len(table)
 return data
def check(data):
 s,b,n,l,r,low,high,entry=(data[k] for k in ['stage','build','native','logic','regression','low','high','entry'])
 assert s['parent']==s['rollback']=='3a8ccc194980a9706a8b7b443d3d3ccf09ccb30b82b38595d233e1b09fc1e7c9'
 assert s['source']==b['source']=='d928e3c7ab7f320a4376b0fabd5a0af739fa59a89026a059e4587c36f6ead333'
 assert s['patch']==sha('recall.patch')=='fb624e3c3414b4df9cb4b6298ad30508ddb3a79fb0c7b4997346ec844a45a07f'
 assert s['count']==b['sourceFiles']==854 and s['effective']==b['effective']==57 and len(s['changed'])==3
 assert s['reapplyIdentical'] and s['duplicateRejected'] and s['pins']==79
 assert b['entries']==101 and b['unchangedAssets']==70 and b['observed'] and b['chunks']==b['reachable']==29
 assert b['verified']==['OK 101 '+b[k] for k in ['baseManifest','manifest']] and b['callLabels']['原地换向']>=1
 runs=n['runs'];walk=runs[n['walkRun']];reach=runs[n['entryRun']]
 assert n['legacy']['secondHighCall']=='NOT RUN' and n['legacy']['range']==[27935,27983,49] and len(n['legacy']['shared'])==13
 assert len(runs)==6 and sorted(v['solves'] for v in runs.values())==[98,98,184,413,413,452]
 for k,v in runs.items():
  solver=v['solver']
  assert v['source']==s['parent' if k in ('low1','high1') else 'source']
  assert v['code']==0 and v['solves']==solver['steps']==solver['restored'] and solver['bypass']==0 and solver['masked']==solver['remaining']
  assert v['sealed']==dict(total=7784,active=106,buffers=[True,True],fallback='')
  assert v['fleet']==[5,2] and v['keys']==8 and v['receiver']==[True]*3 and not v['contacts'] and v['health']==100
  assert v['body']==803158892473 and v['parent']==337 and v['signal']==2.55
  assert v['scene']==sha(k[:-1]+'.mjs') and v['home']==1.8000000000000007
 for name in ['low','high']:
  for key in ['scene','inputs','marks','log','solves','saves','solver','inventory']:
   assert runs[name+'1'][key]==runs[name+'3'][key]
 assert list(low)==list(range(1,414)) and list(high)==list(range(5,99)) and list(entry)==list(range(24,185))
 home=runs['low1']['home']
 assert [i for i in runs['low1']['inputs'] if len(i)==2]==[[24,'board'],[250,'exit'],[294,'board'],[369,'exit']]
 for i,x in low.items():
  a=float(x['s']);v=float(x['v'])
  assert home<=a<2.55 and abs(v)<=1.15 and x['busy']!=x['cap']
  if i>1:assert abs(a-float(low[i-1]['s']))<=1.15/60+1e-7
  if i<4:continue
  assert x['visible']==x['callHidden']==x['callDisabled']=='1' and x['occupied']=='0'
  assert int(x['gear'])==(-1 if 137<=i<=356 else 1)
  if x['mounted']=='1':assert float(x['seat'])<.0001 and x['busy']=='1'
  if x['busy']=='0':assert float(x['seat'])>2 and x['ground']==x['board']=='1'
  if 238<=i:assert a==home and v==0 and x['authorized']=='1'
  if i in [250,282,294,342,348,356,369,401,413]:assert x['arm']=='brake'
 assert low[128]['v']=='0' and low[128]['arm']=='brake' and float(low[128]['s'])==2.117884642531901
 assert low[357]['arm']=='power' and low[358]['arm']=='brake' and low[294]['reason']=='BERTH'
 assert all(low[i]['exit']=='1' for i in (250,369))
 assert runs['high1']['inputs']==[[48,'call'],[80,'stop-tide']]
 for i,x in high.items():
  assert (x['call']=='1')==(i<=48) and (x['stop']=='1')==(49<=i<=80)
  assert (x['calling']=='1')==(49<=i<=85) and (x['grant']=='1')==(49<=i<=80)
  assert x['gear']=='1' and x['occupied']=='0' and (x['fault']=='user-stop')==(i>80)
  if i>=86:assert x['v']=='0' and x['s']==high[86]['s'] and x['arm']=='brake'
 assert [v for v in reach['inputs'] if len(v)==2]==[[104,'call']]
 assert reach['entry']['floor73']==n['highFoot']['support'][0]
 assert entry[47]['call']=='0' and float(entry[47]['dist'])>1.36 and entry[75]['call']==entry[104]['call']=='1'
 assert entry[128]['fault']=='platform' and entry[128]['grant']=='0' and float(entry[128]['v'])>0
 assert entry[184]['active']=='1' and entry[184]['fault']=='platform' and float(entry[184]['dist'])<.1
 assert all(entry[i]['call']==entry[i]['calling']==entry[i]['v']=='0' for i in range(130,185))
 pos=runs['low3']['readback']
 assert pos['writes']==0 and not pos['savedGear'] and pos['restoredLayer']=='L-2' and pos['gapM']<.013
 assert pos['vertical']['hit']==pos['direct']['hit']==292 and pos['direct']['distance']<pos['routeLength']
 assert walk['inputs'][:6]==runs['low1']['inputs'][:6] and walk['maxStep']<.09 and 10<walk['distance']<11
 foot=walk['walk'][-1]
 assert foot['layer']=='L-2' and foot['ground'] and foot['cap'] and foot['route'][-1][1:5]==['ore-upper','walk','tide-in',162]
 a=l['original'];q=l['candidate']
 for i,u in enumerate([a,q]):
  assert u['source']==s['changed']['src/cartography/m02-world-ride.ts'][i] and u['inspectEmpty']==a['inspectEmpty']
  assert u['matchedLow']==194 and u['manual']['matched']==237 and u['manual']['ready']['enabled']
  assert u['waiting'] and u['localStockReady'] and not u['parkedForCall'] and u['panel']['visible']
  assert u['returned']==[home,home,0,-1,'brake','BERTH',194]
 assert not a['panel']['enabled'] and not a['clicks'] and q['panel']['enabled']
 assert q['clicks']==['原地换向','召唤潮汐矿车','紧急停车']
 z=q['alignment']
 assert len(z['sequence'])==23 and z['orders'].count('reverse')==1 and set(z['orders'])=={'reverse','brake'}
 assert z['grants']==0 and z['hold']==12 and z['ready']['enabled']
 for i,row in enumerate(z['sequence'],1):
  assert row[:3]==[i,-1 if i<23 else 1,'brake'] and row[5:]==[i<23,3*(i+1)]
 assert q['dispatch']['matched']==50 and q['dispatch']['grants']==32 and q['dispatch']['revoked']==6
 for label in ['depart','stop','end']:
  i,p,v,arm,fault,active=q['dispatch'][label];x=high[i]
  assert [p,v,arm,fault,active]==[float(x['s']),float(x['v']),x['arm'],x['fault'],x['calling']=='1']
 failures=q['denials']
 assert failures['occupiedSeatBeforeClick'] and len(set(failures['beforeAndLastTickAndFreshRetry']))==60
 assert len(set(q['beforeDispatch']))==30 and set(q['beforeDispatch'])<=set(failures['beforeAndLastTickAndFreshRetry'])
 assert len(failures['disabled'])==len(failures['interrupt'])==6
 assert failures['interrupt'][0]==['user-stop','user-stop',False]
 assert len(r['cases'])==27
 for k in ['original','candidate']:
  u=r[k]
  assert u['source']==l[k]['source'] and u['revokeExact']==27 and u['controllerExact']
  assert u['tickTide']==r['original']['tickTide'] and u['counts']==dict(rejected=20,retained=5,arrest=13,braking=2)
if __name__=='__main__':
 src=read()
 check(src)
 tests=[(['low',294,'gear'],'1'),(['low',294,'callHidden'],'0'),(['low',250,'v'],'0.01'),
  (['high',81,'grant'],'1'),(['entry',184,'call'],'1'),(['logic','original','clicks'],['call']),
  (['logic','candidate','alignment','orders'],['power']),(['logic','candidate','alignment','sequence',21,1],1),
  (['logic','candidate','alignment','grants'],1),(['logic','candidate','dispatch','matched'],49),
  (['logic','candidate','beforeDispatch'],[]),(['regression','candidate','revokeExact'],26),
  (['native','runs','walk1','solver','bypass'],1),(['native','runs','low3','sealed','buffers',0],False),
  (['native','runs','low3','readback','writes'],1),(['stage','rollback'],'unknown'),(['build','entries'],100)]
 for path,value in tests:
  obj=copy.deepcopy(src);p=obj
  for k in path[:-1]:p=p[k]
  p[path[-1]]=value
  try:check(obj)
  except AssertionError:continue
  raise AssertionError(path)
 print('6 native short runs, 1658 solves. Original denial, isolated 23-step turn, 50 dispatch steps, 60/30 fault sets, 40+27 prior checks.')
 print(len(tests),'bad receipts rejected. Same-session high return and device/Web repeat call remain unverified.')
