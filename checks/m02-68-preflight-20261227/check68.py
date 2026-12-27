"""Verify the exported observations. No browser, game, profile, ZIP or other non-public input needed."""
from pathlib import Path
import hashlib,json,math,sys,copy
from datetime import datetime
if not __debug__:raise SystemExit("do not use -O")
here=Path(__file__).resolve().parent
def sha(data):return hashlib.sha256(data).hexdigest()
def read(name):return json.loads((here/name).read_bytes())
def file(name):return sha((here/name).read_bytes())
def stamp(t):return datetime.fromisoformat(t.replace('Z','+00:00'))
def delta(a,b):return math.dist(a,b)
def xz(a):return [a[0],a[2]]
def summarize(a,kind,meta):
 assert a['lane']==kind and a['status']=='CAPTURED' and not a['issues'] and not a['errors'] and a['closed']
 assert a['android']==a['hardware']=='NOT RUN'
 assert a['observer']==file('observer68.mjs') and a['driver']==file(('empty' if kind=='empty' else 'station')+'68.mjs')
 assert a['base']==meta['commit']=='54946666744e73fb7a04f08e4ecc4f8946621537'
 for k in ['web','loader','source']:assert a[k]==meta[k]
 assert a['version'].startswith('158.') and a['entry']=='https://appassets.androidplatform.net/index.html'
 i=a['initial'];k=0 if kind=='empty' else 8
 assert i['offline'] and i['dpr']==1 and 'SwiftShader' in i['renderer']
 assert i['viewport']==[844,390] and a['assets']>=89
 assert set(a['essential'])=={'index.html','liora.glb','scenery.glb','strokes.ktx2'}
 assert i['exact']==k and a['seeded']==(kind=='station') and a['fresh']==(kind!='resume')
 assert a['legacyAtEnd']==a['checkpoint']==('aefb32a4f6eceb5d4a1c2602a654a16ec7e77aed68d774a9258c15e665ae70dc' if k else sha(b'[]'))
 if kind!='resume':assert i['prior']==[0,0] and i['initial'] is None and i['count']==k and i['copyCount']==0
 else:assert i['prior'][0]==i['count']==10 and i['copyCount']==2 and i['initial']['quality']==2
 f=a['frames'];marks=a['marks'];actions=a['inputs'];m={p['label']:p for p in marks}
 assert len(m)==len(marks) and len(f)>=8 and actions
 assert all(v[3] is True and v[1]!='pointercancel' and f[0]['n']<=v[0]<=f[-1]['n'] for v in actions)
 assert sorted(v[0]for v in actions)==[v[0]for v in actions]
 assert [q['frame'] for q in f]==list(range(f[0]['frame'],f[-1]['frame']+1))
 assert all(x['n']<=y['n'] for x,y in zip(f,f[1:]))
 for x in f+marks:
  assert x['guard']==[5,2,7784,True,True] and x['active']==106
  assert x['ground'] and x['capsule'] and not x['busy'] and x['phase']=='walk'
  assert not any(x[n]for n in ('failure','preview','fallback','trial','lost','board'))
  assert x['old']==k and x['level']==2 and x['adaptive']==(kind=='empty') and 0<min(x['size'])
  assert x['stock'][0]=='m02.ridge-tide' and x['fixed']==x['solves'] and 0<=x['fixed']<=6
  assert all(math.isfinite(t)for t in x['xyz'])
 indexed={v['frame']:v for v in f}
 for x in marks:
  assert x['frame'] in indexed and all(x.get(k)==v for k,v in indexed[x['frame']].items())
  assert x['quality']=='高' and x['rig'][:2]==[65,28] and min(x['draw'])>0
  expectedCount=10 if k else (2 if x['label']=='spawn' else 3) # navigation preference after choosing tour 01
  assert x['count']==expectedCount and x['copyCount']==2 and x['hp']=='100%'
  assert not x['trialText'] and x['trialButtons']==[[True,False]]
  assert x['authority']=='native-services-only' and x['closed']=='m02.ridge-link.run.end' and x['noPublic'] and x['forge'] is False
  assert x['yard']==marks[0]['yard'] and x['yard'][-2:]==[True,True]
  assert x['trains'][:2]==marks[0]['trains'][:2] and x['trains'][2]==x['stock']
  assert not x['saved']['vehicleFields'] and x['saved']['quality']==2 and x['saved']['adaptive']==(kind=='empty')
 jumps=[dict(after=x['frame'],at=y['frame'],stepDelta=y['n']-x['n'],fixed=y['fixed'])for x,y in zip(f,f[1:]) if y['n']-x['n']!=y['fixed']]
 summary={'capture':file(kind+'.json'),'frames':len(f),'serial':[f[0]['frame'],f[-1]['frame']],'ownerSteps':[f[0]['n'],f[-1]['n']],
          'meterFixed':sum(v['fixed']for v in f),'meterSolver':sum(v['solves']for v in f),'meterDeltaMismatches':jumps,
          'trustedInputs':len(actions),'legacyValuesMatched':k,'canvasFirst':f[0]['size'],'canvasLast':f[-1]['size'],
          'canvasMin':min((v['size']for v in f),key=lambda a:a[0]),'assets':a['assets'],'quality':'高','adaptive':f[0]['adaptive'],
          'worldCollidersAtEntry':marks[0]['rig'][3],'guard':f[0]['guard'],'entryXYZ':marks[0]['xyz'],'endXYZ':marks[-1]['xyz']}
 downs=[v[2] for v in actions if v[1]=='keydown']
 clicks=[v[2] for v in actions if v[1]=='click']
 if kind=='empty':
  assert len(jumps)==2 and sum(j['stepDelta']-j['fixed'] for j in jumps)==7
  assert all(j['after'] in [m['guided']['frame']-1,m['ended']['frame']-1] for j in jumps)
  assert m['spawn']['region']=='风语草原' and m['spawn']['layer'].startswith('L0') and abs(m['spawn']['xyz'][2]-115)<.2
  assert not any(v['rail']for v in marks) and all(v['css']==[1,False]for v in marks)
  assert all(v[1:]==[True]*3 for v in m['spawn']['hud']) and len(m['spawn']['hud'])==11
  assert all(v[1:]==[True,True]for v in a['settings']['controls'])
  assert downs==['KeyM','KeyS','KeyZ','KeyM','Escape'] and any('风梳双岩' in t for t in clicks) and any('结束指引' in t for t in clicks)
  assert a['map']['layers']==[[t,False]for t in ['L-2','L-1','L0','L+1','L+2']]
  assert all(a['map'][t]for t in ['atlas','open','travel','index']) and '已访 0/6' in a['map']['summary']
  assert '沿草坡往双岩' in m['guided']['route'] and '风梳双岩' in a['revisit']['summary']
  assert '双岩' not in m['ended']['route'] and not m['final']['dialog']
  path=[v for v in f if m['beforeWalk']['n']<=v['n']<=m['walk']['n']]
  d=delta(xz(m['beforeWalk']['xyz']),xz(m['walk']['xyz']))
  assert len(path)>3 and 1<d<8 and all(delta(x['xyz'],y['xyz'])<.65 for x,y in zip(path,path[1:]))
  assert m['attack']['anim']==m['attack']['action']=='slash1' and m['recovered']['anim']=='idle'
  assert any(v['anim']=='slash1'for v in f)
  camera=[v for v in actions if v[2]=='world']
  assert [v[1]for v in camera]==['pointerdown','pointermove','pointerup'] and camera[0][-1]==camera[-1][-1]==2
  angle=m['final']['saved']['position']['yaw']-m['spawn']['saved']['position']['yaw']
  assert abs(angle)>.15 and abs(angle-.005*(camera[-1][4]-camera[0][4]))<1e-8 and m['drag']['route']!=m['walk']['route']
  summary.update(walkXZChordM=d,walkWindow=[m['beforeWalk']['n'],m['walk']['n']],yawDelta=angle,attackStep=m['attack']['n'],layers=len(a['map']['layers']),hudHits=11)
  return summary
 centre=[-94.55598900613522,29.0568,-194.12351106938866]
 def atRest(row):
  assert row['call'] and not row['stop'] and row['rail'] and '松岭南站' in row['railText']
  assert row['owner']=='m02.ridge-tide' and row['station']=='m02.tide-ledge.b'
  assert row['tide'][:5]==[False,True,'brake','',0] and abs(row['stock'][1]-1.8)<1e-9 and row['stock'][2]==0
  assert delta(row['tide'][6:9],[-90.02,-25.306,-196.22])<.001
 atRest(m['entry'])
 atRest(m['ready'])
 assert all(delta(x['xyz'],centre)<=1.36 and abs(x['xyz'][1]-centre[1])<.05 for x in f+marks)
 assert all(x['n']-y['n']==x['fixed'] for y,x in zip(f,f[1:]))
 assert not jumps and not any(x['adaptive']or x['size']!=[844,390]for x in f)
 assert all(x['tide'][1]and x['tide'][9]==f[0]['tide'][9]and x['tide'][5]=='signal' for x in f+marks)
 assert all(x['tide'][4]>=0 and abs(x['stock'][1]-1.8-x['tide'][4])<1e-8 and
    abs(x['tide'][6]+90.02+x['tide'][4])<.0001 and abs(x['tide'][7]+25.306)<.0001 and abs(x['tide'][8]+196.22)<.0001 for x in f+marks)
 assert all(abs(y['stock'][1]-x['stock'][1])<=.12 and y['stock'][1]>=x['stock'][1] for x,y in zip(f,f[1:]))
 assert clicks==(['close','call','stop-tide','close'] if kind=='station' else ['call'])
 for target in (['call','stop-tide'] if kind=='station' else ['call']):
  button=a[target];assert min(button['height'],button['width'])>=44
  trail=[v for v in actions if v[2]==target]
  assert [v[1]for v in trail]==['pointerdown','pointerup','click']
  for v in trail:
   for p,b,length in [(4,'x','width'),(5,'y','height')]:assert button[b]<=v[p]<=button[b]+button[length]
 callN=next(v[0]for v in actions if v[1]=='click'and v[2]=='call')
 assert all(not x['tide'][0]and x['stock'][2]==0 and abs(x['stock'][1]-1.8)<1e-9 for x in f if x['n']<=callN)
 dep=m['departed']
 assert dep['n']>callN and dep['stop']and dep['tide'][:4]==[True,True,'power','']and dep['stock'][1]>1.86 and dep['stock'][2]>.1
 assert any(x['n']>callN and x['tide'][0]and x['stock'][2]>.1 for x in f)
 summary.update(callStep=callN,firstMovingStep=next(x['n']for x in f if x['stock'][2]>0),sEntryM=f[0]['stock'][1],
   sEndM=f[-1]['stock'][1],travelM=f[-1]['tide'][4],lastVelocityMps=f[-1]['stock'][2],
   platformDistanceMaxM=max(delta(x['xyz'],centre)for x in f),diagnosticsAtEntry=m['entry']['css'])
 if kind=='station':
  assert downs==['ControlLeft','KeyW','Escape','Escape']
  atRest(m['saved'])
  assert m['saved']['n']>m['settled']['n']and m['settled']['n']-m['released']['n']>=48
  assert delta(m['ready']['xyz'],[-94.5,29.068896,-194.057755])<.001
  step=delta(xz(m['ready']['xyz']),xz(m['settled']['xyz']))
  assert .05<step<1.36
  brake=next(v[0]for v in actions if v[1]=='click'and v[2]=='stop-tide')
  assert dep['n']<=brake<m['halt']['n']
  assert any(x['n']>brake and x['tide'][2:4]==['emergency','user-stop'] for x in f)
  last=m['savedAtHalt']
  assert last['n']-m['halt']['n']>=48 and last['stock'][1]>dep['stock'][1]
  for x in [x for x in f+marks if x['n']>=m['halt']['n']]:
   assert x['stock']==last['stock'] and x['stock'][2]==0 and not x['call'] and not x['stop']
   assert x['tide'][:4]==[False,True,'brake','user-stop'] and x['tide'][6:9]==last['tide'][6:9]
  assert m['saved']['saved']['position']==last['saved']['position']
  summary.update(walkXZChordM=step,stopInputStep=brake,stoppedAt=m['halt']['n'],heldSteps=last['n']-m['halt']['n'])
 else:
  assert not downs and callN>=m['stableCold']['n']>=m['ready']['n']+48
  atRest(m['stableCold'])
  assert m['requestedAgain']['stock'][1]>dep['stock'][1] and m['requestedAgain']['tide'][0] and not m['requestedAgain']['tide'][3]
  summary['stableAfterReadySteps']=m['stableCold']['n']-m['ready']['n']
 return summary
