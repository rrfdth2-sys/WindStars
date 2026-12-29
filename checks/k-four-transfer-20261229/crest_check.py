"""Replay the offline integrity checks. No rendering, downloads or gameplay changes."""
from pathlib import Path
import gzip,hashlib,json,sys,itertools,math
if not __debug__:raise ValueError('assertions needed')
here=Path(__file__).resolve().parent
sha=lambda b:hashlib.sha256(b).hexdigest()
get=lambda f:(here/f).read_bytes()
def read(f):return json.loads(get(f))
A=read('crest-inputs.json')
assert A['separate'] and A['notSameBuildEndToEnd'] and not A['initialSave']
assert A['game']=='63de75b59f15aaf1cebbc80daa60313360e010ab' and A['adapter']=='18fb2ae629ff6ad5d2290439dd1d649812dd09e1'
assert A['driver']==sha(get('crest.py')) and A['patch']==sha(get('crest.patch'))
assert A['original']['sourceCode']=='ac84fd6d0e41acd43db457ca6394be0f934a5b9b1d683659b950ac512fa2b71c'
assert A['patched']['sourceCode']!=A['original']['sourceCode']
types=read('crest-types.json')
assert types['original']==A['original']['sourceCode'] and types['checked']==A['patched']['sourceCode']
assert types['used']==1 and types['count']==339 and types['errors']==0 and types['version']=='5.9.3'
for rejected in read('crest-trials.json'):
 assert rejected['discarded'] and rejected['candidate']!=A['patched']['sourceCode'] and rejected['hardAtCrest']

plan=[json.loads(l) for l in get('crest-plan.jsonl').splitlines()]
assert all(op[0] in ('wait','flight','walk','oreDown','crest','keys','finish') for batch in plan for op in batch)
assert A['original']['controlSource']==A['patched']['controlSource']
assert A['original']['complete']['controls']==A['patched']['complete']['controls']
rep=dict(separate=True,notSameBuildEndToEnd=True,controls='native input adapter',web='NOT RUN on this change',android='NOT RUN',patch=A['patch'])
runs={}
def positions(records):
 return sum(math.dist(a['p'],b['p']) for a,b in zip(records,records[1:]))
def span(a,lo,hi):return [q for q in a if lo<=q['n']<=hi]
for tag in ('original','patched'):
 d=A[tag];header=d['complete']
 assert d['manifest']==101 and d['originalInputTree']==header['source']=='701134f53f37cf41fa780dfdae29f68c993b82c45a9e05a4eceec47e783717ae'
 assert header['live'] and header['fresh'] and header['batches']==len(plan) and header['saves']==0 and header['spawn'][0]==0 and header['spawn'][2]==115
 assert header['keys']==len(d['keyboard']) and all(x[1] in ('Space','ShiftLeft','KeyS','KeyF','KeyR') for x in d['keyboard'])
 stick=gzip.decompress(get('crest-'+tag+'-stick.jsonl.gz'))
 assert sha(stick)==d['stickDigest']
 presses=[json.loads(l) for l in stick.splitlines()]
 assert all(len(r)==6 and r[3] in ('pointerdown','pointermove','pointerup') for r in presses)
 steps=[]
 for index,path in enumerate(d['steps'],start=1):
  assert path=='crest-'+tag+'-%02d.jsonl.gz'%index
  steps.extend(gzip.decompress(get(path)).splitlines(keepends=True))
 assert len(steps)==header['n']==header['solves']
 h=hashlib.sha256()
 hashes=[h.hexdigest()]
 for s in steps:h.update(s);hashes.append(h.hexdigest())
 assert h.hexdigest()==header['trace']
 a=[json.loads(l) for l in steps];runs[tag]=a
 for j,q in enumerate(a,start=1):
  assert q['n']==q['solve']==q['restore']==j and not q['bypass'] and q['identity']
  assert q['buffers']==[1,1] and q['guard']==[5,2] and q['active']==106+q['wake']-q['retire']
  assert all(q['receiver']) and not q['donor'] and not q['busy'] and not q['calling'] and not q['mounted'] and q['cap'] and q['hp']==100
  assert abs(q['s']-1.8)<.001 and not q['v'] and not q['wet']
  if q['flight']:assert q['phase']=='flight:to-slope'
  if q.get('contact'):assert q['contact'][0]==q['ground'] or q['rawV'][1]>0
  # Independently verify every disagreement between the original KCC bit and
  # the gameplay air flag. Never rewrite a raw contact result in this check.
  if not q['ground'] and not q['air']:
   assert tag=='patched' and q.get('contact') and not q['contact'][0] and q['contact'][1]>0
   x,y,z=q['p']
   assert abs(x+106)<2.65 and abs(z+120)<.22 and abs(y+9.7)<.12
   assert not q['wall'] and not q['wet'] and not q['glide'] and not q['flight'] and q['rawV'][1]==0 and q['actual'][1]>=-.002
   assert any(t[1]>=.88 and t[6] and abs(t[5]+120)<=.04 and abs(t[4]+9.7)<=.02 and y+.30-t[4]>=.27 and
       abs(math.dist([x,y+.3,z],t[3:6])-.312)<=.008 for t in q['contact'][2:])
 events=d['events']
 assert all(e['hash']==hashes[e['n']] and e['p']==a[e['n']-1]['p'] for e in events)
 assert not any(e['event']=='not-ready' for e in events)
 assert [(e['label']) for e in events if e['event']=='done']==[':'.join(str(v) if not isinstance(v,list) else ','.join(v) for v in op[:2]) for batch in plan for op in batch]
 assert all(q['support'] and q['ground'] for q in a if q['phase']=='oreDown:down' and q['ore'])
 def snapshot(k,name):
  pts=[s for s in events if s['label']==name and s['event']==k]
  assert len(pts)==1
  return pts[0]
 checks=[]
 for cmd in [op for batch in plan for op in batch if op[0]=='crest']:
  _,name,power,target,dx=cmd
  off=snapshot('release',name);idle=snapshot('rest',name);run=snapshot('push',name)
  samples=span(a,off['n'],run['n'])
  assert idle['n']-off['n']==132 and idle['n']<run['n']<=idle['n']+120
  assert any(b[0]==off['n'] and b[3]=='pointerup' for b in presses)
  assert any(b[0]==idle['n'] and b[3]=='pointerdown' and b[2]==-1 for b in presses)
  assert [idle['n'],'ShiftLeft',True] in d['keyboard']
  assert abs(off['p'][2]-target)<.05
  air=[q for q in samples if not q['ground']]
  contacts=[q for q in air if q.get('contact') and any(t[1]>.82 and t[6] for t in q['contact'][2:])]
  groups=[[z[0]['n'],z[-1]['n']] for key,g in itertools.groupby(samples,lambda r:r['ground']) if (z:=list(g)) and not key]
  check=dict(trial=name,off=off['n'],origin=off['p'],rest=idle['n'],atRest=idle['p'],atRestGrounded=a[idle['n']-1]['ground'],atRestAnimation=a[idle['n']-1]['anim'],
    rawAir=len(air),gameAir=sum(q['air'] for q in samples),atRestGameAir=a[idle['n']-1]['air'],intervals=groups,staticContactsWhileAir=len(contacts),minimumVertical=round(min(q['rawV'][1] for q in samples),5),
    pushToExit=run['n']-idle['n'],hardLanding=any(q['anim']=='hard' for q in samples),groundAfter=a[run['n']-1]['ground'],exitZ=run['p'][2])
  checks.append(check)
 jump=[q for q in a if q['phase'] in ('keys:Space,KeyS','wait:105')]
 assert len(jump)==150 and jump[-1]['ground'] and all(not q['glide'] for q in jump)
 assert max(q['p'][1] for q in jump)-jump[0]['p'][1]>1.9 and jump[-1]['p'][2]>-120
 rep[tag]=dict(source=d['sourceCode'],steps=len(a),trace=h.hexdigest(),cases=checks,fullRelease=True,
   jumpAir=sum(not q['ground'] for q in jump),jumpPeak=round(max(q['p'][1] for q in jump),6),landingY=round(jump[-1]['p'][1],6),
   singleStepAir=sum(1 for k,g in itertools.groupby(a,lambda q:q['ground']) if not k and len(list(g))==1))
