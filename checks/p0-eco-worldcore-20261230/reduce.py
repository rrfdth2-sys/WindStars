"""Reduce private samples. Compare the actual byte streams before reporting any matches."""
import sys,os,json,statistics,hashlib,math,re
from pathlib import Path
if not __debug__:raise RuntimeError('assertions required')
os.umask(0o077)
here=Path(__file__).resolve().parent
work,stock,variant,out=[Path(p).resolve() for p in sys.argv[1:]]
out.mkdir(parents=True,exist_ok=True)
loads=lambda f:json.loads(f.read_bytes())
sha=lambda b:hashlib.sha256(b).hexdigest()
pin=lambda f:sha(f.read_bytes())
small=lambda o:json.dumps(o,sort_keys=True,separators=(',',':')).encode()
def save(k,data): (out/k).write_bytes(small(data)+b'\n')
def tree(root):
 h=hashlib.sha256()
 files={p.relative_to(root).as_posix():p for p in root.rglob('*')if p.is_file()and 'node_modules'not in p.relative_to(root).parts}
 for k,v in sorted(files.items()):h.update(k.encode()+b'\0'+v.read_bytes()+b'\0')
 assert len(files)==861
 return h.hexdigest()
def events(d):
 marks=[];window=None;items=[]
 for ln in (d/'trace.log').read_text().splitlines():
  if ln.startswith('WS_ECO_'):
   phase,n=ln[7:].split('_')
   marks.append([int(n),phase])
   window=None if phase=='end'else (int(n),phase)
  if not window or ' gc='not in ln:continue
  parts=dict(re.findall(r'(\w+)=([^ ]+)',ln))
  items.append([*window,parts['gc'],float(parts['pause']),int(parts['start_object_size']),int(parts['end_object_size']),int(parts['end_memory_size'])])
 assert marks==[[n,kind]for n in range(18)for kind in ['start','in','out','end']]
 return items
def field_view(data):
 keys=('rss','heapUsed','external','arrayBuffers','maxRSS')
 return [data[k]for k in keys]
def samples(trace,first,last):
 v=[rss for t,rss,_ in trace if first<=t<=last]
 return [len(v),max(v,default=None)]
def radius(cam):
 x,z=math.floor(cam[0]/16),math.floor(cam[2]/16)
 return [str(i)+','+str(j)for i in range(x-2,x+3) for j in range(z-2,z+3)]
