"""P0-85 public trace verification. To regenerate, supply the private run parent as the sole argument."""
from pathlib import Path
from statistics import mean
import base64, collections, csv, hashlib, io, json, math, sys, zlib
D=Path(__file__).resolve().parent
def read(p):return json.loads(p.read_text())
def save(name,x):(D/name).write_text(json.dumps(x,indent=2,ensure_ascii=False)+'\n')
def sha(data):return hashlib.sha256(data).hexdigest()
times="sim cpu solve query tree pre".split()
columns="tick phase seat door lock cap fixed active parts forgeEpoch coachEpoch members bodies leaves bypass masked distUm speedUmS reads trees solves".split()+[k+'Us' for k in times]
windows=dict(approach=(1,686),recall=(687,1377),empty630=(717,1346),board=(1378,1644),seal=(1645,1645),seated192=(1675,1866),
 outbound=(1645,2740),east=(2741,2749),inbound=(2750,3846),release=(3847,3847),exit335=(3847,4181),stand=(3856,3880),
 walk=(3881,4178),retract=(4179,4181),all=(1,4181))
brakes=dict(seated192=(1675,1866),before=(1902,1902),first=(1903,1903),held=(1903,1932))
def stats(rows):
 result={}
 for name,(a,b) in (windows if len(rows)==4181 else brakes).items():
  x=rows[a-1:b]
  assert len(x)==b-a+1
  def pair(k):
   v=sorted(r[k+'Us'] for r in x)
   return [round(mean(v)/1000,3),v[math.ceil(.95*len(v))-1]/1000]
  result[name]=dict(start=a,end=b,n=len(x),reads=sum(s['reads'] for s in x),trees=sum(s['trees'] for s in x),solves=sum(s['solves'] for s in x),
    **{k:pair(k) for k in times})
 return result
def pack(s):
 c=s.get('cabin',{})
 fields=[s['tick'],s.get('phase','approach'),s.get('seat','none'),*[int(s.get(k,False)) for k in ('door','lock','cap','fixed')],
  s['active'],s.get('parts',0),s.get('epoch',-1),c.get('epoch',-1),c.get('members',-1),s.get('bodies',-1),s['layer']['leaves'],s['bypass'],s['masked'],
  round(s.get('dist',0)*1e6),round(s.get('v',0)*1e6),s['reads'],s['trees'],s['solves'],*[round(s[k]*1000) for k in times]]
 return dict(zip(columns,fields,strict=True))
def export(root):
 output={}
 for lane in ['trip','clock']:
  ref=read(root/('A-'+lane)/'private.json')
  for key in ['A','B3']:
   code=key+'-'+lane
   a=read(root/code/'private.json')
   assert a['state']=='PASS_RIDE' and a['path']['noRescueWarp'] and a['end72']['legacy']==8
   assert a['bootstrap']['buffers']==[True,True] and a['bootstrap']['forgeCount']==7784
   assert all(ref[k]==a[k] for k in ['inputs','main','fixture','path','state67','audit67','route','bootstrap'])
   assert {k:v for k,v in a['end72'].items() if k!='stage'}==ref['end72']
   for s,t in zip(a['samples'],ref['samples'],strict=True):
    assert s['outers']==s['solves']==1 and s['health']==100
    assert s['fallback']==('new-attachment' if key=='A' and s['tick']>=1645 else '')
    for k in 'tick position ground health phase v dist body72 seat door lock cap fixed gap controls point permitted parts action ls heads shapes speed clock animation'.split():
     assert s.get(k)==t.get(k),(code,s['tick'],k)
   rows=[pack(s) for s in a['samples']]
   f=io.StringIO()
   w=csv.DictWriter(f,fieldnames=columns,lineterminator='\n')
   w.writeheader();w.writerows(rows)
   raw=f.getvalue().encode()
   (D/(code+'.csv.zlib.b64')).write_bytes(base64.encodebytes(zlib.compress(raw,9)))
   entry={k:a[k] for k in ['source','state','fixture','state67','path','ticks','audit67','end72','armMs','deployMs','dock67','solver','final67']}
   output[code]=dict(**entry,guard=a['guards']['guard'],buffers=a['bootstrap']['buffers'],first=a.get('firstFallback'),
    sha256CSV=sha(raw),treeReasons=a['guards']['local']['why'],buttons=[{k:v for k,v in b.items() if k!='local'} for b in a['buttons']],windows=stats(rows))
 save('native.json',output)
 rounds={}
 for i in [1,2,3]:
  for mode in ['trip','clock']:
   code='B'+str(i)+'-'+mode
   if i!=3 and not (root/code/'private.json').exists():continue
   a=read(root/code/'private.json')
   assert a['state67']==output['A-'+mode]['state67'] and a['path']==output['A-'+mode]['path']
   rounds[code]=dict(source=a['source'],first=a.get('firstFallback'),state67=a['state67'],end=a['final67'],
    selected={k:v for k,v in stats([pack(s) for s in a['samples']]).items() if k in ['all','seated192','seal','first','held','exit335']})
 if len(rounds)==6:save("rounds.json",rounds)
 faults={}
 for mode in ['geometry','unknown','dynamic','lease','pin','support']:
  a=read(root/('neg-'+mode)/'private.json');x=a['negative85']
  assert a['state']=='PASS_RIDE' and a['source']==output['B3-trip']['source'] and a['end72']['legacy']==8
  assert a['firstFallback']['tick']==1685 and a['samples'][1683]['active']==106 and a['samples'][-1]['active']==7784
  if mode=='geometry':
   stacks=x.pop('stacks')
   x['queries1683']=dict(collections.Counter('>'.join(f.split('(')[0].removeprefix('at ').strip() for f in t[2:7]) for k,t in stacks))
   assert sum(x['queries1683'].values())==a['samples'][1682]['reads']
  faults[mode]=dict(ticks=a['ticks'],legacy=a['end72']['legacy'],first=a['firstFallback'],contact=a['audit67'],result=x,
    after=[dict(tick=s['tick'],v=s['v'],s=s['dist'],active=s['active'],point=s['point'],phase=s['phase'],lock=s['lock'],door=s['door'],seat=s['seat'],solves=s['solves']) for s in a['samples'][1683:]])
 save("safety.json",faults)