# Keep the raw KCC strict gate separate. This patch may not relabel
# contact, teleport or use a slope fallback in mid-air to make jumping pass.
old,new=rep['original'],rep['patched']
assert len(old['cases'])==len(new['cases'])==4
assert any(q['atRestGameAir'] and q['atRestAnimation']=='fall' and q['hardLanding'] and q['minimumVertical']<-15 and
           q['staticContactsWhileAir']==q['rawAir'] for q in old['cases'])
assert all(q['atRestAnimation']=='idle' and not q['atRestGameAir'] and not q['hardLanding'] and q['groundAfter'] and
           q['staticContactsWhileAir']==q['rawAir'] and q['pushToExit']<35 and q['exitZ']>-118.05 and
           q['minimumVertical']>-.5 and q['gameAir']==0 for q in new['cases'])
assert old['jumpAir']==new['jumpAir'] and abs(old['jumpPeak']-new['jumpPeak'])<.03 and abs(old['landingY']-new['landingY'])<.03
for name in ('original','patched'):
 rows=runs[name]
 off=[q for q in rows if not q['ground'] and not q['air']]
 assert all(q['phase'].startswith('crest:') and q['actual'][2]>=-.0003 for q in off)
 t=rep[name]
 t.update(adjusted=len(off),requestRawGroundEveryStep='FAIL' if t['singleStepAir'] or any(x['rawAir'] for x in t['cases']) else 'PASS',
          footAtRestAll=all(x['atRestGrounded'] for x in t['cases']),
          gameplayAtRestAll=all(not x['atRestGameAir'] and x['atRestAnimation']=='idle' for x in t['cases']))
assert not new['footAtRestAll'] and new['gameplayAtRestAll']
trace=0
for q,r in zip(runs['original'],runs['patched']):
 if q!=r:break
 trace+=1
rep['firstChangedStep']=trace+1
assert trace+1==old['cases'][0]['off']==new['cases'][0]['off']
assert all(runs['original'][trace][k]==runs['patched'][trace][k] for k in ('n','p','actual','stick','ground','contact'))
if '--write' in sys.argv:(here/'crest-summary.json').write_text(json.dumps(rep,indent=2)+'\n')
else:assert read('crest-summary.json')==rep
print('verified two native runs',[(k,[(q['trial'],q['rawAir'],q['gameAir'],q['minimumVertical'],q['atRestGrounded']) for q in rep[k]['cases']]) for k in ('original','patched')])
