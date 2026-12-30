"""Standalone arithmetic, provenance and fail-closed checks. No game, GPU or assets needed."""
import hashlib,json,csv,math,statistics,collections
from pathlib import Path
assert __debug__
here=Path(__file__).resolve().parent
read=lambda k:json.loads((here/k).read_bytes())
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
table=lambda k:list(csv.DictReader((here/k).open()))
def q(v,t):return sorted(v)[math.ceil(len(v)*t)-1]
manifest={line[66:]:line[:64] for line in (here/'SHA256SUMS').read_text().splitlines()}
for p,digest in manifest.items():
 assert '/' not in p and '..' not in p and sha(here/p)==digest,p
for name in ['replay.py','reduce.py','verify.py','prepare.py','pair.mjs.in','lists.mjs.in','walk.mjs.in','observe.js.in','tree.ts','once.sh','frames.json','paired.json','guards.json','identity.json','web.json','owners.csv','space.csv','camera.json','bands.csv','flower.csv','original-delta.csv','original-frames.json','original-guards.json','original-paired.json','README.zh-CN.md','receipt.json','web.log']:assert name in manifest,name
identity=read("identity.json")
assert identity["release"]==[861,"5e555ce4340155d08b940ce6112091f95efc8b890721011e19605da052fc4d49"]
assert identity["four"]==[873,"ec905e4bd494b73227e3715ccc31a2b69407de22d7adc099795fbf03ed393bd8"]
assert len(identity["delta"])==15
for k in identity["delta"]:assert k.startswith('src/preview/m04-tour/') or k in ('tools/m04-69.mjs','src/preview/m04-d/ridge.ts')
sel=(42,118,148,160,178,184)
def check(prefix):
 frames={r['n']:r for r in read(prefix+'frames.json')}
 assert list(frames)==[42,48]+list(range(52,185,6))
 a=frames[184]
 for n,f in frames.items():
  assert f['ground'] and f['dev']==0 and f['p']==f['ref']['p'] and f['pose']==.115
  for j,z in enumerate(('calls','triangles')):assert sum(p[j] for p in f['passes'].values())==f['counts'][z]
  assert all(x['tested']>=x['rejected']>=0 for x in f['cull'].values())
  assert f['passes']['grade']==[1,2]
 pair=read(prefix+'paired.json')
 assert pair['base']==198 and pair['instances']==1062
 assert len(pair['results'])==12
 counts=[]
 for n in sel:
  f=frames[n]
  mirror,main=[r for r in pair['results'] if r['n']==n]
  assert (mirror['lane'],main['lane'])==('mirror','main')
  assert mirror['shadow']==0 and main['shadow']==f['passes']['shadow'][0]
  for r in [mirror,main]:
   assert r['aCalls']==f['passes'][r['lane']][0]+r['shadow']
   assert r['aCalls']>=r['bCalls']>=r['unchanged']>=r['shadow']
   assert r['restored'] and r['all']>r['hits']>0 and r['minGap']>.085
   assert r['removed']==r['source']-r['target']>0
   assert len(r['detail'])==64
  calls=sum(r['aCalls']-r['bCalls'] for r in [mirror,main])
  faces=sum(r['removed'] for r in [mirror,main])
  delta=sum(r['bytes'][1]-r['bytes'][0] for r in [mirror,main])
  counts.append([n,calls,faces,delta])
 assert counts[-1]==[184,10,337564,12040]
 guards=read(prefix+'guards.json')
 assert len(guards['guards'])==16 and guards['abortRestored'] and guards['negative']
 assert guards['detached'][0]>guards['detached'][1]>0
 assert len(guards['sweeps'])==8 and guards['sweeps'][0]==guards['sweeps'][-1]
 assert guards['lod']==[[105.9,1,0],[106.1,0,1]]*2
 assert ''.join(g['leg']for g in guards['timings'])=='ABBA'
 for leg in 'AB':
  for col,label in enumerate(['wall','threadCPU']):
   raw=[v[col]/g['block'] for g in guards['timings'] if g['leg']==leg for v in g['us']]
   assert len(raw)==48
   print(prefix,leg,label,'us/pair (mean, p50, p95)',*[round(v,3) for v in (statistics.mean(raw),q(raw,.50),q(raw,.95))])
 print(prefix,'saved calls, triangles and added transfer bytes',counts)
 return frames,pair