def unpack(code,d):
 raw=zlib.decompress(base64.b64decode((D/(code+'.csv.zlib.b64')).read_bytes()))
 assert sha(raw)==d['sha256CSV']
 return [{k:(v if k in ('seat','phase') else int(v)) for k,v in r.items()} for r in csv.DictReader(io.StringIO(raw.decode()))]
def verify():
 b=read(D/'build.json');assert b['patch']==sha((D/'cabin-on-83.patch').read_bytes()) and b['sourceCount']==850 and b['sameFixed']==70
 assert b['forwardAndInverse'] and b['on83'] and b['on85'] and not b['on72']
 rollback=read(D/'rollback.json')
 assert rollback['sameWebBytesByName']==100 and rollback['completeRollback'] and rollback['buildSource']==b['restoredSHA']
 data=read(D/'native.json')
 for code,d in data.items():
  baseline=code[0]=='A';trip=code.endswith('trip')
  ref=data['A-'+code.split('-')[1]]
  rows=unpack(code,d)
  assert len(rows)==d['ticks']==(4181 if trip else 1932)
  assert d['source']==b['restoredSHA' if baseline else 'strictSHA']
  assert d['windows']==stats(rows)
  assert d['guard']['owned']==7784 and d['guard']['bodies']==1414 and d['guard']['vehicles']==5 and d['guard']['lifts']==2 and d['buffers']==[True,True]
  assert d['state67']==ref['state67'] and d['path']==ref['path'] and d['path']['noRescueWarp'] and d['audit67']==ref['audit67']
  assert d['audit67']['checks']==(8544 if trip else 3776) and d['audit67']['ungrounded']==d['audit67']['penetrations']==0
  assert d['end72']['legacy']==8 and d['end72']['travel']['motion83']['surveyMiss']==0
  if baseline:assert d['first']['tick']==1645 and d['first']['why']=='new-attachment'
  else:assert not d['first'] and d['solver']['bypass']==0 and d['solver']['restored']==len(rows)
  for i,(s,t) in enumerate(zip(rows,unpack('A-'+code.split('-')[1],ref),strict=True),1):
   assert s['tick']==i and s['solves']==1 and s['active']==(7784 if baseline and i>=1645 else 106)
   assert s['bypass']==(max(0,i-1644) if baseline else 0)
   assert all(s[k]==t[k] for k in 'phase seat door lock cap fixed parts distUm speedUmS'.split())
   if i>1:assert 0<=s['distUm']-rows[i-2]['distUm']<=42942
   if not baseline:
    assert s['bodies']==1414 and s['forgeEpoch']==1
    epoch=sum(i>=n for n in (1379,1645,3847,4179))
    assert s['coachEpoch']==epoch and s['members']==[1,15,16,15,1][epoch]
   if 1645<=i<=3846:
    assert s['seat']=='seated' and s['lock'] and not (s['door'] or s['cap'] or s['fixed']) and s['parts']==21809
   if s['phase'] in ['outbound','inbound']:assert s['leaves']==17
   if s['phase']=='east':assert s['speedUmS']==0 and s['leaves']==0
   if 3847<=i<=3855:assert s['speedUmS']==0 and s['door'] and s['fixed'] and not s['lock'] and s['seat']=='seated'
   if i>=3881:assert s['seat']=='walk' and s['cap']
   if not trip and i>=1903:assert s['phase']=='hold' and s['distUm']==rows[1901]['distUm'] and s['speedUmS']==0
  if trip:assert rows[-1]['parts']==21793 and not rows[-1]['door'] and rows[-1]['distUm']==56217870
  else:assert d['end72']['hold']=='user-stop'
  print(code,'step count verified',len(rows),d['state67'])
 faults=read(D/'safety.json')
 assert set(faults)=={'dynamic','pin','lease','support','geometry','unknown'}
 for mode,d in faults.items():
  x=d['result'];start,*rest=d['after']
  assert d['legacy']==8 and d['first']['tick']==1685 and x['active']==7784 and start['active']==106
  assert all(r['active']==7784 and r['solves']==1 and r['lock'] and not r['door'] and r['seat']=='seated' for r in rest)
  if mode in ['geometry','unknown']:
   assert x['retained']==len(rest)==8 and x['fallback']==('new-attachment' if mode=='unknown' else 'dock55-unexpected-coSetHalfExtents')
  else:
   assert x['stationary']==len(rest)==31 and x['nextSpeed']==x['delta']==0 and x['disabled'] and x['reset']
   assert all(r['s']==start['s'] and r['phase']=='hold' for r in rest)
   assert all(r['v']==0 for r in rest[int(mode=='pin'):])
   assert x['fault']=={'dynamic':'unknown-physical-blocker','pin':'unlocked','lease':'unlocked','support':'unsupported-wheel'}[mode]
  print(mode,x['fallback'],len(rest))
if __name__=='__main__':
 if len(sys.argv)>1:export(Path(sys.argv[1]))
 verify()

