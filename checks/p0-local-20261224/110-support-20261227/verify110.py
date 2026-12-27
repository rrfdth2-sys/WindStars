"""Offline integrity and nearest-rank timing checks. No game data or external dependencies."""
from pathlib import Path
import csv,hashlib,math,json
D=Path(__file__).resolve().parent
def read(name):return json.loads((D/(name+'.json')).read_bytes())
def sha(p):return hashlib.sha256((D/p).read_bytes()).hexdigest()
def rank(values):
 return sorted(values)[math.ceil(len(values)*.95)-1]
def stat(q,rows,v):
 assert q['steps']==q['solveCalls']==len(rows)
 assert q['queries']==sum(int(t[v+'_reads']) for t in rows)
 for k,c in [('stepMs','total'),('solverMs','solver'),('queryMs','readMs')]:
  a=[float(t[v+'_'+k]) for t in rows]
  assert all(math.isfinite(z) and z>=0 for z in a)
  assert abs(rank(a)-q[c]['p95'])<=.000051 and abs(sum(a)-q[c]['sum'])<.0007
  assert abs(sorted(a)[math.ceil(len(a)*.50)-1]-q[c]['p50'])<=.000051
def inspect(stem):
 x=read(stem)
 with (D/(stem+'-window.tsv')).open() as f:rows=list(csv.DictReader(f,delimiter='\t'))
 inside=[r for r in rows if r['inside']=='1']
 web=stem=='web'
 assert len(rows)==(22 if web else 113) and len(inside)==(20 if web else 107)
 for r in rows:
  hit=r['inside']=='1'
  assert int(r['A_wheel'])==12 and int(r['B_wheel'])==(0 if hit else 12)
  assert int(r['A_body'])==int(r['B_body'])==2
  assert int(r['A_reads'])-int(r['B_reads'])==(11 if hit else 0)
 for v in 'AB':
  part=x[v]
  stat(part['window'],inside,v)
  assert part['all']['steps']==part['all']['solveCalls']
  if web:
   assert part['travel']['motion83']['samples']==1042 and part['travel']['shapeChecks']==5192 and part['travel']['lastFault']==None
   assert part['moving']['steps']==part['moving']['solveCalls']==680 and part['level']==2 and part['trust']
   assert part['brake']=='brake' and part['keys']==8 and part['clips']==28 and part['bones']==65
   assert part['bufferCount']==2 and part['loadedColliders']==21793 and part['forgeActive']==106 and part['errors']==0
   continue
  assert part['all']['steps']==part['readback']['steps']==x['equal']['path']['worldSteps']
  assert part['all']['surveys']==3126 and part['all']['bodies']==13204
  assert part['all']['heads']==(79224 if v=='A' else 77940)
  for k,d in x['boundaries'].items():
   subset=[r for r in inside if r['phase']==k]
   assert [int(r['tick']) for r in subset]==list(range(d['first'],d['last']+1))
   assert [int(r['tick']) for r in rows if r['phase']==k and r['inside']=='0']==[d['first']-1,d['last']+1]
   assert len(subset)==d['count'] and d['before']==d['after']==12
   stat(part['byPhase'][k],subset,v)
 if web:
  assert x['same']['windowReadsSaved']==220 and x['same']['sameMovingInput'] and x['same']['standingPlayerMaxDistanceM']<.1
  assert x['A']['travel']['headChecks']-x['B']['travel']['headChecks']==240
  assert x['A']['moving']['queries']-x['B']['moving']['queries']==220
 else:
  assert x['A']['ownerQueriesAtEnd']-x['B']['ownerQueriesAtEnd']==1174
  assert x['A']['all']['queries']-x['B']['all']['queries']==1176
  assert x['certificate']['groups']==107 and x['certificate']['omitted']==1284 and x['certificate']['warm']==3
  assert x['equal']['wheelAndInput']['axles']==6 and x['equal']['allBodyAndRiderSteps']
  assert x['warmupTicks']==[667,1589,2686] and x['equal']['path']['noRescueWarp']
  if stem=='ride':
   assert x['equal']['trip']['lockedTicks']==2194 and x['equal']['trip']['same'] and x['equal']['trip']['peakGap']==0
   assert (x['A']['all']['queries'],x['B']['all']['queries'])==(904124,902948)
 print(stem,'edge + adjacent ticks verified',len(rows))
assert __debug__
if (D/'SHA256SUMS').is_file():
 for r in (D/'SHA256SUMS').read_text().splitlines():
  digest,name=r.split('  ',1)
  assert Path(name).name==name and sha(name)==digest,name
