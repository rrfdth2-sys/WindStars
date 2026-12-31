"""Reassemble byte-exact timing records, summarize matched windows, check controls."""
import sys,json,hashlib,csv,io,math,collections
from pathlib import Path
assert __debug__
here=Path(__file__).resolve().parent
load=lambda p:json.loads(p.read_bytes())
sha=lambda raw:hashlib.sha256(raw).hexdigest()
digest=lambda a:sha(json.dumps(a,separators=(',',':'),ensure_ascii=False).encode())
runs=['A1','B','A2']
def emit(p,b):
 assert not any(k in b for k in [b'/workspace/',b'/home/',b'file:///',b'libfile_',b'/.codex/'])
 if p.exists():assert p.read_bytes()==b,p
 else:
  with p.open('xb')as f:f.write(b)
def dump(v):return (json.dumps(v,ensure_ascii=False,indent=1)+'\n').encode()
def pack(src,d):
 sums={}
 for k in runs:
  b=(src/(k+'.json')).read_bytes()
  assert b.count(b',"stamps":')==b.count(b',"builds":')==1
  head,tail=b.split(b',"stamps":')
  times,end=tail.split(b',"builds":')
  emit(d/(k+'.json'),head+b',"builds":'+end)
  emit(d/(k+'-times.json'),times+b'\n')
  sums[k]=sha(b)
 emit(d/'raw-sha256.json',dump(sums))
 for a,b in [('census.json.counts','count-A.json'),('countB.json.counts','count-B.json')]:
  emit(d/b,(src/a).read_bytes())
def read(d,r):
 a=(d/(r+'.json')).read_bytes()
 b=(d/(r+'-times.json')).read_bytes()
 assert b[-1:]==b'\n'
 raw=a.replace(b',"builds":',b',"stamps":'+b[:-1]+b',"builds":')
 assert sha(raw)==load(d/'raw-sha256.json')[r]
 return json.loads(raw)
def stat(seq):
 a=sorted(seq);return [sum(a),a[math.ceil(len(a)*.50)-1],a[math.ceil(len(a)*.95)-1],a[-1]]
def frames(x):return list(range(x[0],x[1]+1))
parts={'warm':frames((1,6)),'landing':frames((21,23)),'surface':frames((7,20)),'depth':frames((24,37)),
 'standing':frames((7,10))+frames((24,27)),'walk':frames((11,17))+frames((28,34)),'release':frames((18,20))+frames((35,37))}
