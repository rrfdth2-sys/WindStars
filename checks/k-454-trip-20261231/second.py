"""Audit a second, explicitly separate Web document. Run prepare-second.py and prepare-high.py first."""
from audit import one,phases,xz,lengths
from seal import restore,here,read,render,sha,store_once
import collections,math,itertools,sys,json,hashlib
from shaft import check,ride,foot,brake,enabled
if not __debug__:raise RuntimeError()
def compare(a,b,x,y):
 assert a['slot'] and b['slot'] and a['hasLocation'] and b['hasLocation'] and not a['otherSlotCount'] and not b['otherSlotCount']
 keys=('stars','visits','quests','unlocked','enabled','prefs')
 changed=[k for k in keys if a['hashes'][k]!=b['hashes'][k]]
 return dict(separationM=math.dist(x,y),changedFields=changed,storedLocationByteEqual=a['hashes']['position']==b['hashes']['position'],
    counts=[a['counts'],b['counts']],checked=list(keys),otherSaveSlots=[a['otherSlotCount'],b['otherSlotCount']],
    fixedHigh=[k['quality']==2 and not k['adaptive'] for k in (a,b)],previous=x,restored=y,
    stableFieldsAndPositionWithin0p5m=not changed and math.dist(x,y)<.5)
def qa(label):
 a=restore('closed');old=a['frames'][-1];first=a['receipt']
 assert first['hold']=='guard advance 6 7493' and first['fresh'] and a['once']['exit']==1
 data=restore(label)
 p,rows,ev,touch,orders,status=[data[k]for k in ('receipt','frames','events','touch','orders','once')]
 drivers=read(here/'high-drivers.json');host=read(here/'host.json')
 assert all(sha((here/k).read_bytes())==v for k,v in drivers.items())
 assert status['exclusive'] and status['started'] and status['attempts']==1
 assert status['driver']==drivers['high.mjs'] and status['walk']==drivers['stick.mjs']
 assert status['browser']==a['once']['browser'] and p['browser']==first['browser']=='158.0.8127.0'
 assert p['source']==first['source']=='3a2fafd34ad403a461a095772144d1142f2a98225306765c323f5598e2dbc024'
 assert p['manifest']==first['manifest']==host['manifest']==status['input']=='029368e6c0c4ef63d3b366165e71f172850523d2460c030b5e493103d23f4917'
 assert p['launcher']==first['launcher']==host['privateLauncher']==status['launcher']=='a368ee16b4a75e511a948d7084efe49a5e6072cd146342893955da7eb598241f'
 assert p['viewport']==[800,400] and not p['fresh'] and p['documents']==1 and not p['errors'] and not p['missing']
 def event(k):return one([e for e in ev if e['name']==k])
 opts=event('ready')
 assert opts['coarse'] and opts['multi']>0 and opts['res']==[800,400,800,400] and opts['q']==2 and not opts['adaptive']
 assert event('document')['openWorld'] and event('document')['production'] and not event('document')['fresh'] and event('document')['high']
 assert not any(e['name']=='renavigation' for e in ev)
 assert orders[0]==read(here/'restart-lines.jsonl') and [e['actions']for e in ev if e['name']=='batch']==orders
 assert all(t['trusted'] and t['pointer']=='touch' for t in touch)
 by={r['n']:r for r in rows};assert len(by)==len(rows)
 keys=[t for t in touch if t['kind']=='click']
 def picked(name):return [t for t in keys if t['key']==name]
 def button(name):return one(picked(name))['n']
 def snap(k):return by[one([e['n']for e in ev if e['name']=='snapshot'and e['label']==k])]
 def seg(start,end):return [r for r in rows if start<=r['n']<=end]
 def stick(a,b):return [t for t in touch if t['key']=='stick' and t['kind']=='pointerdown'and a<=t['n']<=b]
 assert all(not t['off'] and t['under']==t['key'] for t in keys if t['key']!='stick' and t['key']!='run')
 reboot=event('reopen')
 fresh=by[reboot['n']]
 before=[e for e in a['events'] if e['name']=='progress'][-1]
 assert not reboot['fresh'] and reboot['n']<old['n'] and foot(fresh) and fresh['ground'] and reboot['position']==fresh['p']
 restored=compare(before['slot'],reboot['slot'],old['p'],fresh['p'])
 restored.update(previousSavedStep=before['n'],previousExitStep=old['n'],observedRestartStep=reboot['n'],restartIsNewSession=True)
 assert all(r['high'] and r['screen']==[800,400] and r['hp']==100 and not r['unsafe'] for r in rows)
 assert all(r['sealed'] and r['buffers']==[True,True] and r['guard']==[7784,5,2] and r['solver']==[r['n'],r['n'],0] for r in rows)
 assert all(r['car'][0]=='m02.ridge-tide' for r in rows)
 # The first state here is a direct six-field diagnostic. Only an active coach
 # can switch to a composite containing !host.busy(), never a PIN substitute.
 exceptional=[]
 for r in rows:
  assert r['closed']
  if all(r['closed']):continue
  assert r['closed']==[False,True,True] and r['service']=='m02.ridge-tide' and r['tide']['live'] and (r['busy'] or r['call'])
  assert not r['yard'] and r['coach']['brake']=='brake' and not r['coach']['v'] and not r['coach']['door'] and not r['coach']['lock']
  assert not r['coach']['donor'] and not r['coach']['shaft']
  exceptional.append(r['n'])
 pairs=list(zip(rows,rows[1:]))
 assert all(a['at']<b['at'] and 0<b['n']-a['n']<=6 for a,b in pairs)
 jumps=[(a['n'],b['n'],math.dist(a['p'],b['p'])) for a,b in pairs if math.dist(a['p'],b['p'])>1.8]
 milestones=[e for e in ev if e['name']=='milestone']
 assert len(set(e['k']for e in milestones))==len(milestones)
 digest=hashlib.sha256();prior=0
 for e in milestones:
  n=e['frames'];assert prior<=n<=len(rows) and rows[n-1]['n']==e['n']
  digest.update(b''.join(data['rawFrames'][prior:n]))
  assert e['hash']==digest.hexdigest() and e['touches']<=len(touch)
  prior=n
 steps={e['k']:e['n']for e in milestones}
 if label!='second-end':assert steps[label]==rows[-1]['n']
 else:assert status['exit'] is not None
 anchor=steps['station-start']
 assert not jumps and not picked('ws-land') and not picked('atlas') and not picked('L+1')
 assert enabled(by[anchor],'call') and foot(by[anchor]) and by[anchor]['ground'] and not by[anchor]['axis']
 assert math.dist(by[anchor]['p'],[-94.56,29.07,-194.12])<4.8
 out=dict(source=p['source'],web=p['manifest'],host=p['launcher'],profile='same isolated slot, separate boot',quality='fixed high',viewport=p['viewport'],
    browser=p['browser'],documents=p['documents'],fresh=p['fresh'],frameSteps=[rows[0]['n'],rows[-1]['n']],frames=len(rows),touch=len(touch),clicks=len(keys),
    observedGameTimeS=(rows[-1]['n']-rows[0]['n'])/60,observerWallS=(rows[-1]['at']-rows[0]['at'])/1000,
    solverBypasses=0,dualBuffers=True,newTrackM=0,guards=rows[0]['guard'],warpButtonSteps=[e['n']for e in picked('ws-land')],originalProfileRestart=restored,
    priorSessionIndependent=True,station=by[anchor]['p'],receiverStateWidths=sorted({len(r['closed']) for r in rows}),compositeBusySamples=len(exceptional),
    milestones=steps,driverPauses=[e for e in ev if e['name']=='pause'],obstacles=sorted(set(r['block']for r in rows if r['block'])),
    android='NOT RUN',windows='NOT RUN',hardwareFPS='NOT RUN')
 if 'high-call' in steps:
  called=button('rail/call')
  assert anchor<=called<steps['high-call'] and enabled(by[called],'call') and not by[called]['call']
  reply=next(r for r in rows if r['call'])
  assert reply['n']>called and reply['tide']['live'] and enabled(reply,'stop-tide') and not enabled(reply,'call') and foot(reply)
  out['dispatch']=dict(tap=called,firstAccepted=reply['n'],panel=reply['rail'],vehicle=reply['tide']['id'],body=reply['tide']['body'],initialS=by[called]['car'][1])
 if 'empty-rise' in steps:out['tideCart']=check(rows,steps,touch,ev)
 if label=='second-end':
  done=event('complete') if p.get('complete') else None
  if done:
   assert done['documents']==1 and done['n']<=rows[-1]['n']
   assert all(math.dist(r['p'],by[done['n']]['p'])<.03 and foot(r) and r['ground'] and not r['axis'] for r in rows if r['n']>=done['n'])
   assert not any(t['n']>done['n']for t in touch)
  out['runExit']=dict(exit=status['exit'],wallS=status.get('elapsedS'),hold=p.get('hold'),closedNormally=bool(done)and not p.get('hold') and status['exit']==0)
  if p.get('restart'):
   x=p['restart'];r=x['read'];n=p['lastN']
   assert x['existing'] and x['highEntry'] and x['errors']==0 and r['ground'] and r['cap'] and r['stick'] and not r['busy'] and r['high']
   assert r['guard']==[7784,5,2] and r['buffers']==[True,True] and r['solver']==[r['n'],r['n'],0]
   assert p['lastAt']==by[n]['p'] and r['n']<n
   result=compare(p['last'],x['stored'],p['lastAt'],r['position'])
   result.update(internalStep=[n,r['n']],sessionJournalPersistence='NOT CLAIMED',newEntry=True,testProfileOnly=True,
      beforeAndAfterPositionEqual=math.dist(p['lastAt'],r['position'])<.05)
   out['isolatedRestart']=result
  else:out['isolatedRestart']='NOT RUN'
 return out
if __name__=='__main__':
 if len(sys.argv)<2:raise SystemExit('python3 -B second.py <phase> [--write]')
 label=sys.argv[1];q=qa(label);f=here/label/'summary.json'
 if sys.argv[2:]==['--write']:store_once(f,render(q))
 assert read(f)==q
 print('Checked',label,q['frameSteps'],q['frames'],'frames',q['clicks'],'trusted clicks')
