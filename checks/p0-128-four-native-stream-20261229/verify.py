"""Offline integrity and independent replay of the redacted runtime evidence."""
import csv,hashlib,json,math,statistics,sys
from pathlib import Path
assert __debug__
D=Path(__file__).resolve().parent
Z=Path(sys.argv[1]) if len(sys.argv)>1 else D
def read(name):
 return json.loads((Z/name).read_bytes())
def sha(data):
 return hashlib.sha256(data).hexdigest()
def stats(v):
 assert v and all(math.isfinite(x) and x>=0 for x in v)
 return [round(statistics.median(v),3),round(sorted(v)[math.ceil(.95*len(v))-1],3)]
def events(rows):
 for i,e in enumerate(rows):
  assert e['load']==bool(i%2)
  assert e['after']-e['count']==(200 if e['load'] else -200)
  assert abs(sum(e[k] for k in ['editMs','auditAndMapMs','rebuildMs'])-e['totalMs'])<1e-7
  if i:assert rows[i-1]['n']<=e['n']
if Z==D:
 for filename,expected in read('checksums.json').items():
  assert sha((D/filename).read_bytes())==expected,filename
inputs=read('inputs.json')
assert inputs['rapier']=='0.17.3' and len(inputs['harness'])==7
for f,h in inputs['harness'].items():assert sha((D/f).read_bytes())==h
roles=inputs['classification']
assert sum(roles.values())==554
assert [roles[k]for k in ['long-undisturbed-fern-belt-chord','visible-bearing-diagonal','cross-braced-load-path']]==[112,56,32]
assert roles['running-head']==roles['closed-physical-engineering-stop']==2
assert inputs['inputs']['v01f/return-closed.json']=='33c3546382de0fc80de75d4b37e500555c8a88d14a4898dff21b6969fe6b0868'
cycle=read('cycle.json')
marks={r['label']:r for r in cycle['marks']}
image=marks['initial']['visual']
def verify(r,extra):
 assert r['indexed']==r['registered']==354+extra+200*r['hot']
 assert r['streamedIndexed']==200*r['hot'] and r['permanent']==354
 assert r['visual']==image and r['heads']==r['caps']==2
assert len(marks)==24 and len(cycle['events'])==22
events(cycle['events'])
cold=['vacant','late-blocker-before-read','cold-for-reference','all-away','far-query']
for k,r in marks.items():
 verify(r,4+int(k in ['late-blocker-before-read','first-query-blocked']))
 assert r['hot']==(k not in cold)
 assert r['changes']==sum(e['n']<r['n'] for e in cycle['events']) or (
  r['changes']==sum(e['n']<=r['n'] for e in cycle['events']))
assert marks['borrowed']['leases']==1 and marks['grace-end']['leases']==0
assert marks['borrowed']['n']+90==marks['grace-end']['n']==cycle['events'][0]['n']
assert marks['late-blocker-before-read']['n']==marks['first-query-blocked']['n']
assert marks['first-query-blocked']['queries']==marks['late-blocker-before-read']['queries']+1
assert abs(cycle['firstObstructionToi']-.9)<1e-5 and cycle['baseDeck']['role']=='carriage-deck'
assert cycle['baseDeck']['ny']>.99
assert cycle['alias']==dict(oldObjectValid=False,rawContainsOld=False,jsContainsOld=True,
 legacyLookupPointsToBlocker=True,checkedRejectsOld=True,blockerHasDifferentHandle=True,blockerHasNoTrussName=True)
assert cycle['reference']==cycle['after']==cycle['back'] and cycle['reference']['n']==200
assert all(r['changedToi']==r['changedNormal']==0 and r['changedOwner']==len(r['substitutions'])for r in cycle['open'])
assert all(marks[k]['hot'] for k in ['next-player','next-lift','next-car','speed-prediction','sleeping-prop','four-actors','lift-and-prop','reserved','occupied','requests','direct-reacquire','first-query-is-truss'])
assert marks['fallback-sticky']['stop']=='unknown-query'
assert marks['fallback-sticky']['n']-marks['unsupported-query-restores']['n']>90
print('cycle',marks['fallback-sticky']['n'],'steps, filtered probes',cycle['reference']['n'],'unfiltered owner changes',[g['changedOwner']for g in cycle['open']])
for load in [False,True]:
 print('reload' if load else 'unload','ms P50/P95',{k:stats([e[k]for e in cycle['events']if e['load']==load])for k in ['editMs','auditAndMapMs','rebuildMs','totalMs']})