def verify(data,meta):
 assert meta['source']=='c904e5237d2bdf7475369a4d2f63e4f299c8aaa3604ed359727206854fd96513'
 assert meta['web']=='84b734187b5d1213b64965e5cae3a1ad08b603a232fc51af2a4362e9a13f90cb'
 assert meta['runtime']=='056657a817c8d2ccd6a0942f0b09e3c93abc599b943dadbb40014b19e499a91c'
 assert meta['loader']=='e5610cbb69c84a71b6b82b2be56aaf1bbc11fb2df9240c75741f478800ce75ec'
 assert meta['sourceFiles']==854 and meta['sourceLocks']==73 and meta['flags']==38 and meta['effective']==55
 assert len(meta['inventory'])==meta['runtimeCount']==120 and not meta['previewScope']
 inv={x['name']:x for x in meta['inventory']}
 assert len(inv)==120 and inv['play.mjs']['sha256']==meta['loader'] and inv['web.manifest.json']['sha256']==meta['web']
 for label,count,digest in [('web/',101,meta['web']),('runtime/',17,meta['components'])]:
  members=[dict(name=k[len(label):],bytes=x['bytes'],sha256=x['sha256'])for k,x in sorted(inv.items())if k.startswith(label)]
  assert len(members)==count and sha(json.dumps(members,separators=(',',':'),ensure_ascii=False).encode())==digest
 results={k:summarize(data[k],k,meta)for k in ['empty','station','resume']}
 a,b,c=[data[k]for k in ['empty','station','resume']]
 assert stamp(a['start'])<stamp(a['end'])<stamp(b['start'])<stamp(b['end'])<stamp(c['start'])<stamp(c['end'])
 old,new=b['marks'][-1],c['marks'][0]
 assert c['initial']['initial']['position']==new['saved']['position']==old['saved']['position']
 saved=old['saved']['position'];assert saved['region']=='windstars.base.site.silver' and saved['layer']=='L0'
 assert abs(saved['yaw']-(-.705))<1e-8 and abs(saved['yaw']-b['marks'][0]['saved']['position']['yaw'])>.5
 # Legacy silver origin comes from the M02-63 test fixture and previous station survey.
 origin=[-144,29.068896-19.589317319238802,-12]
 coord=[q+p for p,q in zip(origin,saved['xyz'])]
 assert delta(coord,old['xyz'])<.001 and delta(coord,new['xyz'])<.001
 error=delta(old['xyz'],new['xyz']);assert error<.001 and c['deltaFromLastM']<.001
 assert all(delta(v['xyz'],old['xyz'])<.001 for v in c['frames'])
 assert old['stock'][1]-new['stock'][1]>.1 and all(abs(t-u)<1e-5 for t,u in zip(new['tide'][6:9],b['marks'][0]['tide'][6:9]))
 assert delta(old['tide'][6:9],new['tide'][6:9])>.1
 assert b['savedEndHash']==c['savedEndHash'] and len(b['savedEndHash'])==64
 assert b['checkpoint']==c['checkpoint']==b['legacyAtEnd']==c['legacyAtEnd']
 results['crossSession']=dict(positionErrorM=error,oldByteValues=8,candidateDigestSameAtBothFinalReads=True,playerRestored=True,vehiclePositionPersisted=False,
  sBeforeClose=old['stock'][1],sAtCold=new['stock'][1],worldFeet=new['xyz'],restoredYaw=saved['yaw'],vehicleBefore=old['tide'][6:9],
  vehicleAtCold=new['tide'][6:9],vehicleAfterNewClick=c['marks'][-1]['tide'][6:9],callMovedAgain=True)
 return results
