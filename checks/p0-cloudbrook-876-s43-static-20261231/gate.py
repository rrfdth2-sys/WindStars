"""Offline guard and recomputation. With an input directory create sanitized raw evidence, otherwise verify published evidence."""
from pathlib import Path
import sys,hashlib,json,math,statistics,csv
assert __debug__
root=Path(__file__).resolve().parent
read=lambda p:json.loads(p.read_bytes())
compact=lambda x:json.dumps(x,ensure_ascii=False,separators=(',',':'))
sha=lambda b:hashlib.sha256(b).hexdigest()
digest=lambda x:sha(compact(x).encode())
order=['A1','B','A2']
modes=['station','zones']
def put(k,v,pretty=False):
 text=(json.dumps(v,ensure_ascii=False,indent=1) if pretty else compact(v))+'\n'
 p=root/k
 if p.exists():assert p.read_text()==text,k
 else:
  assert len(sys.argv)>1
  with p.open('x')as h:h.write(text)
def export(h):
 for name in order:
  rec=read(h/(name+'.json'))
  # Hash synthetic pose traces, no captures from real profiles.
  rec['samples']=digest(rec['samples'])
  for event in rec['events']:event[2]=digest(event[2])
  put('station-'+name+'.json',rec)
  z=read(h/('zones-'+name+'.json'))
  z['jump']['xyz']=digest(z['jump']['xyz'])
  for row in z['rows']:row[10:13]=[digest(row[10:13])]
  put('zones-'+name+'.json',z)
 lab=h/'with-witness.json';extra=h/'with-witness.boundary.json'
 if (h/'mechanics.json').exists():assert lab.read_bytes()==(h/'mechanics.json').read_bytes()
 put('mechanics.json',read(lab),True)
 put('boundary.json',read(extra),True)
def parents(z):
 # Re-read measured catalog rows instead of deriving counts from names.
 roles=z/'roles.csv';catalog=z/'catalog.json'
 assert sha(roles.read_bytes())=='f08b5f2861c51c6835189f70217d77ca92cd2035096d80f334f4cbb386e8c659'
 assert sha(catalog.read_bytes())=='dd15da919fc03e89c54761c17d4eedabefd610bd9cedf346cbd3b781cd64178b'
 d=read(catalog)
 rows=[{k:v for k,v in r.items() if k in 'owner source use role motion shape grassReg grassSolve grassForge crystalReg crystalSolve cameraHit floor blockHit'.split()} for r in csv.DictReader(roles.open()) if r['owner']in ['s43-origin','three-turnouts','exchange']]
 put('scope.json',dict(previous='45d96e413d49473a2c33235021f74b13ef398bb9',roles=sha(roles.read_bytes()),catalog=sha(catalog.read_bytes()),state=d['state'],counts=rows,previousIndex=d['index'],previousCalls=d['indexCalls']),True)
if len(sys.argv)>1:
 export(Path(sys.argv[1]));parents(Path(sys.argv[2]))
p=read(root/'scope.json')
assert len(p['previousIndex'])==15 and p['previousCalls']==21
assert all(j['registered']-j['enabled']==5 and j['forgeEnabled']==7784 for j in p['previousIndex'])
def count(owner,k='grassSolve',test=lambda r:True):
 return sum(int(r[k]) for r in p['counts'] if r['owner']==owner and test(r))
fixed=lambda r:r['motion']=='fixed'
lower=lambda r:fixed(r) and r['role'].endswith(('-foot','-web'))
o='s43-origin'
assert count(o)==count(o,'crystalSolve')==993 and count(o,'grassSolve',fixed)==800
assert count(o,'grassSolve',lower)==524 and count(o,'cameraHit',lower)==211
assert count('exchange','grassSolve',fixed)==1156 and count('three-turnouts')==397
assert count('exchange','grassReg',fixed)==1175
def stats(ms):
 a=sorted(ms);n=len(a);r=lambda x:round(x,4)
 return dict(n=n,total=r(sum(a)),mean=r(sum(a)/n),p50=r(a[math.ceil(.50*n)-1]),p95=r(a[math.ceil(.95*n)-1]),max=r(a[-1]))
