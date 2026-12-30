"""Public evidence verifier. Uses only the Python standard library and the de-identified records."""
import hashlib,json,csv,math,re
from pathlib import Path
assert __debug__
root=Path(__file__).resolve().parent
def digest(path):return hashlib.sha256(path.read_bytes()).hexdigest()
def obj(s):return json.loads((root/(s+'.json')).read_bytes())
def table(s):
 rows=list(csv.DictReader((root/(s+'.csv')).open()))
 return [{k:(int(v) if v.isdigit()else v)for k,v in r.items()}for r in rows]
files={}
for line in (root/'SHA256SUMS').read_text().splitlines():
 h,name=line.split('  ')
 assert re.fullmatch(r'[A-Za-z0-9._-]+',name)and name not in files
 assert digest(root/name)==h,name
 files[name]=h
assert 'verify.py'in files and all(not f.endswith(('.wsgb','.bin','.apk'))for f in files)
profile=obj('profile');epoch=profile.pop('epoch')
assert hashlib.sha256(json.dumps(profile,sort_keys=True,separators=(',',':')).encode()).hexdigest()==epoch
assert profile['commit']=='437291b92faa19561ae6b32c5e95fe442f11acd1' and profile['assets']==101 and profile['files']==861
assert profile['inputs']['src/nature.ts']=='5ce21918696aca8422e0d498dc2676e6870dda8907fb4727cb5fea0c511c7e86'
assert profile['quality']==[0,1,2,3] and profile['cellMetres']==10 and profile['candidates']==1560
b=obj('bake');v=obj('check');g=obj('state');z=obj('storage');d=obj('decision')
assert files['check.json']=='975a0c547d57d733c3dccd8df0c9907de72b39106db506e198e1bc85a1638865'
assert d['candidateOff']and not any(d[x]for x in ['apkProduced','web','android','coreChanged'])
assert b['version']==epoch and b['header']==160 and b['stride']==32 and b['vertexStride']==28
rows=b['rows'];names=[r['name']for r in rows]
assert names==['cave','bend','surface','plots','bank']
assert sum(r['priorMatch']for r in rows)==4 and b['packageFiles']==15
assert all(g[k]for k in ['reverse','fieldOnly','bankRefresh'])
assert g['guard']==dict(installations=2,reads=0,writes=0)and g['accepted']==6 and not g['missed']
assert g['unchangedLandmarkDraws']==4 and g['restored']==[r['geometry']for r in rows]
for x,y in zip(rows,v['records'],strict=True):
 assert x['name']==y['name']and x['groups']==y['groups']and x['random']==y['rolls']
 assert x['material']==y['material']and x['rootDigest']==y['rootDigest']
 assert y['rawPacketEqual']and y['allModesExact']
 assert 0<=x['flowers']<=x['groups']<=1560 and x['vertices']==12*x['groups']+21*x['flowers']
 assert x['attributes']==28*x['vertices']==d['linkBytes'][x['name']]and x['geometry']==d['sourceHashes'][x['name']]
 assert x['table']==x['groups']*32 and x['raw']==160+x['table']+x['attributes']
 assert 160<x['br']<x['gzip']<x['raw']<=b['ceiling']
c=v['coverage']
assert c['prefixChecks']==c['pairs']*sum((2*q+3)**2 for q in range(4))==34768
assert c['archivedGroups']==3*sum(r['groups']for r in rows)==20463
assert c['randomWords']==sum(r['random']for r in rows)==98404
assert v['attempts']==v['fallbacks']==len(v['errors']['cases'])+1==16
assert v['errors']['indexRejections']==3 and v['errors']['maskOnMissingIndex']==dict(calls=1152,exact=True,recoveryAfterRelease=True)
assert all(item['byteEqual']for item in v['errors']['cases'])
assert [x['mode']for x in v['masks']]==['raw','gzip','br']
events=v['masks'][0]['events']
assert all(dict(x,mode='raw')==v['masks'][0]for x in v['masks'])
assert sum(sum(row['calls'])for row in events)*3==c['callbackEvents']==104769
assert c['callbackEvents']*32==c['maskBytes']
assert sum(len(row['disposed'])for row in events)==v['masks'][0]['matchedOriginalDisposals']==33
assert [row['id']for row in events if row['threw']]==['bad.register','bad.release']
assert all(not row['disposed']for row in events if row['threw'])
s={x['id']:x['stateHash']for x in events}
assert s['enter']==s['bank.release']==s['release.after.build']
assert s['bank.register']==s['build.masked']==s['dynamic.release']!=s['enter']
assert s['bad.register']==s['dynamic.register']==s['overlap.release']
assert s['bad.release']==s['overlap.register']
r=v['masks'][0]['realBank']
assert r['generated']==r['kept']+r['removed']==1560 and r['kept']==133 and r['removed']==1427
assert r['after']*28==d['linkBytes']['bankMasked']==48804 and r['before']==rows[-1]['vertices']
assert z['oldGridCells']==2500 and z['envelope']==z['positiveCells']+z['touchOnly']==2704
assert z['positiveCells']==2500+z['extraPositive'] and z['touchOnly']==2 and z['extraCandidateAABB']==252
assert z['ceilingPerCell']==160+1560*(32+33*28)==b['ceiling']
pr=z['originalArchive'];cave=z['caveWindow']
assert pr['cells']==139 and cave['cells']==49 and cave['raw']==cave['geometry']+32*cave['groups']+160*49==30391784
assert z['referenceAPKBytes']==16317323
prior=root.parent/'p0-mirror-reject-20261230'/'census.json'
if prior.exists():
 assert digest(prior)=='6d476a7b5b1df2d86febc275b66279664029be80b43276aaca3ed506e7cb1142'
 old=json.loads(prior.read_bytes())['rows']
 assert len(old)==139 and pr['geometry']==sum(v['bytes']for v in old)and pr['groups']==sum(v['accepted']for v in old)
 assert len({r['data']for r in old}&{r['geometry']for r in rows})==4
