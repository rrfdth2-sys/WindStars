"""Offline recomputation, Python 3.12. P95 uses nearest rank. No private inputs needed."""
import csv,sys,math,json,hashlib,statistics
from pathlib import Path
assert __debug__
root=Path(__file__).resolve().parent
read=lambda f:json.loads((root/f).read_bytes())
sha=lambda f:hashlib.sha256((root/f).read_bytes()).hexdigest()
def q95(xs):return sorted(xs)[math.ceil(len(xs)*.95)-1]
def check_assets():
 a,b=read('off.json'),read('on.json')
 assert b['on78'] and not a['on78'] and a['sameWebBytesByName']==100 and a['completeRollback']
 assert a['baseCommit']==b['baseCommit']=='f9ce431b961a466cb44cfa655973a391966fcc55'
 assert a['patch']==b['patch']==sha('tie-on-69.patch') and b['sameFixed']==70
 i=read('inventory.json')
 assert i['platePairs']==i['visual']['plates']==214 and i['inserts']==i['visual']['inserts']==428
 assert min(i['minMarginMM'])>.5 and i['support']['count']==856 and i['support']['maxErrorM']<.00005
 assert sum(i['yard']['track'].values())+i['yard']['civil']+i['yard']['closedBuffer']==i['A']['yardStatic']==2549
 l=i['loaded']
 assert sum(l['civil'].values())+sum(l['jade'].values())+l['approachHeads']+l['jadeHeads']+l['stop']==1219
 for k in ['total','nonForge','yardStatic','indexed','shallow','staticBoxes']:assert i['A'][k]-i['B'][k]==428
 for k in ['forge','active','bodies','vehicles','lifts']:assert i['A'][k]==i['B'][k]
 assert i['identicalFixedAndCSS']==71 and i['matchingSource']==848
 return {'A':a,'B':b}
def web(builds):
 data=read('entry.json');out={};pairs=[]
 assert data['A']['finish']<data['B']['start']
 for arm,r in data.items():
  assert r['web']==builds[arm]['manifest']['sha256'] and r['quality']==2 and r['dpr']==1 and r['size']==[480,300]
  assert r['offline'] and r['legacyAbsent'] and r['closed'] and not r['errors'] and not r['fallback']
  assert r['bones']==65 and r['clips']==28 and r['pins']==2 and r['services']==3 and r['assets']==88
  rows=[dict(zip(r['columns'],v,strict=True)) for v in r['data']]
  assert len(rows)==20 and all(x['parts']==21798-428*(arm=='B') and x['steps']==x['solves']==6 and x['bodies']==1414 and x['draw']>0 and x['tri']>0 for x in rows)
  assert [x['active'] for x in rows[8:11]]==[106,1181,2119] and rows[8]['anim']=='lunge'
  pairs.append([[x[k] for k in 'label owner steps solves active full reads draw tri programs metres rise ground action anim'.split()] for x in rows])
  out[arm]=dict(world=rows[0]['parts'],solves=sum(x['solves'] for x in rows),reads=sum(x['reads'] for x in rows),
    firstFull=rows[0]['full'],lastFull=rows[-1]['full'],Qfirst=rows[8]['responseMs'],Wfirst=rows[14]['responseMs'],
    Qm=rows[13]['metres'],Wm=rows[18]['metres'],p95={k:[q95([x[col] for x in rows if x['label']==k]) for col in ('wall','cpu','sim')] for k in ('idle','first','walk')})
 assert pairs[0]==pairs[1]
 return out
def general(r,arm,builds):
 assert r['source']==builds[arm]['buildSource'] and r['ticks']==r['solve']==r['path']['worldSteps'] and r['path']['noRescueWarp']
 assert r['bootstrap']==106 and list(r['checks'].values())==[7784,1414,5,2,18,0]
 assert r['trees']==r['local']['stepBuilds']+r['local']['explicit']
def safety(builds):
 d=read('safety.json')
 for arm,r in d.items():
  general(r,arm,builds)
  e,o=r['emergency'],r['outcome']
  assert r['partSteps']==[[1,0]]
  assert e['occupied']==2 and e['throwRefused'] and e['before']>2 and e['tick']==303 and r['still']==30
  assert e['after']==e['advance']==e['grants']==0 and o['hold']=='user-stop' and not o['door']
  assert o['legacy']==8 and o['buffers']==[True,True] and o['closed'] and o['heads']>0
 for k in ('emergency','outcome','match','path'):assert d['A'][k]==d['B'][k]
