"""Public checks only. Run from any working directory with the previous sibling audit present."""
import csv,hashlib,json,re
from collections import Counter,defaultdict
from pathlib import Path

assert __debug__
here=Path(__file__).resolve().parent
prev=here.parent/'p0-mobile-passes-20261230'
sha=lambda b:hashlib.sha256(b).hexdigest()
for k,v in [('camera.json','4208784801d7a76281b1c2c2ed4df4151919a638d9d348e8f3901fd3c010d998'),
 ('frames.json','63e02d21546375a52d5087b0cf77f0aa68de37b279bffe714335c3814a257ade'),
 ('owners.csv','7742c4314cf6f973fc1f81bc2da99a7d95941555ae9e055f453ac2d54c54c902')]:
 assert sha((prev/k).read_bytes())==v
cam=json.loads((prev/'camera.json').read_text())
frames={x['n']:x for x in json.loads((prev/'frames.json').read_text())}
def read(name,folder=here):
 with (folder/(name+'.csv')).open() as f:
  return [{k:int(v)if v.isdigit() and k!='color'else v for k,v in r.items()}for r in csv.DictReader(f)]
def total(rows,*keys):
 return tuple(sum(x[k]for x in rows)for k in keys)
def one(rows,key):
 by={q[key]:q for q in rows}
 assert len(by)==len(rows)
 return by
owners=read('owners',prev)
cats=one(read('categories'),'category')
objects=one(read('objects'),'slot')
families=one(read('families'),'family')
assert len(cats)==120 and sorted(objects)==list(range(1,979))
split=defaultdict(list)
for x in read('mixed'):split[x['slot']].append(x)
assert len(split)==9
roles=Counter()
for slot,item in objects.items():
 c=cats[item['category']]
 assert item['units']>0 and item['triangles']>0
 assert ('+' in c['role'])==(slot in split)
 if slot in split:
  assert total(split[slot],'units','triangles')==(item['units'],item['triangles'])
  assert all(x['units']*12==x['triangles'] for x in split[slot])
  assert '+'.join(sorted(x['role'] for x in split[slot]))==c['role']
  for x in split[slot]:roles[x['role']]+=x['units']
 elif c['family']=='track':roles[c['role']]+=item['units']
assert [roles[k]for k in ('rail-head','rail-web','rail-foot','bed-upper','bed-lower','sleeper','plate','bolt','support-foot','support-cap','support-post')]==[2984]*3+[528,528,878,1756,3512,40,20,40]
keys='calls units triangles instanced transparent'.split()
for k,x in cats.items():
 rows=[r for r in objects.values()if r['category']==k]
 assert rows and (len(rows),*total(rows,'units','triangles'),sum(q['units']>1 for q in rows),sum(q['transparent']for q in rows))==tuple(x[j] for j in keys)
for k,x in families.items():
 assert total([r for r in cats.values()if r['family']==k],*keys)==tuple(x[j] for j in keys)
assert total(families.values(),*keys)==total(cats.values(),*keys)==(978,18279,302174,106,4)
assert total([x for x in cats.values()if x['batch']=='long'],*keys)==(10,10,58776,0,0)
views=read('views')
traces=read('traversal')
cross=read('crossing')
anchors=one(read('replay'),'step')
assert list(anchors)==[42,118,148,160,178,184]
assert len(views)==24 and len(cross)==120 and len(traces)==18*18
for n,a in anchors.items():
 assert sha(json.dumps(cam[str(n)],sort_keys=True,separators=(',',':')).encode())==a['cameraSha']
 assert (a['nodes'],a['priorVisible'],a['updateMatrixWorld'])==(9405,9403,18810)
 assert all(re.fullmatch('[a-f0-9]{64}',a[k])for k in ('orderedRailSha','traversalSha'))
 subset=one([r for r in views if r['step']==n],'view')
 assert set(subset)=={'main','mirror','shadow','grade'}
 for v,x in subset.items():
  assert frames[n]['passes'][v]==[x['allDraws'],x['allFaces']]
  groups=[r for r in owners if r['step']==n and r['pass']==v]
  rail=[r for r in groups if r['family']in ('rail','rail-tide','rail-exchange')]
  assert total(rail,'calls','faces')==(x['railDraws'],x['railFaces'])
  assert total(rail,'boxOutCalls','unitBoxOut')==(0,0)
  for family,token in [('forge59','forge'),('returns59','returnPool')]:
   assert total([r for r in groups if r['family']==family],'calls','faces')==(x[token+'Draws'],x[token+'Faces'])
  detail=[r for r in cross if r['step']==n and r['view']==v]
  tree=[r for r in traces if r['step']==n and r['view']==v]
  assert total(tree,'layers','sphere','rejected','railDraws')==(x['layers'],x['sphere'],x['rejected'],x['railDraws'])
  if v!='grade':
   assert len(one(tree,'outerName'))==18 and total(tree,'nodes','meshes','priorHidden')==(9405,9282,2)
   assert all(r['layers']+r['priorHidden']+r['masked']==r['nodes'] and r['sphere']==r['rejected']+r['railDraws']for r in tree)
  assert x['inside']+x['crossing']+x['outside']==x['railFaces'] and x['missedUnits']==0
  if v in ('main','mirror'):
   assert (x['railDraws'],x['units'],x['railFaces'],x['partialUnits'])==(978,18279,302174,10)
   assert len(one(detail,'slot'))==10
   for r in detail:
    obj=objects[r['slot']]
    assert cats[obj['category']]['batch']=='long'
    assert r['faces']==obj['triangles']==r['inside']+r['crossing']+r['outside']
    assert min(r['inside'],r['crossing'],r['outside'])>0
   assert total(detail,'faces','crossing','outside')==(58776,x['crossing'],x['outside'])
  else:assert not detail and not x['railDraws'] and not x['sphere']
assert total(views,'allDraws','allFaces','outside')==(27161,37959635,486563)
assert total([x for x in views if x['step']==184],'allDraws','allFaces','railDraws','railFaces','outside')==(4463,6192368,1956,604348,82654)
print('Verified 978 objects, 120 categories, 9 mixed batches, 24 pass totals, 324 traversal rows and 120 partial draws.')
print('Endpoint: 1956 rail draws, 604348 rail triangles, 82654 outside. Zero entire submitted units outside.')
