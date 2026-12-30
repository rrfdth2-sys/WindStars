"""Reduce private local observations. Never serialize source, coordinates, raw JSON, or user data."""
from pathlib import Path
import csv,hashlib,json,sys,math,runpy
assert __debug__
private,prior,out=map(lambda p:Path(p).resolve(),sys.argv[1:4])
def sha(b):return hashlib.sha256(b).hexdigest()
def load(path):return json.loads(path.read_bytes())
def save(name,value):(out/name).write_text(json.dumps(value,indent=2,allow_nan=False,ensure_ascii=False)+'\n')
def dump(name,rows):
 with (out/name).open('w',newline='')as f:
  w=csv.DictWriter(f,fieldnames=rows[0],lineterminator='\n')
  w.writeheader();w.writerows(rows)
assert sha((prior/'pairs.py').read_bytes())=='cc93861d763191adb982ac74c4d1cdda944c5c2f02e61ceec87789f37beb4c68'
check=runpy.run_path(str(prior/'pairs.py'))['checked']
delivery=load(prior/'delivery.json')
assert (private/'start/delivery.json').read_bytes()==(prior/'delivery.json').read_bytes()==(private/'end/delivery.json').read_bytes()
assert sha((prior/'delivery.json').read_bytes())=='4a28b5ed03c2803dcd9e641b59e88cc02d8fedf890343e8b1ace679e61c618a7'
main=['a1','b','a2'];repeat=['b1','a3','b2']
runs={k:load(private/k/'run.json')for k in main+repeat}
summaries={};formal=[];timeline=[]
modes={'A':'2dac4a856a44f67cb4cdaa7e7e5064cc85ff709351bd11e50a961fb112f0122e',
       'B':'7018c249b3fb94f686009812721e53f1a632d9ff74e8d3e44d90eab7b77e58e8'}
# Timeouts, warmup frames, and GC observations are not grounds for discarding a row.
def close(x,y,tol=1e-6):return abs(x-y)<tol
def matched(q,ref):
 assert len(q)==len(ref)
 for a,b in zip(q,ref,strict=True):
  for k in ['region','block','n','pan','i','x','dt','step0','step1','count','solves','active','registered','queries','updates','pins','fallback','state']:
   assert a.get(k)==b.get(k),(k,a['region'],a['i'])
def regionRows(q,key,region):return [r for r in q[key]if r['region']==region]
for arm,q in runs.items():
 variant=arm[0].upper()
 assert q['ok']and q['meter']==modes[variant]and q['mode']==variant
 assert q['source']==runs['a1']['source']and q['body']==runs['a1']['body']
 assert q['step']==1/60 and q['quality']==2 and q['flagCount']==57
 assert q['node']==runs['a1']['node']and q['three']==runs['a1']['three']
 assert q['history']['count']==(0 if variant=='B'else 323 if arm in main else 164)
 regions=['plain','cave']if arm in main else ['plain']
 assert len(q['rows'])==128*len(regions)and len(q['boot'])==32*len(regions)
 assert len(q['proof'])==len(regions)
 if arm in repeat:
  assert q['gc']and q['timedCode']==runs['b1']['timedCode']
  assert all(len(v)==4 and v[1]>=0 for v in q['gc'])
 for region,c in zip(regions,q['proof'],strict=True):
  assert c['region']==region and c['last']-c['first']==576
  assert c['maxTravel']<.02 and close(c['extent'],.24)
  for key in ['boot','rows']:matched(regionRows(q,key,region),regionRows(runs['a1'],key,region))
 summaries[arm]=dict(variant=variant,meter=q['meter'],history=q['history'],samples=len(q['rows']),memory=q['proof'],
   localRunSHA256=sha((private/arm/'run.json').read_bytes()),gcEvents=len(q['gc'])if arm in repeat else None)
 if arm in repeat:continue
 assert len(q['checks'])==4
 for test,(name,status)in zip(q['checks'],[('stop','cancelled'),('map','interrupted'),('hidden','interrupted'),('restart','complete')],strict=True):
  raw=(private/arm/(name+'.json')).read_bytes();data=json.loads(raw);frames=check(data)
  external=load(private/arm/(name+'-outside.json'))
  assert len(external)==len(frames)+1
  assert test['name']==name and data['status']==test['status']==status
  assert test['n']==len(frames)==test['serial']-test['from']
  assert test['resumed']==(0 if variant=='B'else 2 if name in ['hidden','map']else 3)
  assert all(test[k]for k in ['traceMatched','summaryMatched','clipboardSame','manualFallback','fold'])
  assert data['first']==data['last']and data['first']['quality']==2 and not data['first']['adaptive']
  assert data['first']['region']=='辉晶洞窟'and data['first']['layer']=='L-1'
  assert data['resolution']==[844,390]and data['renderScale']==data['dpr']==1
  assert (name=='restart'and test['preview']and len(frames)>=20 and data['stats']['elapsedMs']>=10000)or (name!='restart'and len(frames)==4)
  assert test['solves']==test['solver']==sum(r['fixed']for r in frames)
  assert test['queries']==sum(r['queryStepCalls']for r in frames)
  for i,(f,a,v)in enumerate(zip(frames,external[:-1],external[1:],strict=True)):
   assert v['step0']==a['step1']and v['step1']-v['step0']==v['count']==v['solves']==f['fixed']==f['steps']==f['solverCalls']
   assert v['pins']and not v['fallback']and v['active']==f['active']and v['registered']==f['colliders']
   assert f['tri']==f['draw']==f['programs']==f['cameraMoves']==0 and not f['cameraHeld']
   assert close(f['raf'],v['stamp']-a['stamp'])and close(v['dt'],min(.1,f['raf']/1000))
   assert f['frame']<=v['wallUs']/1000+.002
   prev=frames[i-1]if i else None
   if arm=='b':
    timeline.append(dict(test=name,i=i,rafUs=round(f['raf']*1000),previousFrameUs=round(prev['frame']*1000)if prev else '',
     previousOuterUs=round(a['wallUs']),frameUs=round(f['frame']*1000),outerUs=round(v['wallUs']),simUs=round(f['sim']*1000),
     step0=v['step0'],step1=v['step1'],fixed=f['fixed'],step=f['steps'],solver=f['solverCalls'],queryStep=f['queryStepCalls'],queryOther=f['queryOtherCalls']))
  formal.append(dict(arm=arm,**test,bytes=len(raw),jsonSHA256=sha(raw),
    paired=max(0,len(frames)-1),six=sum(x['fixed']==6 for x in frames),otherUpdates=sum(x['queryOtherCalls']for x in frames),
    percentilesChecked=True,outerMatched=True,realWebGL=False))