def lane(name,builds):
 rec=read(name+'.json')
 station=name=='station'
 order=['A1','B1','B2','A2'];assert list(rec)==order
 records={};stats={};finger={}
 for key,r in rec.items():
  arm=key[0];general(r,arm,builds)
  assert r['initial']==21792+station-428*(arm=='B') and r['index']==9580+station-428*(arm=='B')
  assert r['ticks']==(1428 if station else 300) and r['trees']==(759 if station else 18)
  assert r['reads']==(560874+72*(arm=='B') if station else 108728) and r['maskFirst']==6193-16*(arm=='B')
  if station:
   assert r['partSteps']==[[1,0],[765,15],[907,24],[1079,15],[1121,24],[1128,15],[1129,24],[1233,15],[1426,0]]
   z=r['audit'];o=r['outcome']
   assert z['checks']==9696 and z['ungrounded']==z['penetrations']==0 and z['plate']==91 and z['floor']==323 and z['removed']==15
   assert o['heads']==148848 and o['shapes']==24808 and o['grounded'] and o['closed'] and o['legacy']==8 and o['buffers']==[True,True]
   assert o['deck'] and not o['lock'] and not o['door'] and o['velocity']==0 and o['legs']==1
   assert [q['refused'] for q in r['retract']]==[1,1,0] and [q['closed'] for q in r['retract']]==[False,False,True]
   assert [r['events'][k] for k in ['called','opened','aisle','seated','door-line','plate-clear','safe-exit']]==[716,840,964,1102,1214,1428,1428]
  else:assert r['motion']['walk']>2 and r['motion']['dash']>2.8 and r['motion']['flight']>4
  for k in ['path','match','outcome','events','audit','motion','retract']:
   assert finger.setdefault(k,r.get(k))==r.get(k)
  with (root/(name+'-'+key+'.csv')).open() as f:
   rows=list(csv.reader(f))
  assert rows[0]==['wall_us','cpu_us','solve_us','queries','full']
  values=records[key]=[tuple(map(int,v)) for v in rows[1:]]
  assert len(values)==r['ticks'] and all(len(v)==5 and v[0]>=v[2]>0 and v[1]>0 and v[3]>=0 and v[4]>=0 for v in values)
  assert sum(v[3] for v in values)==r['reads'] and sum(v[4] for v in values)==r['trees']
  assert [v[4] for v in values]==[v[4] for v in records['A1']]
  diff={i+1:v[3]-u[3] for i,(u,v) in enumerate(zip(records['A1'],values)) if u[3]!=v[3]}
  assert diff==({390:36,391:36} if station and arm=='B' else {})
 intervals=({'call':(25,716),'closed':(717,764),'open':(769,840),'board':(841,1041),'seat':(1042,1102),'exit':(1103,1428),'all':(25,1428)}
  if station else {'idle':(31,108),'Q':(109,156),'walk':(223,252),'flight':(271,300),'all':(31,300)})
 def row(blocks):
  x=[v for block in blocks for v in block]
  return [round(q95([v[k] for v in x])/1000,3) for k in range(3)]
 for key,(i,j) in intervals.items():
  x={id:records[id][i-1:j] for id in order}
  by={a:row([v for id,v in x.items() if id[0]==a]) for a in 'AB'}
  stats[key]=dict(span=[i,j],**by,ABBA=[row([x[id]])[:2] for id in order])
 return stats
def trace(builds):
 d=read('trace.json')
 for arm,r in d.items():
  assert r['source']==builds[arm]['buildSource'] and r['ticks']==r['matchingReferenceTicks']==395
  with (root/('station-'+arm+'1.csv')).open() as f:rows=list(csv.DictReader(f))
  assert set(r['counters'])=={'389','390','391','392'}
  for step,fields in r['counters'].items():
   assert sum(v for k,v in fields.items() if k!='secondPass')==int(rows[int(step)-1]['queries'])
   for name,value in fields.items():
    delta=36 if arm=='B' and name=='intersectionWithShape' and step in ['390','391'] else 0
    assert value==d['A']['counters'][step][name]+delta
def calc():
 builds=check_assets();safety(builds);trace(builds)
 return dict(units='ms',nativeP95=['wall','threadCPU','solver'],pairP95=['wall','threadCPU'],webFrameP95=['wall','JS callback','simulation'],
   entry=web(builds),**{k:lane(k,builds) for k in ['grass','station','repeat']})
if __name__=='__main__':
 r=calc()
 if sys.argv[1:]==['--compute']:print(json.dumps(r,indent=1))
 else:
  assert r==read('results.json')
  lines=(root/'SHA256SUMS').read_text().splitlines()
  assert all(sha(name)==h for h,name in (s.split('  ',1) for s in lines))
  print('Recalculated all measurements and checked',len(lines),'files. Release HOLD. Keep 69.')

