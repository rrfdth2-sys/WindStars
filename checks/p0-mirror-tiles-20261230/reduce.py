"""Reduce private evidence to counts, timings, relative camera motion and digest witnesses."""
from pathlib import Path
import json,sys,csv,math,statistics,hashlib
assert __debug__
root,dest=[Path(k).resolve()for k in sys.argv[1:3]]
def load(path):return json.loads((root/path).read_text())
def write(name,payload):(dest/name).write_text(json.dumps(payload,indent=2,ensure_ascii=False)+'\n')
def digest(v):return hashlib.sha256(json.dumps(v,sort_keys=True,separators=(',',':')).encode()).hexdigest()
def stat(values):
 s=sorted(values)
 return {k:round(v/1000,3)for k,v in dict(sum=sum(s),median=statistics.median(s),p95=s[math.ceil(.95*len(s))-1],maximum=s[-1]).items()}
src,A,B=[load(x+'/raw.json')for x in ('first','a','b')]
assert [q['mode']for q in [src,A,B]]==['source','a','b']
assert src['solved']==414 and len(src['frames'])==120
assert len(A['frames'])==len(B['frames'])==182 and A['inputs']==B['inputs']
assert A['moved']==B['moved']==27.53 and A['solved']==B['solved']==600
assert load('a/camera-private.json')==load('b/camera-private.json')
assert load('a/poses-private.json')==load('b/poses-private.json')
for r in src,A,B:
 assert all(f['solved']==f['n'] and f['geo']['g']['seen']==49 and f['geo']['u']['seen']==25 for f in r['frames'])
 assert sum(f['solved']for f in r['frames'])==r['solved']
for x,y in zip(A['frames'],B['frames']):
 for k in ['i','name','px','stick','n','solved','active','delta','walk','state','geo']:assert x[k]==y[k],(x['i'],k)
 for k in ['g','u']:
  for name in ['make','drop','bytes']:assert x['times'][k][name]==y['times'][k][name]
for x,y in zip(src['frames'],A['frames']):
 for name in ['state','geo','active','delta','walk']:assert x[name]==y[name],(x['i'],name)
def new(f):return f['times']['g']['make']
def swing(f):return f['name']=='swing' and new(f)
def walking(f):return f['name']in('walk','back','forward') and new(f)
def cols(f):return [f['sim'],f['follow'],f['eco'],f['grass'],f['host'],f['hostWall'],f['tileWall']]+[f['times']['g'][k]for k in ['build','copy','attach','release']]
def summarize(r,include):
 rows=[f for f in r['frames']if include(f)]
 keys=['sim','follow','eco','grass','host','hostWall','tileWall','build','copy','attach','release']
 values=list(zip(*(cols(f)for f in rows)))
 us=sum(f['grass']for f in rows)
 return {'count':len(rows),'grassNew':sum(new(f)for f in rows),'hits':sum(f.get('staging',{}).get('hits',0)for f in rows),'worstHostRow':max(rows,key=lambda f:f['host'])['i'],'ms':{k:stat(v)for k,v in zip(keys,values)},'grassPhasePct':{k:round(100*sum(f['times']['g'][k]for f in rows)/us,3)for k in ['build','copy','attach','release']}}
def memory(r):
 a=[f['mem']for f in r['frames']]
 return dict(before=r['startMemory'],peak=list(map(max,zip(*a))),afterGC=r['endMemory'],grassBytesPeak=max(f['geo']['g']['bytes']for f in r['frames']),ecoBytesPeak=max(f['geo']['u']['bytes']for f in r['frames']))
def event(f):
 return {'i':f['i'],'phase':f['name'],'px':f['px'],'delta':f['delta'],'moved':f['walk'],'steps':f['n'],'g':f['times']['g'],'u':f['times']['u'],'sampled':f['times']['s']}
