"""Compare the prior production census to the new PP.step trace without shipping any geometry."""
from pathlib import Path
import hashlib,sys,json,csv,lzma
from collections import Counter
if not __debug__:raise RuntimeError('enable assertions')
here=Path(__file__).resolve().parent
old=here.parent/'p0-878-active-census-20270101'
private=Path(sys.argv[1])
load=lambda p:json.loads(p.read_bytes())
digest=lambda a:hashlib.sha256(json.dumps(a,separators=(',',':')).encode()).hexdigest()
leader=old/'pair-leaders.csv'
assert hashlib.sha256(leader.read_bytes()).hexdigest()=='b9bc6409d8c954513633b6ce68d47ad8aeb7f793f9d6a9540e55c29d82e7390f'
pool=list(csv.DictReader(leader.open()))
bind={r['binding']:r['source876']for r in csv.DictReader((old/'bindings.csv').open())}
trace=load(here/'raw-steps.json');changes={e['step']:e for e in trace['records']}
prior=load(old/'route.json')
result=[];last=None;lastRoles={}
for s in prior['result']['snapshots']:
 name=s['site'];path=private/(name+'.json')
 data=path.read_bytes() if path.is_file()else lzma.decompress(path.with_suffix('.json.xz').read_bytes())
 assert hashlib.sha256(data).hexdigest()==s['ledger']
 snap=json.loads(data)
 cohort={int(x['creationOrdinal']) for x in pool if x['site']==name}
 assert len(cohort)==15
 rows={o['id']:o for o in snap['rows']}
 meshKey=digest(sorted([i,rows[i]['mesh']]for i in cohort))
 assert [meshKey,meshKey]==trace['signatures']
 edge=set();both=Counter();risk=[];peers={};inc=Counter()
 for a,b,n,h,imp in snap['pairs']:
  if a not in cohort and b not in cohort:continue
  assert not n and not h and not imp
  edge.add(a*65536+b)
  for j in (a,b):
   if j in cohort:inc[j]+=1
   assert rows[j]['tags'][2]==15 and rows[j]['tags'][5]==0
  i,j=(a,b) if a in cohort else (b,a)
  z=rows[j]
  peers[a*65536+b]=bind[z.get('via',z['loc'])]
  both[z['motion']]+=1
  if z['motion']=='dynamic':
   assert z['loc']=='index:createCollider:8'and i==293
   risk.append([i,j])
 mark=changes[s['step']]
 assert digest(sorted(edge))==mark['digest']
 assert digest(sorted(risk))==mark['eligibleDigest']
 assert inc=={int(x['creationOrdinal']):int(x['incident'])for x in pool if x['site']==name}
 t=trace['trace'][s['step']-1]
 assert len(edge)==t['edges'] and all(t[k]==both[k]for k in ['fixed','kinematic','dynamic'])
 entry=dict(site=name,step=s['step'],ledger=s['ledger'],meshKey=meshKey,edgeHash=mark['digest'],eligibleHash=mark['eligibleDigest'],
  motion=dict(both),eligibleOn293=len(risk),incident15=sum(inc.values()),unique=len(edge))
 if last is not None:
  gone=last-edge;born=edge-last
  if gone or born:
   assert changed==42 and s['step']==55
   assert sorted(gone)==changes[49]['gone'] and sorted(born)==changes[49]['born']
  entry.update(removedPriorBindings=dict(Counter(lastRoles[i]for i in gone)),addedPriorBindings=dict(Counter(peers[i]for i in born)))
 last=edge;lastRoles=peers;changed=s['step'];result.append(entry)
print(json.dumps(result,indent=1))
