"""Report production launcher performance separately from controlled visual input checks."""
from score import *
from datetime import datetime
import subprocess
here=Path(__file__).resolve().parent
def read(p):return json.loads(p.read_bytes())
def elapsed(j):return round((datetime.fromisoformat(j['end'])-datetime.fromisoformat(j['start'])).total_seconds(),6)
def network(v):
 a=v['network']
 assert a['requestedOffline']and a['serviceWorkersBlocked'] and a['enforced']and a['checked']>=70
 assert not (a['foreign']or a['failures']or a['sockets'])
 return a
def real(path,proof,mode='fresh'):
 q=read(path/(mode+'.json'))
 assert q['mode']==mode and q['pass']and q['code']==0 and q['closed']and not q['errors']
 assert q['boot']==proof['launcher']and q['command']=='node play.mjs --high'
 assert q['assetCount']>=70 and q['engine']
 a,b=q['states'][0],q['states'][-1]
 for r in q['states']:
  assert r['guard']==[5,2,7784,106,True,True]and not r['fallback']
  assert r['quality']==2 and not r['adaptive'] and not r['lost']and r['closed']
  assert r['canvas']==[844,390]
 dt=(b['wall']-a['wall'])/1000
 count=b['serial']-a['serial']
 steps=b['n']-a['n']
 sample=[x for x in q['frames']if a['serial']<x['serial']<=b['serial']]
 assert len(sample)==count and count>0 and steps>0 and dt>0
 assert all(x['pins']and not x['fallback'] and x['fixed']==x['solverCalls'] for x in sample)
 assert sum(x['solverCalls']for x in sample)==steps
 eventTicks=[e[:4] for e in b['events']if e[2]in ('KeyS','Escape','call','stop-tide','board','exit')]
 events=[e[1:4]for e in b['events']if e[2]in ('KeyS','Escape','call','stop-tide','board','exit')]
 if mode=='fresh':
  assert ['keydown','KeyS',True]in events and ['keyup','KeyS',True]in events and ['keydown','Escape',True]in events
  assert q['distance']>.5 and b['save'] and b['ground']and b['free']
 show=lambda x,y:round((b['cpu'][x]-a['cpu'][x])*1000/y,5) if x in a['cpu']and x in b['cpu']else None
 return dict(version=q['engine'],opaqueTraceHash=filehash(path/(mode+'.json')),observer=q['audit'],web=proof['manifest'],launcher=q['boot'],
   visual=dict(viewport=a['canvas'],driver=a['graphics'],quality=2,adaptive=False,assets=q['assetCount'],navigatorOffline=[z['offline']for z in q['states']],requests=network(q)),
   durationWithLaunch=elapsed(q),range=[a['label'],b['label']],seconds=round(dt,6),solvesByCounter=steps,simSeconds=round(steps/60,6),
   simPerWall=round(steps/60/dt,6),measuredFrames=count,measuredFps=round(count/dt,6),sumOfRecordedSolves=sum(x['solverCalls']for x in sample),
   ms={key:pair([x[key]for x in sample]) for key in ['raf','frame','sim','solver','render','readMs']},
   cpuMeanMsPerRecordedFrame={k:show(k,count) for k in ['ThreadTime','ProcessTime','TaskDuration','ScriptDuration']},
   sampledHeapMiB=[round(x['cpu']['JSHeapUsedSize']/1048576,3) for x in (a,b)if 'JSHeapUsedSize'in x['cpu']],
   totalColliders=[a['colliders'],b['colliders']],guardAtEnd=b['guard'],queries=b['queries']-a['queries'],fullIndexes=b['full']-a['full'],
   eventTicks=eventTicks,events=events,walkM=round(q['distance'],4)if 'distance'in q else None,stored=bool(b.get('save')),errors=len(q['errors']))
