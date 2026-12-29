"""Audit sanitized data only. No browser or save needed."""
import gzip,hashlib,json,math,sys
from pathlib import Path
if not __debug__:raise RuntimeError("assertions required")
here=Path(__file__).resolve().parent
def H(b):return hashlib.sha256(b).hexdigest()
def pin(p):return H(p.read_bytes())
def load(name):return json.loads((here/name).read_bytes())
stage=load('stage.json');inputs=load('inputs.json')
assert stage['script']==pin(here/'stage.py')
for f,v in stage['diffs'].items():assert pin(here/f)==v
assert stage['source']=='5673107994cd51982fa64cfd7daeb3dafd47df4c0b1cbb60e0d9be22f5451ae7'
assert stage['manifest']=='a2026983a823e9bb30962fb1ce716eff692b690c5c15e23a44146146e3d5ac73'
assert stage['launcher']=='ca808aab0af01e99fecd82333497bcea4ef9025077ee1ff2b8d4459d93c3f2a4'
assert stage['runtime']=='a340a2adca614f8eaf04309fa599d2cf146e21f8521491d1a6d3117af4153a99'
assert stage['cmd']=='b167ded1f322e20495853313f5f96ff5bcc02f341b4d65d6847e310fa33dcc62'
assert stage['finalVerify']=='OK 101 '+stage['manifest']
assert all(stage[k]==v for k,v in dict(guardPathsKept=83,pins=87,sourceFiles=860,effective=57,storage=30,rejected=6,entries=101,identicalAssets=70,runtimeFiles=17,reachable=29).items())
assert stage['flagsAdded']==[] and len(stage['mounts'])==7 and set(stage['mounts'].values())=={1}
assert all(stage[k]for k in ['allDigestsVerified','reverseToTriad','identicalReapply','duplicateRejected','typecheck','sameAsTriadCSS'])
assert len(load('components.json')['events'])==13 and pin(here/'components.json')=='85bc777725640bf153825e4766d1a0c236f58f2903ae0e98a58fe5c6a9247601'
roll=load('orders.json')
assert roll['states']['ABC']['source']==stage['upstreamSource'] and roll['states']['ABCK']['source']==stage['source']
assert roll['states']['CK']['source']=='0621ce70ee8d2c500c4989fcb97e0e0e5c27f2c0a03899bb56f19ecffd7b3baa'
assert roll['states']['D']['source']==stage['original'] and len(roll['states'])==12
assert roll['checkedTransitions']==96 and len(roll['trials'])==roll['restoredOriginal']==12
for t in roll['trials']:
 assert len(t)==9 and t[0]==t[-1]=='D' and t[4]=='ABCK'
 assert all(x in roll['states']and ('B'not in x or'A'in x) for x in t)
 x=[set(a)-{'D'} for a in t]
 assert all(len(l^r)==1 for l,r in zip(x,x[1:]))
assert len({tuple(t[:5])for t in roll['trials']})==len({tuple(t[4:])for t in roll['trials']})==12
def overlap(a,b):
 if not a or not b:return False
 x,y,w,h=a;X,Y,W,H=b
 return max(x,X)<min(x+w,X+W)and max(y,Y)<min(y+h,Y+H)
