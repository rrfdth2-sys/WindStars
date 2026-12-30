"""Verify the sanitized evidence without a game pack, browser, compiler or network."""
import csv,json,math,hashlib,statistics
from pathlib import Path
assert __debug__
here=Path(__file__).resolve().parent
def get(name):return json.loads((here/(name+'.json')).read_bytes())
def sha(path):return hashlib.sha256(path.read_bytes()).hexdigest()
files={}
for line in (here/'SHA256SUMS').read_text().splitlines():
 h,k=line.split('  ')
 assert k not in files and '/'not in k and k!='SHA256SUMS' and sha(here/k)==h,k
 files[k]=h
assert set(files)=={p.name for p in here.iterdir()if p.is_file()and p.name!='SHA256SUMS'}
s=get('source');r=get('results');p=get('provenance');hist=get('history')
assert p['source']=='5e555ce4340155d08b940ce6112091f95efc8b890721011e19605da052fc4d49'
assert [p[k]for k in ('count','pins','flags','entries','assets')]==[861,87,57,101,70]
assert p['reverseExact']and p['duplicateRejected']and p['reapplyExact'] and p['appliedToPrivateCopyOnly']
assert p['patch']==files['candidate.patch']==get('gates')['patch']
assert hist['blob']=='cd821c2d35f0cfe8a7166bff8b4e8e0f3f898f0c'
assert [e['linkedBytes']for e in hist['frames']]==[1236648,0]*3+[2622480]
for e in hist['frames']:
 assert e['released']==e['created']==7 and round(100*e['wallCreateMs']/e['gapMs'],2)==e['wallSharePct']
assert s['rows']==120 and s['steps']==414
assert len(s['events'])==11
e=[x for x in s['events']if x['phase']=='swing']
assert len(e)==6 and all(x['g']['make']==x['g']['drop']==7 and x['u']['make']==0 for x in e)
for k,v in s['swingSampleUs'].items():assert abs(sum(x['sampled'][k]for x in e)-v)<.0011
assert r['verdict']=='HOLD_OFF' and r['browserSlot']['lockBusy'] and r['browserSlot']['browserLaunches']==0
assert not r['browserSlot']['waiting']
rows=list(csv.DictReader((here/'steps.csv').open()))
assert len(rows)==r['rows']==182
assert [int(f['i'])for f in rows]==list(range(182))
assert sum(int(f['n'])for f in rows)==r['fixed']==600
assert r['metres']==float(rows[-1]['path'])==27.53
assert all(0<=int(f['hits'])<=int(f['gNew']) and int(f['skip'])==1560*int(f['hits']) and int(f['roots'])<=int(f['skip']) for f in rows)
assert all(0<=int(f['gFrustum'])<=49 and 0<=int(f['uFrustum'])<=25 and 0<=int(f['gInsideTri'])<=int(f['gDraw']) and 0<=int(f['uInsideTri'])<=int(f['uDraw'])for f in rows)
assert [int(rows[0][k])for k in ('gNew','uNew')]==[49,25]
assert all(f['gNew']==f['gOut'] and f['uNew']==f['uOut']for f in rows[1:])
assert sum(int(f['gBytes'])for f in rows[2:])==33360516
a,b=r['A'],r['B']
assert a['state']==b['state']and a['geometry']==b['geometry']and r['stateAndGeometryVerified']
assert all(a['memory'][k]==b['memory'][k]for k in ('grassBytesPeak','ecoBytesPeak'))
assert a['hot']['ms']['host']['maximum']<b['hot']['ms']['host']['maximum']
assert b['turnCross']['hits']==0 and b['turnCross']['grassNew']==42
assert b['walkCross']['hits']==21 and b['walkCross']['grassNew']==28
assert b['memory']['peak'][0]>a['memory']['peak'][0]
for name,subset in [('cold',rows[:1]),('boundary',rows[1:2]),('hot',rows[2:]),('turnCross',[x for x in rows if x['phase']=='swing'and int(x['gNew'])]),('walkCross',[x for x in rows if x['phase']in('walk','back','forward')and int(x['gNew'])]),('noGrassCross',[x for x in rows[2:]if int(x['gNew'])==0])]:
 for mode in ['A','B']:
  group=r[mode][name]
  assert group['count']==len(subset)
  assert group['grassNew']==sum(int(x['gNew'])for x in subset)
  assert group['hits']==(sum(int(x['hits'])for x in subset)if mode=='B'else 0)
  assert group['worstHostRow']==int(max(subset,key=lambda x:float(x['host_'+mode]))['i'])
  for k,v in group['ms'].items():
   values=sorted(float(x[k+'_'+mode])for x in subset)
   assert min(values)>=0
   for what,num in [('median',statistics.median(values)),('p95',values[math.ceil(.95*len(values))-1]),('maximum',max(values)),('sum',sum(values))]:
    assert abs(v[what]-num/1e3)<=.000501,(name,mode,k,what)
  for k,v in group['grassPhasePct'].items():
   assert abs(v-100*sum(float(x[k+'_'+mode])for x in subset)/sum(float(x['grass_'+mode])for x in subset))<.000501
  for f in subset:
   assert abs(sum(float(f[x+'_'+mode])for x in ('sim','follow','eco','grass'))-float(f['host_'+mode]))<.003
q=b['io']
assert q['hits']==sum(int(f['hits'])for f in rows)
assert q['roots']==sum(int(f['roots'])for f in rows)==28270
assert q['consumed']==12*q['roots'] and q['ioBytes']>=q['consumed']
assert q['req']==q['aborts']+q['done']==101 and q['ready']==55
assert q['flight']==q['wrong']==0
assert q['peak']<=14 and q['bytePeak']<=14*18720 and q['flightPeak']<=4
assert len(q['successfulReadCallbacks'])==q['done'] and min(q['successfulReadCallbacks'])>2
assert r['preparation']['count']==70 and r['preparation']['bytes']==get('correctness')['acceptedRoots']*12
g=get('gates');c=get('correctness');pixels=get('pixels')
assert g['passed']==len(set(g['checks']))==26 and g['typeErrors']==0 and g['oneShot']==14 and g['peakIO']==4
assert c['comparisons']==c['readyPackets']==2*c['tiles']==140 and c['disposing']==280 and c['subsetsChanged']>0
assert len(pixels['rows'])==12 and pixels['msaa']==4 and pixels['depth']==24
assert pixels['size']==[844,390]
for x in pixels['rows']:
 assert 0<x['covered']<=844*390 and x['left']==x['right'] and not x['differentPixels']
 assert x['drawn']==int(rows[x['i']]['gInsideTri'])
assert sum(q['covered']for q in pixels['rows'])==1067034
assert [q['i']for q in pixels['rows']if int(rows[q['i']]['hits'])]==[58,114]
print('Verified',len(files),'hashes, 182 callbacks, 600 steps, 140 geometry pairs, 12 grass pixel pairs, 26 guards. HOLD_OFF.')
