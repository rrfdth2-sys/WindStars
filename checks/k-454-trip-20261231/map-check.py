"""Audit a second, explicitly separate Web document. Run prepare-second.py once first."""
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
def qa(label='map-hold'):
 a=restore('closed');old=a['frames'][-1];first=a['receipt']
 assert first['hold']=='guard advance 6 7493' and first['fresh'] and a['once']['exit']==1
 data=restore(label)
 p,rows,ev,touch,orders,status=[data[k]for k in ('receipt','frames','events','touch','orders','once')]
 drivers=read(here/'resume-drivers.json');host=read(here/'host.json')
 assert all(sha((here/k).read_bytes())==v for k,v in drivers.items())
 assert status['exclusive'] and status['started'] and status['attempts']==1
 assert status['driver']==drivers['resume.mjs'] and status['walk']==drivers['stick.mjs']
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

 assert label=='map-hold' and status['exit']==1 and p['hold'] and not p['complete']
 assert orders==[read(here/'restart-lines.jsonl')] and not any(e['name']=='batch'for e in ev)
 assert all(t['pointer']=='touch' and t['trusted']for t in touch)
 assert all(r['high'] and r['sealed'] and r['buffers']==[True,True] and r['closed'] and all(r['closed']) and
            r['hp']==100 and r['guard']==[7784,5,2] and r['solver']==[r['n'],r['n'],0] and not r['unsafe'] for r in rows)
 reopen=event('reopen')
 pos=reopen['position']
 before=[e for e in a['events'] if e['name']=='progress'][-1]
 result=compare(before['slot'],reopen['slot'],old['p'],pos)
 assert math.dist(old['p'],pos)<1.4 and not result['changedFields'] and all(result['fixedHigh'])
 assert all(math.dist(r['p'],pos)<.05 and not r['call'] and r['car'][2]==0 for r in rows)
 assert any(foot(r) and r['ground'] and enabled(r,'call')for r in rows)
 clicks=[t for t in touch if t['kind']=='click']
 assert clicks[-1]['key']=='ws-land' and clicks[-1]['n']==rows[-1]['n'] and '传送至 L+1' in event('pick')['preview']
 assert not any('rail/' in t['key']for t in touch)
 near=min((math.dist(pos,r['p']),r['n'])for r in a['frames']if r['n']>4429)
 return dict(profile='isolated slot from first walk, new process',restart=result,nearestPreviousSample={'step':near[1],'separationM':near[0]},
   browser=p['browser'],web=p['manifest'],host=p['launcher'],fixedHigh=True,frames=len(rows),noNewTrack=True,
   restoredCallEnabled=True,stage='HOLD / additional landing tap not confirmed',observedSteps=[rows[0]['n'],rows[-1]['n']],
   lastClickStep=clicks[-1]['n'],lastClick=event('pick')['preview'],hold=p['hold'],errors=p['errors'],
   laterSimulatedFrameObserved=False,dialogMessageObserved=False,travelClaimed=False,vehicleRequested=False,android='NOT RUN')
if __name__=='__main__':
 q=qa();f=here/'map-hold'/'summary.json'
 if sys.argv[1:]==['--write']:store_once(f,render(q))
 assert read(f)==q
 print('Checked',q['observedSteps'],q['stage'],q['restart']['separationM'])