def ints(t):return [t[i] for i in (0,1,2,5,8,10,11,13,14,15,16,18)]
def summary(d,mode,cut):
 rows=d['matches'];timed=d['timed'];isStation=mode=='station'
 if isStation:
  assert d['high'] and d['guards']==[5,2,[True,True]] and d['missing']==[] and d['saveUnchanged'] and d['probes']==1
  assert d['end']==1221 and not d['start'] and len(rows)==d['frames']==260
  assert d['m']['source']=='9040000a2119be6af4e44487781c897398890d60aab8d9d20800bdeac1a523b3'
  assert d['m']['raw']=='df1be56ee50f45b8656c6f781482c472be0a85fb7af144b202ec68acb158e72e'
  assert d['initialSnap']==dict(registered=19631-cut,bodies=627)
  assert d['meshes'][0]==993 and d['inputs']==118 and d['candidate']==bool(cut)
  assert [e[0]for e in d['events']]=='passenger deploy plate aisle bench sit seated stand exit platform retract off'.split()
  assert d['events'][1][-1]>15 and d['events'][1][9:11]==[0,'brake']
  assert d['events'][6][3:6]==[True,True,False] and d['events'][6][8]=='seated'
  assert d['events'][-1][3:6]==[True,False,True] and d['events'][-1][9:13]==[0,'brake',False,True]
  assert all(t[2]=='deck'and t[3]>=.96 for t in d['recovery'])
  c=d['census'];a,b,u=c['inside'],c['indexed'],c['outside']
  assert c['masks']==6143 and not c['guard'] and c['active']==106
  assert a[:2]==[19631-cut,5805-cut] and b[:4]==[19631-cut,19626-cut,7784,7784] and u[:4]==[19631-cut,11948-cut,7784,106]
  assert sum(x[11]for x in rows)==163338
  assert rows[-1][13]==91 and rows[-1][1]==1221 and all(x[16]==106 for x in rows)
  assert d['samples'] and all(x[5]==x[2] for x in rows)
  calls=d['calls']
 else:
  assert d['solverSteps']==253 and d['total']==7784 and d['masked']==6140 and len(d['rows'])==44 and d['probes']==1 and not d['missing']
  assert d['exact']==p['state'] and d['jump']['after']==d['jump']['before']+1
  assert len(d['indexes'])==21 and all(t[2]==7784 for t in d['indexes'])
  c=d['audit'];a,b,u=c['solve'],c['index'],c['normal']
  assert c['masked']==6140 and b[:4]==[19662-cut,19657-cut,7784,7784]
  assert u[3]==201 and a[1]==u[1]-6140 and d['rows'][-1][3:7]==[253,33565,25,201]
  calls=[t[1:3]for t in d['rows']]
 assert all(x[4:6]==[993-cut,993-cut] for x in (a,b,u))
 assert len(timed)==(1221 if isStation else 252)
 # Menu reset suppresses the first callback in the stock meter only. Preserve all fixed step timings.
 assert sum(x[2]for x in rows)==(1221 if isStation else 246)
 if not isStation:assert [x[1]for x in rows]==list(range(6,127,6))+list(range(139,254,6))
 assert all(x[-1]for x in rows)
 def times(t):return {k:stats(v[i]/1000 for v in t) for i,k in enumerate(('thread','wall'))}
 res=dict(steps=times(timed),callbacks=times(calls),peakMiB=round(d['peakKiB']/1024,2),boot=d['boot'],registered=[min(x[17]for x in rows),max(x[17]for x in rows)],probe=[a[:6],b[:6],u[:6]])
 res['counterTotals']={d['fields'][k]:round(sum(x[k] for x in rows),4) for k in (5,8,10,11)}
 res['traceWall']={d['fields'][k]:stats(x[k]for x in rows) for k in (3,4,6,7,9,12)}
 ranges=[('initial',0,18),('recall',18,714),('board',714,945),('seat',945,987),('exit',987,1221)] if isStation else [('surface',0,126),('crystal',126,252)]
 res['phase']={label:times(timed[i:j]) for label,i,j in ranges}
 if isStation:res['windowStepRate']=round(1221/60/(d['duration'][1]/1e6),5)
 else:
  res['menuUs']=[d['jump']['cpuUs'],d['jump']['wallUs']]
  res['landingUs']=list(calls[23])
  res['allUs']=[sum(v[i]for v in calls)+res['menuUs'][i]for i in (0,1)]
  res['windowStepRate']=round(253/60/(res['allUs'][1]/1e6),5)
 return res
