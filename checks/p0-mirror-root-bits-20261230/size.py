"""Cost the pinned, closed-contact grid from the old exact contour count. No extra map baking."""
from pathlib import Path
import hashlib,sys,json
assert __debug__
p,prior,old,out=map(lambda f:Path(f).resolve(),sys.argv[1:])
def load(file,expected=None):
 data=file.read_bytes()
 if expected:assert hashlib.sha256(data).hexdigest()==expected
 return json.loads(data)
base=load(old/'storage.json','13706a9b947efbfcce6ab795adf7801e873345c4abfe7de46a2a70bae4dd3ccc')
earlier=load(prior/'private.json','bcbaf47b1df2b317092c29c57eef9bca1c29aef55ebad73e19f073fad42562ef')
census=load(prior/'census.json','6d476a7b5b1df2d86febc275b66279664029be80b43276aaca3ed506e7cb1142')
ledger=load(p/'bake.json')
ctx=load(p/'private.json')
rows=ledger['rows']
priorMap={k:r['accepted']for k,r in zip(earlier['keys'],census['rows'])}
assert len(priorMap)==139 and sum(priorMap.values())==base['originalArchive']['groups']==198617
assert base['envelope']==2704 and base['touchOnly']==2
oldSeen=[];newSeen=[]
for loc,r in zip(ctx['keys'],rows):
 key=','.join(map(str,loc))
 if key in priorMap:
  assert priorMap[key]==r['accepted'];oldSeen.append(r['id'])
 else:
  # Seven actual turn cells inside the original square plus one S4 key already in the previous inventory.
  assert r['role']=='bank' or r['role']=='turn'and all(max(abs(x*10),abs((x+1)*10))<248 for x in loc)
  priorMap[key]=r['accepted'];newSeen.append(r['id'])
known=len(priorMap);counts=sum(priorMap.values())
assert known==147 and counts==211097
fixed=ledger['head']+ledger['pinBytes']
minimum=ledger['slot']+ledger['block']
maximum=ledger['slot']+ledger['maxPacket']
def cost(keys):
 return dict(ids=keys,roots=sum(rows[i]['accepted']for i in keys),
   raw=sum(rows[i]['expanded']for i in keys),body=sum(rows[i]['packet']for i in keys),
   singlePack=fixed+sum(ledger['slot']+rows[i]['packet']for i in keys))
def bound(n):
 assert n>=known
 base=fixed+minimum*n+8*counts
 return dict(cells=n,low=base,high=base+(n-known)*8*1560)
groups={'five':cost([r['id']for r in rows if r['role']not in ('arrival','turn')]),
 'arrival':cost(list(range(49))),'turnIn':cost(list(range(49,56))),
 'returnIn':cost([i for i in range(49)if i%7==6]),'wholeSample':cost(list(range(60)))}
assert groups['arrival']['raw']==base['caveWindow']['raw']==30391784
assert groups['five']['raw']==base['methods']['raw']['measured']
assert groups['wholeSample']['singlePack']==(p/'roots.bin').stat().st_size+(p/'pin').stat().st_size
report=dict(fixed=fixed,minimumPerCell=minimum,maximumPerCell=maximum,groups=groups,
  existingCells=139,existingRoots=198617,additionalIds=newSeen,existingIdsInSample=oldSeen,
  known=known,knownAccepted=counts,oldSquare=base['oldGridCells'],exteriorPositive=base['extraPositive'],
  contacts=base['touchOnly'],envelope=bound(base['envelope']),
  includingHalo={k:bound(n)for k,n in base['reachIncludingEmptyHalo'].items()},
  model='One uncompressed pack, 32-byte trusted pin, 64-byte header and a 48-byte entry per cell. Unknown cells have 0 to 1560 accepts. No all-map build or APK size prediction.')
(out/'storage.json').write_text(json.dumps(report,indent=2)+'\n')
print('sealed inventory',report['envelope'],'measured 60',groups['wholeSample']['singlePack'])
