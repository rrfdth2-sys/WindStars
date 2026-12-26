"""The typed candidate's native full round trip. No absolute world poses."""
import csv,sys,json,math,itertools,statistics
from pathlib import Path
D=Path(__file__).resolve().parent
F=D/'trip.csv'
def read(p):return json.loads(p.read_text())
def export(root):
 a=read(root/'trip/private.json')
 assert a['state']=='PASS_RIDE' and a['ticks']==4181 and a['source']==read(D/'build.json')['strictSHA']
 assert a['end72']==read(D/'safety.json')['trip']['end'] and a['path']['noRescueWarp']
 with F.open('w',newline='') as f:
  w=csv.writer(f,lineterminator='\n')
  w.writerow('tick phase seat door locked capsule fixed active parts distanceUm speedUmS queries trees solves simUs cpuUs solveUs'.split())
  for r in a['samples']:
   assert r['health']==100 and r['solves']==r['outers']==1
   assert r['fallback']==('new-attachment' if r['tick']>=1645 else '')
   if r.get('lock'):
    assert r['point']=='through' and r['gap']<.001
   w.writerow([r['tick'],r.get('phase','approach'),r.get('seat','none'),*[int(r.get(k,False)) for k in ('door','lock','cap','fixed')],r['active'],r.get('parts',0),round(r.get('dist',0)*1e6),round(r.get('v',0)*1e6),
      r['reads'],r['trees'],r['solves'],*[round(r[k]*1000) for k in ('sim','cpu','solve')]])
def check():
 with F.open() as f:
  rows=[{k:(s if k in ('phase','seat') else int(s)) for k,s in r.items()} for r in csv.DictReader(f)]
 assert len(rows)==4181
 assert [s for s,g in itertools.groupby(r['phase'] for r in rows)]==['approach','calling','docked','outbound','east','inbound','docked']
 for i,r in enumerate(rows,1):
  assert r['tick']==i and r['solves']==1 and r['active']==(106 if i<1645 else 7784)
  if i>1:assert 0<=r['distanceUm']-rows[i-2]['distanceUm']<=42942
  if 1645<=i<=3846:
   assert r['parts']==21809 and r['seat']=='seated' and r['locked'] and not (r['door'] or r['capsule'] or r['fixed'])
  if r['phase']=='east':assert r['speedUmS']==0
  if 3847<=i<=3855:assert r['speedUmS']==0 and r['fixed'] and r['door'] and not r['locked'] and r['seat']=='seated'
  if i>=3881:assert r['seat']=='walk' and r['capsule']
 assert not rows[-1]['door'] and rows[-1]['parts']==21793 and rows[-1]['distanceUm']==56217870
 print('start end phase count queries trees wall_mean wall_p95 cpu_mean cpu_p95 solve_mean solve_p95')
 for phase,g in itertools.groupby(rows,key=lambda x:x['phase']):
  a=list(g);n=len(a)
  def stats(key):
   times=sorted(r[key] for r in a)
   return [round(statistics.mean(times)/1000,3),times[math.ceil(.95*n)-1]/1000]
  print(a[0]['tick'],a[-1]['tick'],phase,n,sum(r['queries'] for r in a),sum(r['trees'] for r in a),*stats('simUs'),*stats('cpuUs'),*stats('solveUs'))
if __name__=='__main__':
 if len(sys.argv)>1:export(Path(sys.argv[1]))
 check()