samples={k:round(sum(f['times']['s'][k]for f in src['frames']if swing(f)),3)for k in ('count','hit','height','path','filter','emit')}
write('source.json',{'node':src['node'],'three':src['three'],'inputs':src['inputs'],'rows':120,'moved':src['moved'],'steps':src['solved'],'swingSampleUs':samples,'swing':summarize(src,swing),'events':[event(f)for f in src['frames']if new(f)or f['times']['u']['make']]})
with (dest/'steps.csv').open('w',newline='')as out:
 w=csv.writer(out,lineterminator='\n')
 labels='sim follow eco grass host hostWall tileWall build copy attach release'.split()
 w.writerow('i phase px stick n active dx dy dz path gNew gOut uNew uOut gBytes uBytes gDraw uDraw gFrustum uFrustum gInsideTri uInsideTri'.split()+[k+'_'+tag for tag in ('A','B') for k in labels]+'hits roots skip queue bytes ready flight'.split())
 for x,y in zip(A['frames'],B['frames']):
  g,u=x['times']['g'],x['times']['u'];sc=y['staging']
  sg,su=x['geo']['g'],x['geo']['u']
  w.writerow([x['i'],x['name'],x['px'],x['stick'],x['n'],x['active'],*x['delta'],x['walk'],g['make'],g['drop'],u['make'],u['drop'],g['bytes'],u['bytes'],sg['triangles'],su['triangles'],sg['inside'],su['inside'],sg['visibleTri'],su['visibleTri'],*cols(x),*cols(y),sc['hits'],sc['roots'],sc['hits']*1560,sc['queue'],sc['bytes'],sc['ready'],sc['pending']])
summary={'inputs':A['inputs'],'rows':len(A['frames']),'fixed':A['solved'],'metres':A['moved'],'order':['source','A','B'],'origin':'fresh private CPU host','quality':2,'stateAndGeometryVerified':True,'memoryOrder':['rss','heapUsed','external','arrayBuffers'],'preparation':load('a/bake.json'),'browserSlot':load('slot.json')if (root/'slot.json').exists()else None}
for k,r in [('A',A),('B',B)]:
 s={'state':digest([f['state']for f in r['frames']]),'geometry':digest([f['geo']for f in r['frames']]),'memory':memory(r)}
 for title,include in [('cold',lambda f:f['i']==0),('boundary',lambda f:f['i']==1),('hot',lambda f:f['i']>=2),('turnCross',swing),('walkCross',walking),('noGrassCross',lambda f:f['i']>=2 and not new(f))]:
  s[title]=summarize(r,include)
 summary[k]=s
assert summary['A']['geometry']==summary['B']['geometry'] and summary['A']['state']==summary['B']['state']
ledger={k:v for k,v in B['ledger'].items()if k not in ('late','expired','invalid')}
assert ledger['hits']==sum(f['staging']['hits']for f in B['frames'])
assert ledger['roots']==sum(f['staging']['roots']for f in B['frames'])
assert ledger['req']==len(B['records'])==ledger['done']+ledger['aborts']
assert ledger['ioBytes']==sum(r['bytes']for r in B['records'])
assert ledger['wrong']==ledger['flight']==0
assert ledger['peak']<=14 and ledger['bytePeak']<=14*18720 and ledger['flightPeak']<=4
ledger['successfulReadCallbacks']=[r['end']-r['start']for r in B['records']if r['bytes']]
summary['B']['io']=ledger
summary['verdict']='HOLD_OFF'
write('results.json',summary)
print('rows',summary['rows'],'solves',summary['fixed'])
for k in ('A','B'):
 s=summary[k]
 print(k,'memory MiB',[[round(x/1048576,2)for x in s['memory'][key]]for key in ('before','peak','afterGC')])
 for name in ('cold','boundary','hot','turnCross','walkCross','noGrassCross'):
  g=s[name]
  print(name,g['count'],g['grassNew'],g['hits'],'host',g['ms']['host'],'grass',g['ms']['grass'])
