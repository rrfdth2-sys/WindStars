"""Offline arithmetic and consistency checks for this one archived probe. Does not open the app or browser."""
from pathlib import Path
import csv,json,hashlib,re
assert __debug__
p=Path(__file__).resolve().parent
def eq(a,b):assert abs(float(a)-float(b))<.000004,(a,b)
def read(n):return (p/n).read_text()
def rows(n):return list(csv.DictReader(read(n+'.csv').splitlines()))
def sub(v,id):return [x for x in v if x['sample']==id]
def digest(b):return hashlib.sha256(b).hexdigest()
files=set()
for line in read('SHA256SUMS').splitlines():
 h,k=line.split('  ');f=p/k
 assert k==f.name and k not in files and f.is_file()and not f.is_symlink()
 assert f.suffix in ('.mjs','.ts','.py','.sh','.md','.csv','.json') and f.stat().st_size<30000
 assert digest(f.read_bytes())==h,k
 files.add(k)
assert files|{'SHA256SUMS'}=={f.name for f in p.iterdir() if f.is_file()}
e=json.loads(read('observed.json'));u=e['interface'];b=e['web']
assert u['candidate']=='fe7479456a8e97e961947caf752cf60c0a7a95b7'and u['base']=='437291b92faa19561ae6b32c5e95fe442f11acd1'
assert u['bytes']==698880 and u['roots']==84272 and u['n']==56
assert u['sha']=='9eebdbdcc081be3344d144dacfedd91f2e75dcd6ed1bebd6db643b32ed91fe5f'
assert u['desktop']['paths']==u['apk']['present']==[False,False] and u['apk']['assets']==u['desktop']['count']==101
assert u['desktop']['unknown']=='abort'and u['apk']['missing']==404
assert e['status']=='HOLD_OFF'and u['gameStarts']==u['modifiedAssets']==0 and not u['released']
assert e['nonblockingAttempts']==b['attempts']==1 and e['exit']==0 and b['stage']=='security'
assert e['trueWebTimings']=='NOT RUN'and b['browser']=='HOLD' and b['records']==[] and b['sandboxRequested']
assert not b.get('verifiedFlags')and not b.get('capabilities')
assert read('once.sh').count('flock -n -E 73 ')==1 and read('web.mjs').count('chromium.launch(')==1
assert 'chromiumSandbox:true'in read('web.mjs')and 'offline:true'in read('web.mjs')
assert 'chromiumSandbox:false'not in read('web.mjs') and 'chromium'not in read('fallback.sh')
assert 'postMessage(raw,[raw.buffer])'in read('probe.ts')and '},[raw.buffer])'in read('assemble.mjs')
assert 'await crypto.subtle.digest' in read('assemble.mjs')and 'worker_threads' in read('diagnose.mjs')
summary=rows('summary');marks=rows('events');stream=rows('stream')
assert len(summary)==len(e['samples'])==6 and len(marks)==194 and len(stream)==51
assert [x['sample']for x in summary]==['main-first','main-second','main-cancel','main-missing','transfer-first','transfer-second']
for row,data in zip(summary,e['samples']):
 key=row['sample'];assert key==data['sample']
 m=sub(marks,key);c=sub(stream,key)
 x,y,z=data['baseline'],data['end'],data['drained'];proof=data['proof'];io=data['io']
 assert [int(t['i'])for t in m]==list(range(len(m))) and all(float(i['ms'])<=float(j['ms'])for i,j in zip(m,m[1:]))
 assert m[0]['tag']=='start'and m[-1]['tag']=='ready'
 assert [int(t['i'])for t in c]==list(range(len(c)))and c[0]['label']=='headers'
 assert sum(int(t['bytes'])for t in m if t['tag']=='pulled')==io['fsBytes']==data['read']==int(c[-1]['n'])
 assert data['chunks']==len(c)-1 and len(c)==len([r for r in m if r['tag']in('headers','chunk')])
 for col,k in [('hwmGrowth','hwm'),('observedRssGrowth','rss'),('observedMainArrayGrowth','arrays'),('observedMainHeapGrowth','heap')]:
  eq(row[col],max([x[k],y[k]]+[int(r[k])for r in m])-x[k])
 for col,factor,k in [('outerMs',1,'ms'),('processCpuMs',1000,'proc'),('mainCpuMs',1000,'thread')]:
  eq(row[col],(y[k]-x[k])/factor);eq(row[col],data['timed'][k if factor==1 else k+'Ms'])
 eq(row['checkAndCloseMs'],z['ms']-y['ms'])
 eq(row['checkAndCloseProcMs'],(z['proc']-y['proc'])/1000)
 eq(row['readyMs'],data['prepareMs']);eq(row['pulseMaxMs'],data['timer']['maxMs'])
 eq(row['callbackMaxMs'],data['asyncHook']['maxMs']);eq(row['probeCostMs'],sum(float(r['costUs'])for r in m)/1000)
 assert data['held']==int(row['held'])and proof['after']==proof['inflight']==int(row['after'])==0
 if data['mode']in ['main','transfer']:
  assert data['ready']and not data['fallBack'] and data['checks']==u['n']
  assert data['held']==proof['bytes']==data['read']==u['bytes']and data['chunks']==11
  assert proof['singleBuffer']and proof['views']==112 and proof['roots']==u['roots'] and proof['digest']==u['sha']
  assert [int(v['n'])for v in c]==[min(i*65536,u['bytes'])for i in range(12)]
  assert io['requests']==io['opened']==io['finished']==1 and io['reads']==12 and io['aborted']==0
  eq(row['through128Ms'],c[2]['ms']);eq(row['readMs'],data['received'])
  assert float(row['through128Ms'])<=float(row['readMs'])<float(row['readyMs'])
  if data['mode']=='transfer':
   assert data['sendDetached']and data['returnDetached'] and data['receivedBack']>=data['sent']>=data['received']
   idx={r['tag']:float(r['ms'])for r in m}
   eq(row['workerOnlineMs'],idx['online']-idx['workerStart'])
   eq(row['workerBackMs'],idx['transferBack']-idx['workerStart'])
   eq(row['hashMs'],data['workerHashMs']);eq(row['parseMs'],data['workerParseMs'])
  else:
   eq(row['hashMs'],data['mainHashMs']);eq(row['parseMs'],data['mainParseMs'])
   assert float(row['readMs'])+float(row['hashMs'])+float(row['parseMs'])<=float(row['readyMs'])
 else:
  assert not data['ready']and data['fallBack']and data['checks']==data['held']==proof['bytes']==0
  if data['mode']=='cancel':
   assert data['reason']=='cancel'and data['read']==65536 and io['aborted']==io['finished']==1
  else:assert data['error']=='response'and io['opened']==0
for i in range(2):
 left=summary[i];right=summary[i+4]
 assert float(left['callbackMaxMs'])>float(right['callbackMaxMs'])
 assert all(float(left[k])<float(right[k])for k in ['processCpuMs','hwmGrowth','readyMs'])
print('Verified',len(files),'files,',len(stream),'stream points,',len(marks),'marks, 4 successful 1-buffer receipts and 2 fallback controls. Browser NOT RUN. HOLD.')