parts['regular']=parts['surface']+parts['depth']
parts['all']=frames((1,37))
def analyze(d):
 data={r:read(d,r) for r in runs}
 ref=data['A1']
 same=lambda x:[[y[k] for k in ['frame','phase','p','state','geom','props','carriers','fresh','q','indices']]for y in x['rows']]
 cn={}
 for key in ['A','B']:
  x=load(d/('count-'+key+'.json'))
  assert x['members']==1464 and len(x['shapes'])==444
  rows={}
  for size in (8,79):
   a=[y for y in x['shapes'] if y['q']==size]
   assert [y['step']for y in a]==list(range(1,223))
   assert len(set(y['key']for y in a))==1
   rows[str(size)]={k:stat([z[k]for z in a])for k in ['q','accept','cb','lookups','sensor','enabled']}
  cn[key]=rows
 for k in ['methods','bodies']:
  assert load(d/'count-A.json')[k]==load(d/'count-B.json')[k]
 assert cn['A']['79']==cn['B']['79']
 assert cn['A']['8']['cb'][1:]==[1562]*3 and cn['B']['8']['cb'][1:]==[450]*3
 assert cn['A']['8']['accept'][0]==cn['B']['8']['accept'][0]==0
 out={'order':runs,'stats':['total','nearest rank P50','nearest rank P95','max'],'timeUnit':'us','census':cn,'runs':{},'comparison':{}}
 seg=ref['seg']
 table=io.StringIO()
 wr=csv.writer(table,lineterminator='\n')
 wr.writerow(['run','window','section','cpuSum','cpu50','cpu95','cpuMax','wallSum','wall50','wall95','wallMax','queries','indexUpdates'])
 for name,x in data.items():
  assert x['runId']==name and x['m']['mode']==name[0]
  assert x['m']['files']==101 and x['m']['fixed']==70 and x['m']['flags']==57
  assert len(x['rows'])==37 and len(x['stamps'])==len(x['steps'])==222 and x['seg']==seg
  assert x['final']['seal']['steps']==223 and x['final']['seal']['buffers']==[True]*2
  assert not x['final']['guard']['fallbacks'] and not x['final']['seal']['fallback'] and not x['final']['regions']['bypass']
  assert x['final']['regions']['restored']==223
  for k in ('fixture','steps','final','first','deck','causes','missing','headers','loaded'):assert x[k]==ref[k],(k,name)
  assert same(x)==same(ref),name
  for k in ['before','after','at']:assert x['jump'][k]==ref['jump'][k]
  assert all(a[2:4]==b[2:4] for a,b in zip(x['stamps'],ref['stamps']))
  assert [b[:3]for b in x['builds']]==[b[:3]for b in ref['builds']]
  def travel(fr):
   p=[y[22:25]for y in x['steps'] if y[0]in fr]
   return round(sum(math.dist(a,b) for a,b in zip(p,p[1:])),5)
  allsteps=x['steps']
  o={'thread':x['version'],'peakKiB':x['peakKiB'],'cpu':x['routeCPU'],'wall':x['routeWall'],
     'simulationSeconds':round(223/60,6),'advancePerWall':round(223e6/60/x['routeWall'],6),'jump':[x['jump']['cpu'],x['jump']['wall']],
     'load':[x['load0'],x['load1']],'state':digest(same(x)),'steps':digest(allsteps),'routeM':[travel(parts['surface']),travel(parts['depth'])],
     'registered':[min(v[2]for v in allsteps),max(v[2]for v in allsteps)],'guardedActive':sorted(set(v[5]for v in allsteps)),
     'stats':{}}
  out['runs'][name]=o
  for label,fr in parts.items():
   s=[a for a,v in zip(x['stamps'],x['steps']) if v[0]in fr]
   r=[a for a in x['rows'] if a['frame']in fr]
   assert len(s)==6*len(r)
   val={'count':len(s),'cpu':stat([a[4]for a in s]),'wall':stat([a[5]for a in s]),'rail':stat([a[0][1] for a in s]),
        'solve':stat([a[0][13]for a in s]),'queries':sum(sum(a[2])for a in s),'indices':sum(sum(a[3])for a in s),
        'callback':stat([a['cpu'] for a in r]),'callbackWall':stat([a['wall'] for a in r]),'gcWall':sum(a['gc'] for a in r)}
   o['stats'][label]=val
   for i,k in enumerate(seg):
    wr.writerow([name,label,k,*stat([v[0][i] for v in s]),*stat([v[1][i] for v in s]),sum(v[2][i] for v in s),sum(v[3][i]for v in s)])
  top=sorted([(v[4],i,v)for i,v in enumerate(x['stamps'])if x['steps'][i][0]in parts['regular']],reverse=True)
  o['worst']=[dict(step=x['steps'][i][1],frame=x['steps'][i][0],cpu=cpu,wall=v[5],rail=v[0][1],solve=v[0][13],plan=v[0][9],indices=sum(v[3]))for cpu,i,v in top[:4]]
 for label in parts:
  a,b,c=[out['runs'][r]['stats'][label]for r in runs]
  assert a['indices']==b['indices']==c['indices'] and a['queries']==b['queries']==c['queries']
  out['comparison'][label]={k:[round(100*(2*y/(x+z)-1),3)for x,y,z in zip(a[k],b[k],c[k])]for k in ['cpu','wall','rail','solve','callback','callbackWall']}
 return dump(out),table.getvalue().encode()
if __name__=='__main__':
 if sys.argv[1:]:
  assert sys.argv[1]=='pack'
  pack(Path(sys.argv[2]),here)
 summary,table=analyze(here)
 for k,b in [('summary.json',summary),('segments.csv',table)]:
  if len(sys.argv)==1:assert (here/k).read_bytes()==b,k
  else:emit(here/k,b)
 print('Verified',sha(summary),sha(table))
