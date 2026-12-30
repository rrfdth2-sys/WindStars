"""Recompute the comparison from public counters and manifests only, never start the world."""
import json,math,statistics,hashlib,sys
from pathlib import Path
if not __debug__:raise RuntimeError("assertions required")
here=Path(__file__).resolve().parent
def read(name):return json.loads((here/(name+'.json')).read_bytes())
def same(seq):
 assert seq and all(x==seq[0]for x in seq)
 return seq[0]
def ms(n):return round(n/1e6,6)
def mib(n):return round(n/1048576,4)
def stats(values):
 v=sorted(values)
 return dict(n=len(v),medianMs=ms(statistics.median(v)),p95Ms=ms(v[math.ceil(.95*len(v))-1]),maxMs=ms(v[-1]))
def digest(data):return hashlib.sha256(data).hexdigest()
labels=['A1','B','A2']
comparison=read('comparison')
assert comparison['source']=='437291b92faa19561ae6b32c5e95fe442f11acd1'
assert comparison['candidate']=='c4791946a10eaebb098d7aa89183cf081d9ccff2'
assert comparison['origin']=='98efdce2f919efcc510d4defdb2b4760e87705eb'
assert comparison['equalStream'] and comparison['labels']==labels
assert [t['against']for t in comparison['perKey']]==labels[1:]
for t in comparison['perKey']:assert t['commonCells']==55 and t['equalBuffers']==220 and not t['different']
runs=[read(k)for k in labels]
common=same([d['cells']for d in runs])
shader=same([d['shader']for d in runs])
assert shader['uniforms']==['day','gust','time'] and shader['visible']
for k in ['measured.mjs','menu.mjs','geometry.bin']:
 same([d['hashes'][k]for d in runs])
