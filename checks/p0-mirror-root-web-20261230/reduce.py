"""Project the isolated, single-run probe without any resource payloads or spatial keys."""
import csv,hashlib,json,sys
from pathlib import Path
assert __debug__
p,out=map(lambda k:Path(k).resolve(),sys.argv[1:])
assert p!=out
out.mkdir(exist_ok=True,parents=True)
def raw(k):return (p/k).read_bytes()
def sha(k):return hashlib.sha256(raw(k)).hexdigest()
def obj(k):return json.loads(raw(k+'.json'))
def save(k,v):(out/k).write_text(json.dumps(v,indent=2,allow_nan=False)+'\n')
def tsv(k,v):
 with (out/k).open('w',newline='')as f:
  d=csv.DictWriter(f,fieldnames=list(v[0]),lineterminator='\n');d.writeheader();d.writerows(v)
def q(v):return round(v,6)if isinstance(v,float)else v
browser=obj('browser')
assert browser['attempts']==1 and browser['stage']=='security' and browser['records']==[]
assert raw('exit').strip()==b'0' and (p/'attempt').is_dir()
report=dict(interface=obj('audit'),build=obj('build'),web=browser,start=raw('start').decode().strip(),end=raw('end').decode().strip(),
 exit=int(raw('exit')),nonblockingAttempts=1,scriptHash=sha('driver.log'),trueWebTimings='NOT RUN',workload='Isolated Node adapter only',
 status='HOLD_OFF',worker='Node worker_threads. New thread per request.',samples=[],hosts={})
summary=[];events=[];chunk=[]
for target in ('main','transfer'):
 d=obj(target);assert not d['forcedGC']and d['adapterOnly']
 report['hosts'][target]=dict(node=d['node'],sha=sha(target+'.json'),
  start=raw(target+'.start').decode().strip(),end=raw(target+'.end').decode().strip(),
  load1m=[float(v.split()[0])for v in raw(target+'.load').decode().splitlines()])
 for r in d['records']:
  ident=target+'-'+r['phase']
  b=r.pop('baseline');z=r.pop('end');w=r.pop('drained');marks=r.pop('marks');chunks=r.pop('parts')
  for i,v in enumerate(marks):events.append(dict(sample=ident,i=i,**{k:q(t)for k,t in v.items()}))
  for i,v in enumerate(chunks):chunk.append(dict(sample=ident,i=i,**{k:q(t)for k,t in v.items()}))
  assert not r['proof']['after']and not r['proof']['inflight']
  if r['ready']:
   assert r['proof']['digest']==report['interface']['sha'] and r['checks']==56 and r['held']==698880
   assert r['io']['requests']==1 and r['io']['reads']==12 and r['read']==r['io']['fsBytes']==698880
  def delta(k):return max([b[k],z[k]]+[v[k]for v in marks])-b[k]
  def duration(a,c):
   x,y=[next((m['ms']for m in marks if m['tag']==k),None)for k in [a,c]]
   return None if x is None or y is None else q(y-x)
  summary.append(dict(sample=ident,through128Ms=q(r['through128KiB']),readMs=q(r['received']),
    hashMs=q(r.get('workerHashMs',r['mainHashMs'])),parseMs=q(r.get('workerParseMs',r['mainParseMs'])),
    workerOnlineMs=duration('workerStart','online'),workerBackMs=duration('workerStart','transferBack'),
    readyMs=q(r['prepareMs']),outerMs=q(r['timed']['ms']),processCpuMs=q(r['timed']['procMs']),
    mainCpuMs=q(r['timed']['threadMs']),callbackMaxMs=q(r['asyncHook']['maxMs']),pulseMaxMs=q(r['timer']['maxMs']),
    hwmGrowth=delta('hwm'),observedRssGrowth=delta('rss'),observedMainArrayGrowth=delta('arrays'),
    observedMainHeapGrowth=delta('heap'),held=r['held'],after=r['proof']['after'],probeCostMs=q(sum(m['costUs']for m in marks)/1000),
    checkAndCloseMs=q(r['outside']['ms']),checkAndCloseProcMs=q(r['outside']['procMs'])))
  report['samples'].append(dict(sample=ident,**r,baseline=b,end=z,drained=w))
tsv('summary.csv',summary);tsv('events.csv',events);tsv('stream.csv',chunk);save('observed.json',report)
print('Sealed',len(summary),'lightweight checks',len(events),'clock marks',len(chunk),'stream points')