def controlled(path,proof,mode):
 m=read(path/'report.json')
 assert m['web']==proof['manifest']and m['boot']==proof['launcher']and m['status']=='CAPTURED'and m['errors']==0
 assert m['mode']==mode and m['measure']['controlled']and m['measure']['includesScreenshots']
 r=[json.loads(x) for x in (path/'frames.jsonl').read_text().splitlines()]
 assert len(r)==m['count'] and all(x['fixed']==x['solves']==6 and x['preserved']==8 and not x['fallback'] and x['buffers']==[True,True]and x['fleet']==[5,2]and x['active']==106 and x['total']==7784 for x in r)
 assert all(x['quality']==2 and not x['auto']and x['shadow']and [x['width'],x['height']]==[844,390]and not x['lost']for x in r)
 s=[x for x in r if x['n']>=48];a,b=s[0],s[-1];rows=s[1:];dt=m['measure']['wallSeconds'];steps=b['n']-a['n']
 assert a['n']==48 and steps==6*len(rows)and len(rows)==m['measure']['frames']
 assert b['n']=={'tide':576,'rider':228,'walk':144}[mode]
 assert all(y['n']==x['n']+6 for x,y in zip(s,s[1:]))
 touches=[e[:4] for e in m['touches']if e[1]=='click']
 assert all(e[3]for e in touches)
 assert m['seen']>=70 and m['env']['quality']=='高' and m['env']['loop'] and m['env']['notPublic']
 assert all(row['hp']==100 and not row['jade']['firstFault']for row in s)
 markers={row['n']:row for row in s}
 if mode=='rider':
  assert touches==[[48,'click','board',True],[126,'click','exit',True]]
  assert not markers[102]['capsule'] and markers[102]['phase']=='ride' and markers[102]['busy']
  assert markers[180]['capsule']and markers[180]['phase']=='walk' and markers[180]['ground'] and not markers[180]['busy']
  assert b['canBoard']and m['back']<m['outward']and m['outward']>.06
 if mode=='tide':
  assert touches==[[48,'click','call',True],[408,'click','stop-tide',True]]
  assert markers[72]['tide']['calling']and markers[72]['stock'][2][2]>0
  assert markers[408]['points']['real']['locked']=='west' and markers[408]['stock'][2][2]>.5
  assert markers[492]['stock'][2][2]==0 and markers[492]['stock'][2]==b['stock'][2] and b['tide']['fault']=='user-stop'
 if mode=='walk':
  assert not touches and m['walkM']>.5 and b['ground'] and b['capsule']and not b['busy']
 def motion(t):
  return {k:t[k]for k in ('n','ground','capsule','phase','canBoard','body','masked','draw','tri','full','queries')}|dict(car=t['stock'][2][1:3] if t.get('stock') and len(t['stock'])>2 else None)
 visualSnapshots={k:motion(markers[v['n']])for k,v in m['shots'].items() if v['n'] in markers}
 return (dict(web=m['web'],launcher=m['boot'],observer=m['observer'],engine=m['browser'],files=m['seen'],errors=m['errors'],frameHash=filehash(path/'frames.jsonl'),
  touches=touches,visualSnapshots=visualSnapshots,travel={k:m[k] for k in ('outward','back','walkM')if k in m},legacyKeys=8,quality=2,adaptive=False,shadows=True,screen=[844,390],mode=mode,navigatorOffline=m['env']['offline'],requests=network(m),
  secondsWithLaunch=elapsed(m),secondsWithCaptures=round(dt,5),simSteps=steps,simSeconds=round(steps/60,6),simPerWall=round(steps/60/dt,6),
  scheduledCallbacks=len(rows),fullIndexes=b['full']-a['full'],queries=b['queries']-a['queries'],colliders=a['body'][0],rigidBodies=a['body'][1],
  guard=[a['active'],a['total']],ms={key:pair([x[key]for x in rows]) for key in ('solver','queryStep','queryOther','readMs','wall')},
  callbackCpuMs={k:pair([x['cpu'][i] for x in rows])for i,k in enumerate(m['cpu'])if all(x['cpu'][i]is not None for x in rows)},
  screenshotSteps={t:q['n']for t,q in m['shots'].items()}),s)
def collect(root,mode):
 arms=('A','E')
 proof={k:read(root/('web'+k)/'proof.json') for k in arms}
 if mode in ('fresh','brake'):
  dirs={k:root/('real'+k+'-'+mode+'-local')for k in arms}
  retry=mode=='fresh'and (root/'realA-fresh-retry').is_dir()
  if retry:dirs['A']=root/'realA-fresh-retry'
  q={k:real(dirs[k],proof[k],mode)for k in arms}
  assert q['A']['version']==q['E']['version']
  if retry:
   from entry_timeout import extended
   src=root/'entryLocal.cjs';long=root/'entryRetry.cjs'
   assert extended(src.read_bytes())==long.read_bytes()
   assert filehash(src)==q['E']['observer']and filehash(long)==q['A']['observer']
  else:assert q['A']['observer']==q['E']['observer']
  for k in arms:q[k]['entryScreenshotTimeoutMs']=300000 if retry and k=='A' else 90000
  return dict(method='Natural-clock high preset, local-only production launcher, Chromium network emulation offline. The navigator flag is recorded separately. Frame count from the game frame meter divided by real wall time between observed states, including UI and screenshot time. No claim of equal natural input length or hardware performance.',**q)
 paths={k:root/('screen'+k+'-'+mode) for k in arms}
 q={};s={}
 for k in arms:q[k],s[k]=controlled(paths[k],proof[k],mode)
 for name in ['engine','observer','touches','screen','screenshotSteps','scheduledCallbacks','legacyKeys','guard','simSteps']:
  assert q['A'][name]==q['E'][name],name
 pix=json.loads(subprocess.check_output(['node',here/'compare-frames.mjs',root/'Four/coach',paths['A'],paths['E']]))
 fields='n fixed solves fleet active total buffers quality auto shadow width height cam xyz ground rig body busy anim hp phase owner station revision capsule cart block motion shape stock jade tide points yard controls label canBoard dismount lift weather draw tri masked full'.split()
 diffs={field:sum(a.get(field)!=e.get(field)for a,e in zip(s['A'],s['E']))for field in fields}
 return dict(method='Controlled callbacks of 100 ms simulated each. Six actual solves per callback. Time includes screen capture and browser automation. No FPS.',A=q['A'],E=q['E'],
  matchedRows=len(s['A']),differences=diffs,equalStates=not any(diffs.values()),allWorldPixelsEqual=all(i['rgba']['changed']==0 for i in pix.values()),allCompositePixelsEqual=all(i['png']['changed']==0 for i in pix.values()),images=pix)
if __name__=='__main__':print(json.dumps(collect(Path(sys.argv[1]),sys.argv[2]),indent=2))