assert runs[0]['hashes']['geometry.bin']=='77a365ae41798b28c1d9108ce7c924cabe96f8e2954753d09fb7c73763c63d96'
assert runs[0]['hashes']['menu.mjs']=='6ff564ba8d4b45f53917a564051e39bd8d1cb19e8784becc7d344ee79982f377'
same([d['source']['stripped']for d in runs])
same([d['runtimeObservers']['src/scatter-trial.ts']for d in runs])
same([d['source']['privateFiles'] for d in runs])
same([{k:v for k,v in d['source']['pins'].items()if k!='src/eco.ts'}for d in runs])
same([d['runtimeObservers']['src/eco.ts'] for d in (runs[0],runs[2])])
cursor=0
for i,m in enumerate(common):
 assert m['id']==i and m['offset']==cursor and m['flags']==[True,False,False,True,0,1,2,True,0,'Infinity']
 assert not m['overlap'] and not m['cut']
 assert [field[0]for field in m['fields']]==['position','shade','softness','index']
 v=m['fields'][0][3]
 assert v%5==0 and [a[3]for a in m['fields']]==[v,v,v,v//5*12]
 for name,t,n,count,norm,length in m['fields']:
  assert t==('Uint16Array'if name=='index'else 'Float32Array') and not norm
  assert n==(3 if name in ['position','shade']else 1) and length==n*count*(2 if name=='index'else 4)
 assert m['bytes']==sum(f[5]for f in m['fields'])
 cursor+=m['bytes']
assert cursor==8634272 and len(common)==55
focus=[0,1,16,17]
identical=['actor','simSeconds','step0','step1','count','solves','queries','updates','active','registered',
 'fallback','pins','grounded','xzCell','grid','newKeys','reserveCalls','reserveHits','maskCount','masks','bytes','vertices','indices']
for i in range(18):
 same([{k:d['frames'][i][k]for k in identical}for d in runs])
out={}
for label,d in zip(labels,runs):
 s=d['menu'];rows=d['frames'];events=d['naturalGC']
 assert d['status']['code']==0 and d['status']['stop']==None and d['status']['label']==label
 assert d['source']['label']==label==d['label']
 assert d['source']['root']==('b1b94c354e7dfe35efbe133919b6fd1c62b51909395422dcd00f65df0747a46b' if label=='B'else '5e555ce4340155d08b940ce6112091f95efc8b890721011e19605da052fc4d49')
 assert d['source']['patch']=='fa7ef1a4699707941833bf440c45b9d449e12bd3249c9be2895b9faf5609e0d1'
 assert d['source']['pins']['src/eco.ts']==('9a15699dbb24dfb4b1e9f617773459a0b20f646848154d0204c1605cc10b3f47' if label=='B'else '1d28d433fb2a6cb27328d5bee877c16f45e47a5f626b7cdd6fb379b482ab0c62')
 assert s['origin'] and s['dest'] and s['layer'] and s['capsule'] and not s['mount'] and s['grounded'] and not s['saved']
 assert s['step']==1/60 and s['quality']==2 and not s['adaptive'] and s['total']==7784 and s['paused']==9
 assert s['ordinary']=='interrupted'and s['interruptedRows']==3 and s['initial']==14 and s['deltaHistory']==1
 assert s['confirm']['steps']==1 and s['confirm']['queries']==32
 assert s['traceTail']==[dict(fixed=6,solves=6,queries=785,owner=105)]
 assert len(rows)==18 and [len(f['newKeys'])for f in rows]==[25,5]+[0]*14+[25,0]
 assert [f['reserveHits']for f in rows]==[83,0]+[0]*14+[64,0]
 assert [f['count']for f in rows]==[2]+[6]*17 and sum(f['queries']for f in rows)==13603
 assert s['confirm']['startStep']==rows[15]['step1']==92 and s['confirm']['finishStep']==rows[16]['step0']==93
 prior=[];snap={}
 rssRows=(here/('rss-'+label+'.csv')).read_text().splitlines()
 assert rssRows[0]=='frame,offsetNs,rssKiB'
 trace=[tuple(map(int,row.split(',')))for row in rssRows[1:]]
 assert trace==sorted(trace) and all(0<=n<18 and rss>0 for n,t,rss in trace)
 for i,f in enumerate(rows):
  assert f['i']==i and f['step1']-f['step0']==f['count']==f['solves'] and f['pins'] and not f['fallback']
  if i:assert f['step0']==rows[i-1]['step1']+(i==16)
  assert f['maskCount']==9 and f['masks']==rows[0]['masks'] and f['reserveCalls']==86*len(f['newKeys'])
  x,z=f['xzCell'];actual=[common[j]['key']for j in f['grid']]
  expected=[str(j)+','+str(k)for j in range(x-2,x+3)for k in range(z-2,z+3)]
  assert sorted(actual)==sorted(expected) and f['newKeys']==[k for k in expected if k not in prior]
  assert f['newKeys']==[m['key']for m in common if m['n']==i]
  prior=actual
  assert f['bytes']==sum(common[j]['bytes']for j in f['grid'])
  for k,attr in [('vertices',0),('indices',3)]:assert f[k]==sum(common[j]['fields'][attr][3]for j in f['grid'])
  mem=f['memory'];start,pre,post,end=mem['fences']
  lo,hi=mem['ecoIntervalNs']
  assert 0<lo<hi<mem['callbackSpanNs']
  samples=[(t,rss)for n,t,rss in trace if n==i]
  assert all(0<=t<=mem['callbackSpanNs'] for t,rss in samples)
  for key,subset in [('callbackSamples',[v for t,v in samples]),('ecoSamples',[v for t,v in samples if lo<=t<=hi])]:
   assert mem[key]==[len(subset),max(subset,default=None)]
  assert mem['observedCallbackPeak']==max(start[0],pre[0],post[0],end[0],(mem['callbackSamples'][1]or 0)*1024)
  assert mem['observedEcoPeak']==max(pre[0],post[0],(mem['ecoSamples'][1]or 0)*1024)
  assert 0<f['ecoNs']<=f['callbackNs'] and 0<f['ecoCpuNs']<=f['callbackCpuNs']
  if i not in focus:continue
  inEco=[g for g in events if g[:2]==[i,'in']]
  within=[g for g in events if g[0]==i]
  snap[i]=dict(ecoMs=ms(f['ecoNs']),ecoCpuMs=ms(f['ecoCpuNs']),callbackMs=ms(f['callbackNs']),callbackCpuMs=ms(f['callbackCpuNs']),
    ecoPeakMiB=mib(mem['observedEcoPeak']),ecoRiseMiB=mib(mem['observedEcoPeak']-pre[0]),ecoSamples=mem['ecoSamples'][0],
    callbackPeakMiB=mib(mem['observedCallbackPeak']),callbackRiseMiB=mib(mem['observedCallbackPeak']-start[0]),
    heapMiB=[mib(r[1]) for r in mem['fences']],rssMiB=[mib(r[0]) for r in mem['fences']],
    lastNaturalEndObjectMiB=mib(within[-1][5])if within else None,
    ecoGC=[dict(kind=g[2],pauseMs=g[3],endObjectMiB=mib(g[5]))for g in inEco])
 quiet=[f for f in rows if not f['newKeys']]
 latest=max(quiet,key=lambda f:f['ecoNs'])
 out[label]=dict(focus=snap,processObservedPeakMiB=round(d['status']['peakKiB']/1024,4),
   maxCallbackObservedMiB=mib(max(f['memory']['observedCallbackPeak']for f in rows)),
   medianProbeGapMs=d['medianSampleGapUs']/1000,largestProbeGapMs=d['maxSampleGapUs']/1000,
   quietWall=stats([f['ecoNs']for f in quiet]),quietCpu=stats([f['ecoCpuNs']for f in quiet]),
   quietWorstFrame=latest['i'],quietWorstGc=[e for e in events if e[:2]==[latest['i'],'in']],
   fixed=sum(f['count']for f in rows),queries=sum(f['queries']for f in rows),
   confirmationSteps=s['confirm']['steps'],confirmationQueries=s['confirm']['queries'],
   maxAuditMs=round(max(f['auditUs']for f in rows)/1000,6))
for i in [0,1,16]:
 for key in ['ecoMs','ecoCpuMs']:assert out['B']['focus'][i][key]<min(out[l]['focus'][i][key]for l in ('A1','A2'))
assert out['A2']['focus'][16]['callbackMs']<out['B']['focus'][16]['callbackMs']<out['A1']['focus'][16]['callbackMs']
assert all(out['B']['focus'][16]['ecoRiseMiB']>out[l]['focus'][16]['ecoRiseMiB'] for l in ('A1','A2'))
assert all(out['B']['quietWall']['maxMs']>out[l]['quietWall']['maxMs'] for l in ('A1','A2'))
report=dict(scope='One sequential A1 / B / A2 native CPU pass per process with full WorldCore and original menu handler. No forced GC, GPU, WebView or device.',
 outcome='HOLD',reason=['Single first and five-cell samples per build','Incremental cave RSS rise higher','No-new-cell CPU and wall tail spike','Cave whole callback slower than A2'],
 geometryBytes=cursor,grids=len(common),buffers=len(common)*4,overlap=sum(1 for t in common if t['overlap']),
 checks=identical,byProcess=out)
if '--emit'in sys.argv:print(json.dumps(report,indent=1))
else:
 assert json.loads(json.dumps(report))==read('report')
 print('Verified 3 native visits, 54 callbacks, 55 matching grids per visit, content manifests, admission hold and memory counters.')
