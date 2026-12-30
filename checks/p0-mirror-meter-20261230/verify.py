"""Public, offline replay. Print the timing table to stdout only. No private files or engine needed."""
import csv,sys,math,re,json,hashlib,io
from pathlib import Path
assert __debug__
here=Path(__file__).resolve().parent
def parse(name):
 with (here/name).open()as f:return [{k:int(v)if k not in ('test','arm','state16')and v!=''else v for k,v in row.items()}for row in csv.DictReader(f)]
def quant(a,p):return sorted(a)[math.ceil(p*len(a))-1]
def table():
 main=('a1','b','a2');reverse=('b1','a3','b2')
 sets={'plain':main,'cave':main,'repeat':reverse}
 groups=[];states={}
 for area,arms in sets.items():
  data=parse(area+'.csv')
  assert len(data)==480
  for arm in arms:
   both=[x for x in data if x['arm']==arm]
   assert [r['i']for r in both]==list(range(-32,128))
   for idx,v in enumerate(both):
    i=v['i'];pan=i>=0 and i//16%2==1
    assert v['step1']-v['step0']==v['fixed']==v['solves']
    assert v['cpuUs']>=v['simUs']>0 and v['wallUs']>0
    assert not idx or v['step0']==both[idx-1]['step1']
    assert v['nextStartGapUs']>=v['wallUs']if i<127 else v['nextStartGapUs']==''
    assert bool(v['gcOverlapUs']!='')==(area=='repeat')
    if area=='repeat':assert 0<=v['gcOverlapUs']<=v['wallUs']
    assert re.fullmatch('[a-f0-9]{16}',v['state16'])
    if i>=0:
     assert v['fixed']==(3 if i//32%2==0 else 6)
     assert v['x']==16+(6*min(i%16+1,15-i%16)if pan else 0)
     assert v['active']==106 and v['registered']==(19662 if area=='cave'else 19636)
     assert v['queries']==(419 if v['fixed']==3 else 785)and v['updates']==0
    else:assert v['x']==''and v['fixed']==(6 if i%2 else 3)
    state=tuple(v[k]for k in ('i','x','fixed','solves','step0','step1','active','registered','queries','updates','state16'))
    assert state==states.setdefault((area=='cave',i),state)
   rows=both[32:]
   assert sum(x['fixed']for x in rows)==576
   assert sum(x['queries']for x in rows)==77056
   for key,batch in [('settle',both[:32]),('all',rows),('still',[r for r in rows if not r['i']//16%2]),('turn',[r for r in rows if r['i']//16%2]),
          ('three',[r for r in rows if r['fixed']==3]),('six',[r for r in rows if r['fixed']==6]),
          ('turnThree',[r for r in rows if r['i']//16%2 and r['fixed']==3]),('turnSix',[r for r in rows if r['i']//16%2 and r['fixed']==6])]:
    d=dict(area=area,arm=arm,view=key,n=len(batch),solves=sum(r['solves']for r in batch))
    for col,name in [('cpuUs','cpu'),('simUs','sim'),('wallUs','wall'),('nextStartGapUs','nextGap')]:
     n=[r[col]for r in batch if r[col]!='']
     if name=='nextGap':d['pairs']=len(n)
     else:d[name+'SumUs']=sum(n)
     for q in (50,95,99,100):d[name+str(q)+'Us']=quant(n,q/100)
    worst=max(batch,key=lambda r:r['cpuUs'])
    d.update(peakIndex=worst['i'],peakSimUs=worst['simUs'],peakGcOverlapUs=worst['gcOverlapUs'],
      cpuOver100ms=sum(r['cpuUs']>100000 for r in batch),wallOver100ms=sum(r['wallUs']>100000 for r in batch))
    groups.append(d)
 return groups
def render():
 rows=table();f=io.StringIO();w=csv.DictWriter(f,fieldnames=rows[0],lineterminator='\n')
 w.writeheader();w.writerows(rows);return f.getvalue()
def check():
 e=json.loads((here/'evidence.json').read_bytes())
 assert e['beforeAfterDeliveryEqual']and e['flags']==57 and e['quality']==2 and not e['hardware']
 assert e['web']==dict(lockExit=73,attempts=1,launched=False)
 assert e['apkSHA256']=='6a990be8405edff03d64217997953863407b9178d3220b8c54fb6941e0e1f723'
 assert e['body']=='613ac2cf39ac76b2d7b4bc9d70f663f3036de0fba816425b5ffc01125f8c133b'
 assert list(e['runs'])==['a1','b','a2','b1','a3','b2']
 for arm,r in e['runs'].items():
  a=arm.startswith('a')
  assert r['meter']==('2dac4a856a44f67cb4cdaa7e7e5064cc85ff709351bd11e50a961fb112f0122e'if a else '7018c249b3fb94f686009812721e53f1a632d9ff74e8d3e44d90eab7b77e58e8')
  assert r['history']['count']==(164 if arm=='a3'else 323 if a else 0)
  for s in r['memory']:
   assert s['last']-s['first']==576 and s['maxTravel']<.02 and abs(s['extent']-.24)<1e-6
  if arm in ('a1','a2'):assert r['history']['queryReads']==193882
 assert len(e['recordings'])==12
 rec=parse('recording.csv')
 assert len(rec)==189
 assert len({(r['arm'],r['name'])for r in e['recordings']})==12
 for f in e['recordings']:
  assert f['arm']in ['a1','b','a2']and f['name']in ['stop','map','hidden','restart']
  assert f['status']=={'stop':'cancelled','map':'interrupted','hidden':'interrupted','restart':'complete'}[f['name']]
  assert f['n']==f['serial']-f['from']==f['paired']+1
  assert f['solves']==f['solver']and f['firstExcluded']>=0 and f['reads']>0
  assert f['resumed']==(0 if f['arm']=='b'else 2 if f['name']in ['map','hidden']else 3)
  assert all(f[k]for k in ['traceMatched','summaryMatched','percentilesChecked','outerMatched','clipboardSame','manualFallback','fold'])and not f['realWebGL']
  if f['name']=='restart':assert f['wallMs']>=10000 and f['n']>=20 and f['preview']
  else:assert f['n']==4
  if f['arm']!='b':continue
  batch=[r for r in rec if r['test']==f['name']]
  assert len(batch)==f['n']
  for i,v in enumerate(batch):
   assert v['i']==i and v['step']==v['solver']==v['step1']-v['step0']==v['fixed']
   assert v['previousFrameUs']==(batch[i-1]['frameUs']if i else '')
   assert not i or (v['previousOuterUs']==batch[i-1]['outerUs']and v['step0']==batch[i-1]['step1'])
   assert v['outerUs']>=v['frameUs']>=v['simUs']>=0 and v['rafUs']>0
  assert f['solves']==sum(r['solver']for r in batch)
  assert f['queries']==sum(r['queryStep']for r in batch)
  assert f['otherUpdates']==sum(r['queryOther']for r in batch)
  assert f['six']==sum(r['fixed']==6 for r in batch)
  assert f['gt100']==sum(r['rafUs']>100000 for r in batch)
 q=e['qa']['history'];assert q['mode']=='continuous'and q['count']==67 and q['preRead']==5
 assert [(x['first'],x['last'])for x in q['proof']]==[(6,36),(37,67)]
 m=json.loads((here/'qa-test.json').read_bytes())
 assert m['candidate']==e['qa']['meter']and m['strict']and m['noEmit']and m['diagnostics']==0
 assert [v['input']for v in m['cases']]==['absent','booleanFalse','stringTrue','explicit']
 for v in m['cases']:
  enabled=v['input']=='explicit'
  assert v['recorded']==4 and v['idleRows']==(6 if enabled else 0)and v['tailRows']==(13 if enabled else 4)
  assert v['idleClocks']==(84 if enabled else 0)and v['lateRejected']and v['missingOrUnprimedRejected']
 assert render()==(here/'summary.csv').read_text()
 tab={(v['area'],v['arm'],v['view']):v for v in table()}
 def cmp(key,scope,p):return [tab[key,k,scope][p]for k in (('b1','a3','b2')if key=='repeat'else ('a1','b','a2'))]
 assert cmp('plain','turn','cpu95Us')==[96123,195989,99376]
 assert cmp('cave','turn','cpu95Us')==[93513,79860,85714]
 assert cmp('repeat','all','cpu95Us')==[134197,120081,99886]
 assert cmp('repeat','all','peakGcOverlapUs')==[0,0,0]
 assert cmp('repeat','all','cpu100Us')==[291794,438483,599387]
 assert json.loads((here/'decision.json').read_bytes())['status']=='HOLD'
 lines=(here/'SHA256SUMS').read_text().splitlines()
 assert len(lines)==len(set(v[66:]for v in lines))
 assert all(re.fullmatch('[a-f0-9]{64}  [A-Za-z0-9._-]+',v)for v in lines)
 for v in lines:assert hashlib.sha256((here/v[66:]).read_bytes()).hexdigest()==v[:64],v[66:]
 print('Verified',len(lines),'digests, 1152 measured callbacks, 288 settling callbacks, 12 recording sessions and 4 QA configurations. HOLD.')
if __name__=='__main__':
 if sys.argv[1:]==['--table']:sys.stdout.write(render())
 else:assert len(sys.argv)==1;check()