def check(mode):
 payload=gzip.decompress((here/(mode+'.json.gz')).read_bytes())
 d=json.loads(payload);fix=inputs[mode]
 assert d['fixture']==fix['sha'] and d['mode']==mode and d['script']==pin(here/'probe.mjs')
 assert d['notSameBuildEndToEnd'] and d['separate'] and d['manifest']==stage['manifest'] and d['launcher']==stage['launcher']
 assert d['fresh'] and d['nav']==[True,True] and d['done'] and d['closed'] and d['preview'] and not d['errors'] and not d['crashes']
 assert d['entry']=='https://appassets.androidplatform.net/index.html'
 assert d['end']['pages']==1 and d['end']['errors']==0 and d['end']['manifest']==101
 v=[740,360,1] if mode=='station' else [844,390,1]
 assert len(d['ready'])==2
 for r in d['ready']:
  assert r['entry'] and r['view']==v and r['ready']=='1' and r['touch'][0] and r['touch'][1]>0 and not r['lost'] and r['high']==2
 assert not d['ready'][1]['adaptive']
 assert d['settings']==dict(open=True,title='世界设置',quality=2)
 a,b=d['boot']
 assert a['before']==a['prior']==None and b['before']==fix['payloadSha'] and b['prior']
 assert all(x['old']==[True]*6 and not x['park'] for x in d['boot']+d['storage'])
 assert [x['label']for x in d['storage']]==['beforeImport','imported','final']
 for x in d['storage'][1:]:
  assert x['format']==2 and x['previous']==b['prior'] and x['quality']==2 and not x['adaptive'] and x['candidate']
 frames=d['frames']; events=d['events']
 for f in frames:
  assert f['fleet']==[5,2] and f['buffers']==[1,1] and f['sealed']
  # m02-unified-yard.local.ts:236 removes the pre-service dataset on handoff.
  # m02-coach-service.local.ts:94,285 publishes the live stock fence instead.
  # Never accept a sample with neither owner, stale yard data or an open fence.
  if f['k'] is None:assert f['old']==[1]*6
  else:
   assert mode=='station'and f['doc']==2 and f['old']is None
   assert f['k'][7:] == [True,False,False] and f['k'][2:4]==[True,False]
  assert f['n']==f['solve']==f['restore'] and not f['bypass'] and not f['fallback']
  assert f['pool'][0]==106+f['pool'][1]-f['pool'][2]
  assert f['quality']==2 and not f['service']
  assert f['diag']==[[True,0]]*3
  if f['doc']==2:assert not f['adaptive']
 rows=[f for f in frames if f['doc']==2]
 assert len(rows)>1 and all(x['n']<y['n'] for x,y in zip(rows,rows[1:]))
 touch=[e for e in events if e['trusted'] and e['type'] in ['pointerdown','pointerup']]
 assert touch and all(e['device']=='touch' for e in touch)
 clicks=[e for e in events if e['trusted']and e['type']=='click']
 ids=[e.get('id')for e in clicks]
 assert ids.count('confirm')==ids.count('importSave')==1 and 'settings'in ids and 'map'in ids
 assert all(e['doc']==1 for e in clicks if e.get('id')in ['confirm','importSave'])
 assert not any(e.get('id')in ['wayFast','ws-full-perf-copy','ws-full-perf-run','restart'] for e in clicks)
 for q in d['layout']:
  assert q['ground'] and q['quality']==2 and not q['tideVisible']
  assert q['copy']['hidden'] and not q['copy']['hit'] and q['copy']['display']=='none' and q['copy']['box'][2:]==[0,0]
  assert q['run']['hit'] and q['map']['hit'] and q['settings']['hit']
  assert not any(overlap(q['run']['box'],q[t]['box'])for t in ('map','settings'))
 for s in d['states']:assert s['quality']==2 and s['steps']==s['restored']and not s['bypass']and not s['fallback'] and not s['hidden']
 result=dict(raw=H(payload),viewport=v,trigger='trusted touch',bootedDocs=2,launcherReady=d['ready'][0]['ready'],seen=d['end']['seen'],trustedPointerCount=len(touch),trustedClicks=len(clicks),samples=len(frames),postImport=[rows[0]['n'],rows[-1]['n']],postImportSamples=len(rows),maxStepGap=max(y['n']-x['n'] for x,y in zip(rows,rows[1:])),onlineSamples=sum(f['online']for f in frames),hiddenDiagnosticsSamples=len(frames),oldKeysAbsent=6,backupPreserved=True,restoredSolverEqualsSteps=True,bufferPairAll=True,yardReceiverSamples=sum(f['k']is None for f in frames),coachFenceSamples=sum(f['k']is not None for f in frames),menuImportMatches=True,errors=0,crashes=0)
 if mode=='station':
  assert d['map']['open'] and d['map']['way']=='步行导航'and d['map']['title'].startswith('星图导航')
  n=d['normal'];assert n['distance']>.35 and n['steps'][1]>n['steps'][0]
  assert math.isclose(n['distance'],math.dist(n['from'][::2],n['to'][::2]))
  assert d['states'][0]['grounded']and d['states'][-1]['grounded']and not d['states'][-1]['auto']
  assert any(e.get('id')=='stick'and e['type']=='pointerdown'and e['doc']==1 for e in touch)
  assert [x['label']for x in d['layout']]==['meadow','station','calling','moving','braked','held']
  y,e,m,s,h=d['layout'][1:]
  for x,target in [(y,'passenger'),(e,'stop'),(m,'stop'),(s,'restart'),(h,'restart')]:
   t=x['controls'][target]
   assert t['hit']and not t['disabled']and min(t['box'][2:])>=40 and not overlap(x['run']['box'],t['box'])
   assert math.dist(x['p'],fix['landing'])<.25 and x['viewport']==v and not x['adaptive']
   if x!=y:
    assert x['coachVisible'] and x['receiver'] and x['same'] and not x['door'] and not x['donor'] and not x['shaft']
    assert x['handles'] and x['handles']==e['handles'] and list(x['controls'])==[target]
  assert not y['coachVisible'] and not y.get('phase')
  assert e['phase']==m['phase']=='calling'and m['total']>e['total']>=0 and abs(m['carV'])>0
  assert s['phase']==h['phase']=='hold' and s['hold']==h['hold']=='user-stop'
  assert s['carV']==h['carV']==0 and h['total']==s['total']>=m['total'] and h['step']>=s['step']+18
  assert [e['id']for e in clicks if e['doc']==2]==['passenger','stop']
  for k in ['passenger','stop']:
   assert [e['type']for e in touch if e.get('id')==k]==['pointerdown','pointerup']
  assert rows[0]['k']is None and rows[-1]['k'][0]=='hold'
  assert all(not x['k']or y['k']for x,y in zip(rows,rows[1:]))
  assert all(not x['k']or x['k'][0]!='hold'or y['k'][0]=='hold'for x,y in zip(rows,rows[1:]))
  for f in rows:
   assert math.dist(f['p'],fix['landing'])<.25 and f['ground'] and not f['busy']
   if (k:=f['k']) is not None:assert k[2]and not k[3]and k[7]and not k[8]and not k[9]and k[1]in ('','user-stop',None)
  clicksAt={e['id']:e['step']for e in clicks if e['doc']==2}
  window=[f for f in rows if f['n']<=clicksAt['stop']and f['k']]
  stopped=[f for f in rows if f['n']>clicksAt['stop']]
  assert window and stopped and window[-1]['k'][5]>0
  assert all(f['k'][0]=='calling' and f['k'][1]==''for f in window)
  assert all(f['k'][0:2]==['hold','user-stop'] and f['k'][5]==0 and f['k'][6]==s['total']for f in stopped)
  assert all(f['k'][6]<=g['k'][6]for f,g in zip(window,window[1:]))
  result.update(clicksAt=clicksAt,peakSampleSpeed=max(f['k'][5]for f in window),stoppedSamples=len(stopped),lastObservation=[rows[-1]['n'],rows[-1]['k'][5],rows[-1]['k'][6]],normal=n,map=d['map'],settings=d['settings'],sameStock=True,doorClosed=True,stepLabels={x['label']:x['step']for x in d['layout']},distanceBeforeAndAfterBrake=[m['total'],s['total'],h['total']],speedBeforeAndAfterBrake=[m['carV'],s['carV'],h['carV']],stopReason=h['hold'])
 else:
  assert len(d['menus'])==3 and '沿花岸看双鲤'in d['menus'][0] and all(w in d['menus'][1]for w in ['青鲤逐浪','朱鲤追霞'])
  assert all(w in d['menus'][2] for w in ['已收录','朱鲤衔来','双鲤衔月'])
  assert len(d['path'])==4 and any(x.get('id')=='stick' for x in touch)
  assert ids.count('map')==ids.count('wayNavigate')==3
  keys=[e for e in clicks if e['doc']==2 and e.get('id')!='stick']
  assert [e['id'] for e in keys]==['map','wayNavigate','','map','wayNavigate','','map','wayNavigate','close']
  assert '沿花岸看双鲤'in keys[2]['title'] and '朱鲤追霞'in keys[5]['title']
  assert any('已看清双鲤'in s['route']and s['grounded']for s in d['states'])
  assert d['states'][-1]['steps']>keys[-1]['step']and d['states'][-1]['grounded']and not d['states'][-1]['busy']
  assert all(f['ground'] and not f['busy']for f in rows)
  assert len(d['photos'])==1 and d['photos'][0]['name']=='journal' and len(d['photos'][0]['digest'])==64
  margins={}
  for k,w in zip(['depart','orbit','crown','return'],['沿花岸向西','听湖风','循花岸','朱鲤衔来']):
   s=d['notices'][k];q=s['notice']
   assert w in q['text']and q['marker']and q['pointer']=='none' and q['button'] and q['coarse']
   x,y,width,height=q['box']
   assert x>=0 and y>=0 and x+width<=v[0]and y+height<=v[1]and max(q['overflow'])<=1
   assert not any(overlap(q['box'],q[t]) for t in ['button','map','route','stick'])
   margins[k]=dict(step=s['steps'],buttonGap=round(y-q['button'][1]-q['button'][3],3),opacity=q['opacity'],message=q['text'])
  assert math.dist(d['states'][0]['p'][::2],fix['startXZ'])<.36
  assert math.dist(d['notices']['return']['p'][::2],fix['startXZ'])<1.08
  assert all(not q['k']for q in rows)
  result.update(lakeNotices=margins,menus=d['menus'],stickLegs=len(d['path']),touchDirections=d['input'],distanceXZ=sum(math.dist(a['p'][::2],b['p'][::2])for a,b in zip(rows,rows[1:])),journal='朱鲤')
 return result
if __name__=='__main__':
 if sys.argv[1:]==['--station']:
  print(json.dumps(check('station'),ensure_ascii=False,indent=2))
  sys.exit(0)
 result={'manifest':stage['manifest'],'status':'PASS short Web only','separateProfiles':True,'notSameBuildEndToEnd':True,'station':check('station'),'lake':check('lake'),
  'notRun':['Windows desktop','Android','hardware FPS','full joined journey','dynamic clearance','crest repeat on this build','desktop export'],'retained':['grounded every step FAIL','jump-back hard landing risk','original seam single-step lift']}
 if sys.argv[1:]==['--emit']:
  (here/'gate.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
 else:
  assert not sys.argv[1:] and result==load('gate.json')
  assert result['station']==load('station-summary.json')
  if (here/'receipt.json').is_file():
   receipt=load('receipt.json')
   assert receipt['sanitizedGate']==pin(here/'gate.json') and receipt['gate']==result['status']
   assert all(receipt[k]==stage[k]for k in ['manifest','launcher','runtime','cmd','profile'])
   assert receipt['entryVerifiedAfterExtract']and receipt['originalVerifiedAgain']and receipt['memberCount']==127
 print(result['status'],result['manifest'])