def mutate(inputs,meta):
 tests=[
 ('empty','fresh'),('empty','initial.count'),('empty','map.travel'),('empty','map.layers.3.1'),
 ('empty','frames.0.level'),('empty','frames.1.active'),('empty','frames.2.ground'),('empty','frames.0.guard.4'),
 ('empty','frames.1.frame'),('empty','frames.2.solves'),('empty','marks.0.trialText'),('empty','marks.0.rig.0'),
 ('empty','marks.0.hud.0.3'),('empty','marks.7.anim'),('empty','inputs.3.3'),('empty','marks.11.saved.position.yaw'),
 ('station','marks.0.call'),('station','marks.4.stock.1'),('station','frames.4.old'),('station','frames.1.capsule'),
 ('station','inputs.14.2'),('station','marks.6.tide.3'),('station','marks.7.stock.1'),('station','marks.7.saved.position.xyz.2'),
 ('resume','initial.exact'),('resume','initial.initial.position.yaw'),('resume','seeded'),('resume','fresh'),
 ('resume','legacyAtEnd'),('resume','initial.copyCount'),('resume','marks.1.tide.6'),('resume','marks.1.stock.1'),
 ('resume','marks.0.xyz.1'),('resume','frames.2.xyz.0'),('resume','frames.2.preview'),('resume','marks.3.tide.1'),
 ('resume','marks.4.stock.1'),('resume','inputs.2.3'),('resume','closed'),('resume','errors'),('empty','marks.0.trialButtons.0.0'),('empty','marks.1.count'),
 ('empty','frames.10.fixed'),('station','marks.0.saved.adaptive'),('resume','marks.0.quality'),('resume','savedEndHash')]
 count=0
 for label,key in tests:
  data=copy.deepcopy(inputs);obj=data[label]
  path=[int(v)if v.isnumeric()else v for v in key.split('.')]
  for v in path[:-1]:obj=obj[v]
  k=path[-1];value=obj[k]
  obj[k]=(not value)if type(value)==bool else value+1 if type(value)in(int,float)else ['unexpected']if type(value)==list else 'unexpected'
  try:verify(data,meta)
  except AssertionError:count+=1
  else:raise ValueError('unrejected alteration '+label+' / '+key)
 return count
if __name__=='__main__':
 inputs={k:read(k+'.json')for k in ['empty','station','resume']}
 meta=read('preflight.json')
 results=verify(inputs,meta)
 if '--mutations'in sys.argv:results['rejectedAlterations']=mutate(inputs,meta)
 print(json.dumps(results,ensure_ascii=False,indent=2))