dump('recording.csv',timeline)
for label,region,arms in [('plain','plain',main),('cave','cave',main),('repeat','plain',repeat)]:
 rows=[]
 for arm in arms:
  q=runs[arm];gc=q.get('gc',[])
  seq=regionRows(q,'boot',region)+regionRows(q,'rows',region)
  assert len(seq)==160
  for pos,r in enumerate(seq):
   i=pos-32
   assert r['step1']-r['step0']==r['solves']==r['count']
   if pos:assert seq[pos-1]['step1']==r['step0']
   if i>=0:
    assert (r['block'],r['pan'],r['n'],r['i'])==(i//64,bool(i//16%2),3 if i//32%2==0 else 6,i%16)
    assert r['x']==16+(6*min(i%16+1,15-i%16)if r['pan']else 0)
   assert r['pins']and not r['fallback']
   assert abs(r['preUs']+r['simUs']+r['postUs']-r['threadUs'])<.003
   t=r['beginUs'];u=t+r['wallUs']
   nextGap=seq[pos+1]['beginUs']-t if pos+1<len(seq)else None
   assert nextGap is None or nextGap>=r['wallUs']-.002
   overlap=[min(u,(a+b)*1000)-max(t,a*1000)for a,b,k,f in gc if t<(a+b)*1000 and a*1000<u]
   rows.append(dict(arm=arm,i=i,x=r.get('x',''),step0=r['step0'],step1=r['step1'],fixed=r['count'],solves=r['solves'],active=r['active'],
     registered=r['registered'],queries=r['queries'],updates=r['updates'],cpuUs=round(r['threadUs']),simUs=round(r['simUs']),wallUs=round(r['wallUs']),
     nextStartGapUs=round(nextGap)if nextGap is not None else '',gcOverlapUs=round(sum(overlap))if gc else '',state16=r['state'][:16]))
 dump(label+'.csv',rows)
qa=load(private/'qa/qa.json')
assert qa['mode']=='Q'and qa['history']['count']==67 and qa['history']['preRead']==5
assert qa['history']['mode']=='continuous'and qa['history']['noLateToggle']and qa['history']['defensiveCopy']
assert [p['n']for p in qa['history']['proof']]==[31,31]
if sys.argv[4:]==['--native-only']:
 web=dict(lockExit=None,attempts=0,launched=False)
else:
 assert not sys.argv[4:]
 assert (private/'web/exit').read_text().strip()=='73'
 assert not (private/'web/observed.json').exists()and not (private/'web/test.log').read_bytes()
 web=dict(lockExit=73,attempts=1,launched=False)
save('evidence.json',dict(apkSHA256=delivery['apkSHA256'],delivery=delivery['deliveryRevision'],sourceRevision=delivery['sourceRevision'],
  sourceTree=runs['a1']['source'],body=runs['a1']['body'],timedCodeRepeat=runs['b1']['timedCode'],flags=57,node=runs['a1']['node'],three=runs['a1']['three'],
  beforeAfterDeliveryEqual=True,quality=2,hardware=False,web=web,runs=summaries,qa=qa,recordings=formal))