def flatnumbers(obj,pre=''):
 for k,v in obj.items():
  if isinstance(v,dict):yield from flatnumbers(v,pre+k+'.')
  elif isinstance(v,(int,float)):yield (pre+k,v)
def compare(records):
 maps=[dict(flatnumbers(x)) for x in records]
 out={}
 for k in maps[0]:
  if not any(k.endswith('.'+s)for s in ('total','p50','p95')):continue
  a,b,c=[m[k]for m in maps]
  if min(a,c)>0:
   out[k]=[round(100*(b/ref-1),3) for ref in ((a+c)/2,a,c)]
 return out
lab=read(root/'mechanics.json');boundary=read(root/'boundary.json')
assert lab['protected']==469 and lab['geometry']['inside']==3584 and lab['geometry']['clearance']>0
assert lab['geometry']['unchanged']==76 and sum(t['proxies']for t in lab['geometry']['counts'].values())==112
assert lab['faces']['checks']==7336
assert not any(t['lost'] or t['gained'] for t in lab['faces']['audit'].values())
assert sum(t['drift']for t in lab['faces']['audit'].values())==1
assert not lab['equivalent'] and len(boundary['eyes'])==1
left,right=boundary['eyes'][0]['detail']
assert left['near'][0][1]>.012>right['near'][0][1] and not(left['overlap']or right['overlap'])
assert left['t']>.25 and not right['t']
for x in boundary['walks']:
 assert x['max']<.003 and all(x[k]['usable'] and x[k]['sword']==x[k]['steps']==45 and not x[k]['overlaps'] for k in ('a','b'))
assert boundary['wheels'][0]['excludingSelf']==54
assert all(not t['toiMax'] and t['flanges'][0]==t['flanges'][1] for t in boundary['wheels'])
q,z=lab['mechanics']
assert all(q[k]==z[k]for k in q if k!='route')
assert q['ticks']==115 and q['contacts']==0 and q['stage']==['dock','unlock','move','lock','dock','unlock','move','lock','dock']
assert all(t['supported']==t['tests']for v in (q,z)for t in v['route'])
assert q['journal'][3][-1]['freeM']>q['journal'][4][-1]['freeM']>0
assert [i[0]for i in q['journal']]==['occupied-at-dock','occupied-frozen','west','late-created','late-closer','pin-out','steel-out','main']
out={}
for mode in modes:
 records=[read(root/(mode+'-'+k+'.json'))for k in order]
 assert len({digest([ints(t)for t in d['matches']])for d in records})==1
 assert len({digest([t[17]+(336 if i==1 else 0)for t in d['matches']])for i,d in enumerate(records)})==1
 if mode=='station':
  for k in ['m','fields','slotHash','meshes','saveUnchanged','recovery','assetSet','inputs','inputSha','frameSha','events','samples','waits','vehicle']:
   assert len({digest(d[k])for d in records})==1,k
  assert all(d['m']['observed']==lab['observed']for d in records)
 else:
  assert all(d['manifest']==lab['observed']for d in records)
  assert len({digest([[n,t+(336 if i==1 else 0),q,a,c] for n,t,q,a,c in d['indexes']])for i,d in enumerate(records)})==1
  assert len({d['gameplay']for d in records})==1
  assert len({d['jump']['xyz']for d in records})==1
 stats3=[summary(d,mode,336 if i==1 else 0)for i,d in enumerate(records)]
 out[mode]=dict(zip(order,stats3))
 out[mode]['percentVsMidA1A2']=compare(stats3)
 out[mode]['stationOrZoneHash']=records[0].get('frameSha',records[0].get('gameplay'))
 for k in ('steps.thread.total','steps.thread.p50','steps.thread.p95','callbacks.thread.total','traceWall.solver.total'):
  print(mode,k,out[mode]['percentVsMidA1A2'][k])
put('times.json',out,True)
print('Clocks in ms unless marked Us. Comparison order = mean(A1,A2), A1, A2. Integrity checks only. Lab stays OFF.')