u=read('upstream');roll=read('rollback');on=read('on');off=read('off');w=read('web-identity')
assert roll['web']==u['baselineWeb']==w['proofA']['base'] and on['web']==w['proofB']['base']
assert u['authorizedSource96']==roll['candidate']==on['base']==off['base']==roll['base'] and roll['identicalOfflineEntry']
assert roll['sameAsStock']==101 and roll['files']==853 and not roll['changed'] and on['patch']==sha('candidate.patch')
assert all(d['reverseVerified'] and d['tsc'] and d['fixed']==70 and d['storage']==30 and d['rejected']==6 for d in [roll,on,off])
assert all(w['proof'+v]['reversed'] and w['proof'+v]['edits']==6 for v in 'AB')
for n in ('ride','web'):inspect(n)
if (D/'short.json').exists():inspect('short')
neg=read('negatives')
for k,x in neg.items():
 for v in set(x).intersection('AB'):
  t=x[v];f=t['first']
  assert t['speed']>1 and t['doorsClosed'] and t['trials']==7 and f['n']==t['tick']==t['readback']['steps']-6
  assert t['readback']['source']==on['candidate' if v=='B' else 'base']
  assert t['sameFlagsAndPins'] and (f['support'] or {}).get('omitted',0)==t['priorOmitted']
  if k.startswith('stop') or k in ('gap','block','loadedBlock'):
   assert t['maxMove']==0 and f['phase']==t['lastPhase']=='hold' and t['lastSpeed']==0
   if k.startswith('stop'):assert f['hold']=='user-stop' and t['framesToZero']==1
   if k in ('stopEast','stopWest'):assert f['locked'] and f['seat']=='seated'
  if k=='gap':assert t['disabled']==3 and f['fault']=='unsupported-wheel' and f['heads'][5]>0 and t['framesToZero']==1
  if k=='block':assert f['command']=='brake-both' and f['platform'] and t['framesToZero']==2
  if k=='owner':assert f['heads'][0]==12 and f['support']['revoked']==1
  if k in ('shade','shape','head','cold'):assert f['heads'][0]>=12
  if k=='cold':assert f['support']['warm']==0
  if k=='head':
   assert t['disabled']==1 and .016<t['lowerRead']['errorM']<=.024 and not t['lowerRead']['bridged']
   assert t['maxMove']>0 and f['v']>0
 if 'A' in x and 'B' in x:
  assert x['pairedEqual'] and x['A']['actuators']==x['B']['actuators'] and x['A']['inputAndWheels']==x['B']['inputAndWheels']
lim=read('limits')
assert lim['status']=='HOLD' and not lim['assertionMet'] and lim['firstDeltaM']>0 and not lim['readback']['finalCheckpoint']
print('fault groups',sorted(neg),'strict top-only stop remains HOLD')

with (D/'events.tsv').open() as f:events=list(csv.DictReader(f,delimiter='\t'))
assert len(events)==sum(7*len(set(t).intersection('AB')) for t in neg.values())
for mode,t in neg.items():
 for v in set(t).intersection('AB'):
  rec=t[v];subset=[e for e in events if e['case']==mode and e['variant']==v]
  assert [int(e['tick']) for e in subset]==list(range(rec['tick'],rec['tick']+7))
  assert all(e['closed']=='1' and e['fullSolve']=='1' and int(e['certifiedTotal'])==rec['priorOmitted'] for e in subset)
  if mode in ('stopEast','stopWest'):assert all(e['locked']==e['seated']=='1' for e in subset)
  assert abs(max(abs(float(e['advanceM'])) for e in subset)-rec['maxMove'])<1e-7
  assert int(subset[0]['wheel'])==rec['first']['heads'][0]
for mode,q in read('before-events').items():
 assert neg[mode]['pairedEqual'] and q['excludesIncident'] and q['order']=='BA'
 for v in 'AB':
  assert q[v]['observations']==neg[mode][v]['readback']['readings'] and q['beforeTick']==neg[mode][v]['tick']
  assert q[v]['all']['steps']==q[v]['all']['solveCalls']==q['beforeTick']-1
 count=sum(q['byLeg'].values())
 assert count*12==neg[mode]['B']['priorOmitted'] and q['A']['all']['queries']-q['B']['all']['queries']==count*11-1
 assert q['A']['window']['queries']-q['B']['window']['queries']==count*11
print('retained actuator observations',len(events),'matched prefixes',sorted(read('before-events')))

assert set(neg)==set('stopEmpty stopEast stopWest block gap owner head shade shape cold'.split())
assert neg['head']['pairedEqual'] and neg['cold']['B']['warmup']['surveyMiss']==1
assert all(neg[k]['B']['first']['support']['revoked']==1 for k in ['head','owner','shape','shade'])
for k in ['head','shape','shade']:
 assert neg[k]['B']['first']['heads'][0]==288
assert all(neg[k]['B']['first']['heads'][0]==0 for k in ['stopEmpty','stopEast','stopWest','block'])
assert read('round2-readback')['parent']==read('round1-readback')['head'] and read('round1-readback')['base']==u['base']
assert all(read(n)['checked'] for n in ['round1-readback','round2-readback'])
assert all(sha(n)==h for n,h in [('candidate.patch',roll['patch']),('web-identity.json',read('web')['identity'])])
print('source, telemetry and rollback verified, R8-96 retained')