labels=['A1','B','A2']
trees={'A1':tree(stock),'B':tree(variant)}
trees['A2']=trees['A1']
def reduce(label):
 d=work/label
 source=loads(d/'run-config.json')
 assert source['root']==trees[label] and source['label']==label
 status=loads(d/'status.json')
 assert status['code']==0 and status['stop']==None
 raw=loads(d/'raw.json');s=raw['summary']
 assert s['cfg']['mode']=='A' and s['quality']==2 and s['step']==1/60 and not s['adaptive']
 assert all(s[k]for k in ['origin','dest','layer','grounded','capsule']) and not s['mount'] and not s['saved']
 assert s['paused']==9 and s['total']==7784 and s['ordinary']=='interrupted'and s['deltaHistory']==1
 assert s['confirm']['steps']==1 and len(s['traceTail'])==1
 assert s['labels'][7]=='eco'
 ins=loads(d/'inspection.json')
 trace=loads(d/'rss.json');gc=events(d)
 assert len(trace)==status['samples']>0 and len(ins['windows'])==len(raw['rows'])==18
 assert len(ins['mem'])==72
 geom=(d/'geometry.bin').read_bytes()
 assert ins['head']==len(geom)
 cursor=0
 for i,item in enumerate(ins['segments']):
  assert item['offset']==cursor and i==item['id']
  assert [v[0]for v in item['fields']]==['position','shade','softness','index']
  assert bool(item['cut'])==bool(item['overlap'])
  size=sum(v[5]for v in item['fields'])
  item['bytes']=size;item['digest']=sha(geom[cursor:cursor+size]);cursor+=size
 assert cursor==len(geom)
 frames=[];prev=[];rssLines=['frame,offsetNs,rssKiB']
 for i,(row,window)in enumerate(zip(raw['rows'],ins['windows'])):
  assert row['solves']==row['count'] and row['pins'] and not row['fallback']
  assert i==window['n'];m=ins['mem'][4*i:4*i+4]
  assert [[j['n'],j['phase']]for j in m]==[[i,k]for k in ['start','in','out','end']]
  active=[ins['segments'][j] for j in window['order']]
  actual=[j['key']for j in active]
  new=[ins['segments'][j]['key']for j in window['newIds']]
  keys=radius(row['cam'])
  assert sorted(actual)==sorted(keys) and len(set(actual))==25
  assert sorted(new)==sorted(k for k in keys if k not in prev)
  prev=keys
  begin=row['beginUs'];finish=begin+row['wallUs']
  toNs=lambda us,p:round(p['mono']+1000*(us-p['now']))
  c0,c1=toNs(begin,m[0]),toNs(finish,m[3])
  e0,e1=toNs(row['wall'][6],m[1]),toNs(row['wall'][7],m[2])
  assert c0<e0<e1<c1
  cb=samples(trace,c0,c1)
  eco=samples(trace,e0,e1)
  rssLines.extend(f'{i},{t-c0},{rss}'for t,rss,_ in trace if c0<=t<=c1)
  point=lambda key:round(1000*(row[key][7]-row[key][6]))
  assert all(m[k]['now']<=m[k+1]['now'] for k in range(3))
  assert m[0]['now']<begin<row['wall'][6]<row['wall'][7]<finish<m[3]['now']
  probeCost=(row['wall'][6]-m[1]['now'])+(m[2]['now']-row['wall'][7])
  high=lambda values: max([a['rss']for a in values])
  peak=lambda a,b:max(high(a),(b[1]or 0)*1024)
  mem=dict(callbackSpanNs=c1-c0,ecoIntervalNs=[e0-c0,e1-c0],fences=[field_view(q)for q in m],callbackSamples=cb,ecoSamples=eco,
   observedCallbackPeak=peak(m,cb),observedEcoPeak=peak(m[1:3],eco))
  f=dict(i=i,gapUs=round(row['gap']*1000),dtUs=round(row['dt']*1e6),
   ecoNs=point('wall'),ecoCpuNs=point('thread'),callbackNs=round(row['wallUs']*1000),callbackCpuNs=round(row['threadUs']*1000),
   actor=sha(small(row['actor']))[:16],simSeconds=round(row['simTime'],8),
   xzCell=[math.floor(row['cam'][j]/16)for j in [0,2]],newKeys=new,grid=window['order'],
   reserveCalls=window['reserveCalls'],reserveHits=window['reserveHits'],maskCount=window['maskCount'],masks=window['boundsHash'],
   bytes=sum(q['bytes']for q in active),vertices=sum(q['fields'][0][3]for q in active),indices=sum(q['fields'][3][3]for q in active),
   auditUs=round(window['auditUs'],3),inFenceToStartPlusEndToOutUs=round(probeCost,3),memory=mem)
  f.update({k:row[k]for k in ['count','solves','step0','step1','queries','updates','active','registered','pins','fallback','grounded']})
  frames.append(f)
 assert s['traceTail'][0]['owner']==frames[-1]['step1']
 s={k:v for k,v in s.items()if k not in ['cal','labels','cfg']}
 s['confirm']={k:round(v,3)for k,v in s['confirm'].items()}
 hashes={k:pin(d/k)for k in ['measured.mjs','menu.mjs','raw.json','inspection.json','rss.json','geometry.bin','trace.log']}
 data=dict(label=label,source=source,budget=loads(d/'budget.json'),status=status,hashes=hashes,menu=s,
  runtimeObservers=ins['edits'],shader=ins['shader'],cells=ins['segments'],frames=frames,naturalGC=gc,
  minSampleGapUs=min((y[0]-x[0])//1000 for x,y in zip(trace,trace[1:])),
  medianSampleGapUs=round(statistics.median([(y[0]-x[0])/1000 for x,y in zip(trace,trace[1:])]),3),
  maxSampleGapUs=max((y[0]-x[0])//1000 for x,y in zip(trace,trace[1:])))
 (out/('rss-'+label+'.csv')).write_text('\n'.join(rssLines)+'\n')
 save(label+'.json',data)
 return data,geom
runs={};binary={}
for k in labels:runs[k],binary[k]=reduce(k)
comparison={'labels':labels,'source':'437291b92faa19561ae6b32c5e95fe442f11acd1','candidate':'c4791946a10eaebb098d7aa89183cf081d9ccff2','origin':'98efdce2f919efcc510d4defdb2b4760e87705eb'}
comparison['equalStream']=binary['A1']==binary['B']==binary['A2']
comparison['perKey']=[]
for label in ('B','A2'):
 ref={};diff=[]
 for k in ['A1',label]:
  ref[k]={}
  for q in runs[k]['cells']:
   lo=q['offset'];a=[]
   for field in q['fields']:
    a.append(binary[k][lo:lo+field[-1]])
    lo+=field[-1]
   ref[k][(q['n'],q['key'])]=a
 keys=ref['A1'].keys()&ref[label].keys()
 for key in sorted(keys):
  if ref['A1'][key]!=ref[label][key]:diff.append(key)
 comparison['perKey'].append(dict(against=label,commonCells=len(keys),different=diff,equalBuffers=sum(u==v for key in keys for u,v in zip(ref['A1'][key],ref[label][key]))))
save('comparison.json',comparison)
print(comparison,flush=True)