veto=read('fallback.json')
assert len(veto)==5
for x in veto:
 verify(x['before'],0);verify(x['after'],0)
 assert x['after']['hot'] and x['after']['stop']==x['scenario']
 assert len(x['events'])==(0 if x['scenario']in ['default-off','edited-member']else 2)
 events(x['events'])
t=read('timing.json')
assert t['updates']==397 and t['steps']==91 and t['transitions']==2
events(t['events'])
assert [g['tag']for g in t['blocks']]==['A0','B0','B1','A1']
for g in t['blocks']:
 verify(g['check'],0)
 assert len(g['durationsUs'])==64 and g['check']['hot']==g['tag'].startswith('A')
 assert sum(g['durationsUs'])<=g['loopMs']*1000+1e-6
for group in ['A0','B0','B1','A1','A','B']:
 b=[g for g in t['blocks'] if g['tag'].startswith(group)]
 a=[v for g in b for v in g['durationsUs']]
 print(group,len(a),'explicit updates, wall us P50/P95',stats(a),'thread us/update',round(sum(g['threadUs']for g in b)/len(a),3),
       'batch wall ms',round(sum(g['loopMs']for g in b),3))
with (Z/'seams.csv').open() as f: csvRows=list(csv.DictReader(f))
assert len(csvRows)==576
cases=read('seams.json')
assert len(cases)==3
for case in cases:
 tag=case['tag']
 rows=[r for r in csvRows if r['case']==tag]
 assert [(int(r['i']),int(r['offset32']))for r in rows]==[(i,j)for i in range(64)for j in (0,-1,1)]
 loss=gain=0
 for r in rows:
  assert float(r['normalFlat'])>.77>float(r['normalSteep'])
  assert float(r['flat'])==.25 and float(r['steep'])==.25-int(r['offset32'])/32
  assert len({r[k]for k in ['A0','A90','A91','A91b','Aback','B0','B90','Bback']})==1
  assert r['B91']==r['B91b']
  if r['offset32']!='0':assert r['A0']==r['B91']==str(int(r['offset32']=='-1'))
  loss+=int(r['A91']=='1' and r['B91']=='0')
  gain+=int(r['A91']=='0' and r['B91']=='1')
 for mode,run in zip('AB',case['pair'],strict=True):
  assert run['enabled']==(mode=='B') and run['atPlayer']==tag.startswith('present')
  assert run['symmetric']==(tag=='present-symmetric')
  assert len(run['events'])==2*(mode=='B')
  events(run['events'])
  assert run['snapshot']['n']==91 and run['snapshot']['queries']==960
  for stamp,b in zip(['0','90','91','91b','back'],run['series'],strict=True):
   k=mode+stamp
   assert b['registered']==b['indexed']==(483 if k in ['B91','B91b'] else 683)
   assert b['nonTiesChanged']==0 and b['changed']==sum(r[k]!=r['A0']for r in rows)
   assert b['ties']==sum(int(r[k])for r in rows if r['offset32']=='0')
   raw=[]
   for r in rows:
    yes=r[k]=='1'
    raw.append(dict(i=int(r['i']),dx=int(r['offset32'])/32 if r['offset32']!='0' else 0,ok=yes,
     toi=float(r['flat' if yes else 'steep']),ny=1 if yes else float(r['normalSteep']),
     flatNy=1,steepNy=float(r['normalSteep']),flat=float(r['flat']),steep=float(r['steep'])))
   assert sha(json.dumps(raw,separators=(',',':')).encode())==b['rowsDigest'],(tag,k)
 print(tag,'lost',loss,'gained',gain,'off-seam differences 0/128')
 if tag=='present-symmetric':assert loss and gain
print('HOLD — a support decision changed at equal distance. No full-game performance claim.')