known=pr['geometry']+pr['groups']*32+pr['cells']*160+rows[-1]['raw']
N=z['envelope']
for mode,y in z['methods'].items():
 vals=[r[mode]for r in rows]
 assert y['measured']==sum(vals)and y['minSample']==min(vals)and y['maxSample']==max(vals)
 assert y['knownBytes']==(known if mode=='raw'else sum(vals))
 assert y['upperKnownBytes']==known-sum(r['raw']for r in rows)+sum(vals)
 assert y['inventoryLower']==y['knownBytes']+160*(N-y['knownCells'])
 assert y['inventoryUpper']==y['upperKnownBytes']+(N-140)*b['ceiling']
 assert y['indexUpper']-y['indexLower']==4*N
 assert y['sampleScenario']==[N*min(vals),N*max(vals)]
 assert y['oneWindowScenario']==[49*min(vals),49*max(vals)]
items=table('samples');groups=table('rounds');mem=table('memory');clocks=table('clocks');processes=table('processes');metrics=table('metrics')
assert len(items)==d['rows']==400 and len(groups)==d['rounds']==80 and len(mem)==176 and len(clocks)==d['clockPairs']==808
def label(r):return r['method']+'-'+str(r['run'])
assert [label(x)for x in processes]==d['order']
for p in processes:
 part=lambda a:[x for x in a if label(x)==label(p)]
 frames=part(groups);m=part(mem)
 assert len(part(items))==50 and len(frames)==10 and len(m)==22 and len(part(clocks))==101
 assert not p['misses']and p['hits']==(0 if p['method']=='original'else 50)
 for k in ['rss','hwm','heap','external','arrays']:
  assert p[k+'Start']==m[0][k] and p[k+'Peak']==max(s[k]for s in m)
  assert p[k+'Delta']==p[k+'Peak']-p[k+'Start']
 for k in ['switches','major','minor']:assert p[k]==m[-1][k]-m[0][k]
 assert sum(t['gcEvents']for t in frames)==p['gcEvents']
 assert sum(t['gcWall']for t in frames)==p['gcOverlap']
 for turn,f in enumerate(frames):
  assert f['turn']==turn and f['repeat']==turn//2 and f['condition']==('bank'if(turn+p['run'])%2==0 else 'plain')
  xs=[x for x in part(items) if x['turn']==turn]
  order=names[turn//2:]+names[:turn//2]
  assert [x['cell']for x in xs]==(order if p['run']==1 else order[::-1])
  assert sum(x['vertices']for x in xs)*28==f['bytes']==(2611728 if f['condition']=='plain'else 2068164)
  for x in xs:
   key='bankMasked'if x['cell']=='bank'and f['condition']=='bank'else x['cell']
   assert x['geometry']==key and x['vertices']*28==d['linkBytes'][key]and x['repeat']==f['repeat']and x['condition']==f['condition']
   for short,cap in [('cpu','Cpu'),('wall','Wall')]:
    costs=[x[s+cap]for s in ('io','decode','attach')]
    if p['method']=='original':assert costs==['','','']
    else:assert abs(sum(costs)-x[short])<=2 and min(costs)>0
  for k in ['cpu','wall']:assert sum(x[k]for x in xs)<=f[k]+5
def pair(r):return (r['run'],r['turn'])
native={pair(r):r for r in groups if r['method']=='original'}
for mode,win in d['pairedWarm'].items():
 subset=[r for r in groups if r['method']==mode and r['repeat']]
 assert len(subset)==win['n']==16
 for k in ['cpu','wall']:assert win[k+'Wins']==sum(r[k]<native[pair(r)][k]for r in subset)
assert [d['pairedWarm'][m]['cpuWins']for m in ['raw','gzip','br']]==[16,14,14]
for m in metrics:
 data=groups if m['scope']=='five'else items
 data=[x for x in data if x['method']==m['method']and(m['scope']!='bankOnly'or x['geometry']=='bankMasked')]
 def use(r):
  return {'first':r['turn']==0,'firstPerCondition':not r['repeat'],'warm':r['repeat']>0,
          'warmWithBank':r['repeat']>0 and r['condition']=='bank','warmPlain':r['repeat']>0 and r['condition']=='plain'}[m['cohort']]
 x=sorted(t[m['ns']]for t in data if use(t));n=len(x)
 assert n==m['n']and m['total']==sum(x)and x[-1]==m['maximum']and x[(n-1)//2]==m['p50']and x[(95*n+99)//100-1]==m['p95']
print('PASS',len(files),'files, 5 cells, 3 codecs, 34768 prefixes, 16 fallbacks, 400 samples, 80 groups,',len(metrics),'statistics. Full-map HOLD.')