four,pair=check('')
old,prior=check('original-')
assert four[184]['ref']==dict(p=[.000533534272108227,14.104977264404297,106.88037109375],calls=4460,triangles=6192380)
assert four[184]['counts']['calls']==4463 and four[184]['counts']['triangles']==6192368
assert len(read('camera.json'))==6
assert sum(x['removed'] for x in pair['results'])==2097482
assert sum(x['aCalls']-x['bCalls'] for x in pair['results'])==66
assert sum(four[x]['counts']['triangles']for x in sel)==37959635
assert sum(four[x]['counts']['calls']for x in sel)==27161
for n in sel:
 f=four[n]
 assert read('camera.json')[str(n)]['main']['eye']==f['eye']
 owners=[x for x in table('owners.csv') if int(x['step'])==n]
 for lane,total in f['passes'].items():
  rows=[x for x in owners if x['pass']==lane]
  assert [sum(int(x[k])for x in rows)for k in ('calls','faces')]==total
  if n==184:
   for rows in [[x for x in table('space.csv') if x['pass']==lane]]+([] if lane=='grade' else [
       [x for x in table('bands.csv') if x['pass']==lane and x['axis']==attr]
       for attr in ('layer','range','zero','sourceMaterial','object','frustumFlag','primitive')]):
    assert [sum(int(x[k])for x in rows)for k in ('calls','faces')]==total
 for r in [r for r in pair['results'] if r['n']==n]:
  item,=[x for x in owners if x['pass']==r['lane'] and x['family']=='CommonTree_5']
  assert int(item['faces'])==r['source'] and int(item['unitBoxOutFaces'])==r['removed']
  assert int(item['testedUnits'])==r['all']
 cuts=[r for r in table('flower.csv')if int(r['step'])==n]
 assert len(cuts)==3 and sum(int(x['faces'])for x in cuts)==5564 and all(r['pass']=='main' for r in cuts)

for n,f in four.items():
 ref=old[n]
 assert f['p']==ref['p'] and f['eye']==ref['eye'] and f['fov']==ref['fov']
 assert all(f['passes'][p]==ref['passes'][p] for p in ['grade','shadow','mirror'])
 assert f['counts']['calls']-ref['counts']['calls']==3
 assert f['counts']['triangles']-ref['counts']['triangles']==5564
assert pair['seed']==prior['seed'] and pair['uploads']==prior['uploads']==[26880,450028]
for a,b in zip(pair['results'],prior['results']):
 for k in ['n','lane','shadow','source','target','removed','all','hits','minGap','bytes','detail']:
  assert a[k]==b[k]
 assert a['aCalls']-b['aCalls']==a['bCalls']-b['bCalls']==(3 if a['lane']=='main' else 0)
delta=table('original-delta.csv')
assert [(int(r['step']),r['pass'],r['family'],r['releaseCalls'],r['releaseFaces'],r['fourCalls'],r['fourFaces']) for r in delta]==[(n,'main','bower','0','0','3','5564')for n in sel]
assert sum(r['all']-r['hits']for r in pair['results'])==1322
print('route agreement',len(four),'points. Max call/triangle deviation from historical Web',
      max(abs(x['counts']['calls']-x['ref']['calls'])for x in four.values()),
      max(abs(x['counts']['triangles']-x['ref']['triangles'])for x in four.values()))
receipt=read('receipt.json')
assert receipt['exit']==124 and len(receipt['utc'])==2
assert receipt['entry']['release']['pins']==87 and receipt['entry']['four']['pins']==99
for k in ['transformed','main','trial']:assert receipt['entry']['release'][k]==receipt['entry']['four'][k]
w=read('web.json')
assert w['manifest']=='5f0af37a578a319171bc7a455ab38154b28ad043f61f6c61ea5f0ef3ad197011'
assert sha(here/'web.json')=='0ad3a76a19defee483c0be533ec08027caca3afa592944a6312e70d4d0b6537a'
assert w['fresh'] and w['closed'] and not w['errors']
assert w['status']=='HOLD' and w['failure']['reason']=='pair timeout' and 'pair timeout' in (here/'web.log').read_text()
assert len(w['events'])==10 and all(a['trusted'] for a in w['events'])
assert [a['key']for a in w['events']if a['type']=='keyup']==['KeyM','KeyW']
assert len(w['path'])==24 and all(x['ground'] and x['locked'] and x['buffers']==[1,1] and not any([x['busy'],x['lost'],x['auto'],x['fallback'],x['bypass']]) and x['quality']==2 and x['canvas']==[800,450] for x in w['path'])
assert w['path'][-1]['steps']==175 and w['path'][-1]['renderer']==dict(calls=4459,triangles=6201392)
assert [x['k']for x in w['pair']]==['anchor']
a=w['pair'][0]['x']
assert a['n']==181 and a['release']==169 and a['ground'] and a['quality']==2 and not a['adaptive']
assert math.dist(a['p'],four[184]['p'])<.001
print('Web walk observed. No returned A/B/A pass or pixel comparison. HOLD, uninstalled.')
