"""Offline review of a single session. Preserve failed and absent checks as separate results."""
from pathlib import Path
from itertools import pairwise,groupby
from math import dist,hypot
from collections import Counter
import json,hashlib,lzma,re,sys
if not __debug__:raise SystemExit('enable assertions')
here=Path(__file__).resolve().parent
def sha(b):return hashlib.sha256(b).hexdigest()
def raw(k):return (here/k).read_bytes()
def obj(k):return json.loads(raw(k))
meta,scope,lease=obj('identity.json'),obj('stream.json'),obj('lease.json')
assert meta['web']=='61871e5a08240f0b2014306e0e886a54e9c8dc8874f5b91cf5b6464734653d3e' and meta['web']==lease['candidate']
assert meta['qaSource']=='906370fc1e32ea02dfb4cc3952fe2e159cd37da4e4099956779bed46de560c95'
assert meta['archive']=='6bdf95e59194e58b904df7e1d4355356fa6d8f6b3cadf911c34e581199a955af'
assert meta['base']=='a9e4a211a48fcca73199523e6539434be4a6cc77'and meta['count']==101 and meta['art']==70
assert sha(raw('island.mjs'))==lease['driver']and sha(raw('identity.json'))==lease['build']
assert lease['started']and lease['exclusive']and lease['attempts']==1 and sha(raw('lease.json'))==scope['lease']
xz=raw('island.jsonl.xz')
assert sha(xz)==scope['compressedSHA256']and len(xz)==scope['compressedBytes']
src=lzma.decompress(xz)
assert len(src)==scope['bytes']and sha(src)==scope['sha256']and src.endswith(b'\n')
events=[json.loads(b)for b in src.splitlines()]
assert len(events)==scope['events']
assert [e['ms']for e in events]==sorted(e['ms']for e in events)
def tags(k):return [e for e in events if e['tag']==k]
def one(k):v,=tags(k);return v
def seq(lst,k):return [v for v,_ in groupby(q[k]for q in lst)]
def pos(r):return (r['p'][0],r['p'][2])
def radius(v):return dist(pos(v),(-72,-86))
def ring(v):return dist(v['p'],(-72,40,-86))
def trace(a,b):return [v for v in frames if a['n']<=v['n']<=b['n']]
def length(v):return sum(dist(pos(a),pos(b))for a,b in pairwise(v))
def usable(v):return (v['quality']==2 and not v['adaptive'] and not v['unsafe']and v['hp']=='100%'
 and v['size']==[800,400]and v['buffers']==[True,True]and v['closed']==[True]*6
 and v['guard']==[7784,5,2] and v['solver']==[v['n'],v['n'],0]and not v['busy']and v['cap']and v['phase']=='walk')
def rested(v):return usable(v) and v['ground'] and not v['dialog'] and not v['axis']and v['anim']=='idle'and v['stick'][4]
def brief(v):return dict(n=v['n'],ms=v['ms'],p=v['p'],ground=v['ground'],horizontal=round(radius(v),4),toStop=round(ring(v),4),count=v['reward'])
def card(v,j):return v['visible']and v['hit']and v['layer']=='L0'and v['open']and '循星之旅'in v['text'] and (str(j)+' / 7')in v['text']
def progress(q,j):
 return(q['key']=='v2'and q['version']==2 and q['open']==['windstars.base.site.meadow']and q['stars']==[star]*j and q['visits']==[visit]*j and q['quests']==q['items']==0)
def mirror(v,j):
 return v['key']=='mirror'and v['open']==[0]and v['found']==[29]*j and v['sha256']==sha(json.dumps(dict(open=[0],found=[29]*j),separators=(',',':')).encode())
star='windstars.base.star.030';visit='windstars.base.trail.wind'
start=one('start')
assert start['fresh']and start['high']and start['source']==meta['qaSource']and start['launcher']==meta['launcher']and start['web']==meta['web']and start['profile']==meta['profile']
frames=tags('frame');byN={e['n']:e for e in frames}
def checkpoint(k):return byN[one(k)['n']]
assert len(frames)==len(byN)and all(b['n']>a['n']for a,b in pairwise(frames))
touch=tags('touch');clicks=[q for q in touch if q['kind']=='click'];byKey=lambda k:[q for q in clicks if q['key']==k]
notices=tags('notice');saves=tags('saved');writes=tags('write');cards=tags('journey')
result=dict(web=meta['web'],source=meta['qaSource'],raw=scope['sha256'],seconds=lease['elapsedS'],entry='one fresh high-quality production Web in Linux Chromium, isolated QA launcher test option',displaySamples=len(frames),touchEvents=len(touch))
opened=one('opened');ready=one('ready')
assert opened['entry'] and opened['fresh'] and opened['profileOnly']and opened['css'] and opened['browser']=='158.0.8127.0'
assert ready['ready']=='1'and ready['coarse']and ready['multi']>=1 and ready['gl']and ready['css']
assert not any(tags(k)for k in ('navigation','runtime','keyboard','removed'))
assert all(usable(v) for v in frames)
assert all(e['trusted']and e['touch']=='touch'and e['kind'] in ('pointerdown','pointerup','click')for e in touch)
def control(k):return 'map'if k=='radar'else k
assert all(control(e['key'])==control(e['under'])for e in touch)
trueEvents=[]
for x in touch:
 if x['key']!=x['under']:
  assert x['kind']=='pointerup'and x['key']=='map'and x['under']=='radar'
  trueEvents.append(dict(n=x['n'],event=x['kind'],target=x['key'],elementFromPoint=x['under']))
pairs=[]
for i,g in groupby(touch,key=lambda e:e['id']):
 taps=list(g)
 assert [t['kind']for t in taps]in (['pointerdown','pointerup','click'],['pointerdown','pointerup'])
 assert len({(control(t['key']),t['x'],t['y'])for t in taps})==1
 if len(taps)<3:assert taps[0]['key']=='stick'
 pairs.append(taps)
assert len(pairs)==len({v[0]['id']for v in pairs})
inputs=[control(g[0]['key'])for g in pairs]
assert inputs[:5]==['map','L+1','atlas','ws-land','stick']
assert inputs.count('atlas')==inputs.count('ws-land')==1
assert len(byKey('ws-land'))==1
assert not [k for k in inputs if k not in ('map','L+1','atlas','ws-land','stick','L0','close')]
assert all(t['enabled']for t in tags('tap'))
assert all((k['x'],k['y'])==(g[0]['x'],g[0]['y'])for k,g in zip(tags('tap'),[s for s in pairs if s[0]['key']not in ('atlas','stick')],strict=True))
assert all((q['x'],q['y'])==(g[0]['x'],g[0]['y'])for q,g in zip(tags('stick'),[s for s in pairs if s[0]['key']=='stick'],strict=True))
home=checkpoint('meadow');land=checkpoint('touchdown');outside=checkpoint('outside')
assert rested(home)and home['level'].startswith('L0')and dist(pos(home),(0,115))<.20 and home['reward']=='0'
assert card(cards[0],0)and cards[0]['stage']=='before'
assert saves[0]['stage']=='fresh'and saves[0]['main']['layer']=='L0'
assert saves[1]['stage']=='outside'and saves[1]['main']['layer']=='L+1'
for i,r in enumerate(saves):
 j=int(i>=2)
 assert progress(r['main'],j)and mirror(r['legacy'],j)
 assert not r['backup']and not r['pre2']and r['count']==str(j)
assert saves[0]['legacy']==saves[1]['legacy']
spot=one('pick');r=spot['rect']
expected=(58+((spot['x']-r['x'])/r['width']-.5)*510/1.38,-93+((spot['y']-r['y'])/r['height']-.5)*510/1.38)
assert spot['base']=='true'and dist(expected,(spot['v'][0],spot['v'][2]))<.000001
assert spot['preview']=='传送至 L+1 · X %.1f / Z %.1f'%expected
assert (spot['x'],spot['y'])==(pairs[2][0]['x'],pairs[2][0]['y'])
assert 6.45<spot['d']<8.13 and dist(expected,pos(land))<.15
assert land['ground']and rested(outside) and outside['n']>=land['n']+12
assert ring(land)>6 and 6.4<radius(outside)<8.5 and outside['reward']=='0'
assert dist(pos(land),pos(outside))<.1
gaps=[(a['n'],b['n'])for a,b in pairwise(frames)if b['n']-a['n']>6]
jumps=[(a['n'],b['n'])for a,b in pairwise(frames)if dist(pos(a),pos(b))>1]
assert len(jumps)==1 and jumps[0][0]<=byKey('ws-land')[0]['n']<jumps[0][1]<=land['n']
zone=[v for v in frames if v['n']>=jumps[0][1]]
assert all(v['level'].startswith('L+1') and radius(v)<8.5 and abs(v['p'][1]-40)<.16 for v in zone)
assert all(v['reward']=='0'and ring(v)>6 for v in zone if v['n']<=pairs[4][0]['n'])
notGround=[v for v in zone if not v['ground']]
assert all(v['ground']for v in frames if v['n']>=land['n'])
assert all(abs(v['p'][1]-land['p'][1])<.08 for v in zone if v['n']>=land['n'])
settling=max(abs(v['p'][1]-land['p'][1])for v in zone if v['n']<=land['n'])
result.update(inputControls=inputs,trustedEvents=len(touch),mapCapture=trueEvents,initialHop=spot['preview'],outside=brief(outside),landing=brief(land),jumps=jumps,
 strictEveryGrounded='FAIL'if notGround else'PASS',offGround=[brief(v) for v in notGround],observedLandingDeltaM=round(settling,6),
 strictSixStepGap='FAIL'if gaps else'PASS',displayGaps=gaps,standingSamples=sum(v['n']>=land['n']for v in frames))
if '--require-all-grounded'in sys.argv:assert not notGround,'off-ground displayed steps '+str([v['n']for v in notGround])
if '--require-max-six'in sys.argv:assert not gaps,'display gaps '+str(gaps)
# Inspect the actual order of game notices and writes. Record only summaries of test data.
def seen(q):return q.get('visits')==[visit]
def earned(q):return q.get('stars')==[star]
firstStop,=[q for q in notices if '渡风台'in q['text']]
firstStar,=[q for q in notices if '星光'in q['text']]
assert '龙翼已充能'in firstStop['text']and'1 / 7'in firstStop['text']
assert firstStar['text'].replace(' ','')=='星光+1'
assert firstStar['style']==firstStop['style']=='1'
assert firstStop['n']<firstStar['n']and ring(firstStop)<=6 and radius(firstStar)<1.8 and abs(firstStar['p'][1]-41.16)<3
assert radius(firstStop)>1.8
assert seq(zone,'reward')==['0','1']
assert all(v['wing']=='100%' for v in zone)
assert 'run'in {q['anim'] for q in trace(outside,firstStar)}
assert all(q['ground']and q['axis']for q in trace(firstStop,firstStar))
assert any(q['reward']=='1'and radius(q)<1.8 for q in zone)
v2=[r for r in writes if r['key']=='v2'];legacy=[r for r in writes if r['key']=='mirror']
assert all(r['layer']=='L+1' and r['version']==2 and not r['quests']and not r['items'] and r['open']==['windstars.base.site.meadow']for r in v2)
assert seq(v2,'visits')==[[],[visit]]and seq(v2,'stars')==[[],[star]]
assert seq(v2,'region')==['windstars.base.site.meadow']
firstV=next(w for w in v2 if seen(w));firstS=next(w for w in v2 if earned(w))
assert not firstV['stars']and firstS['visits']==[visit]
assert v2.index(firstV)<v2.index(firstS)
assert len(legacy)==1 and mirror(legacy[0],1)
assert legacy[0]['before']==saves[0]['legacy']['sha256']
assert all(a['sha256']==b['before']for a,b in pairwise([saves[0]['main'],*v2]))
assert all(w['len']>0 and len(w['sha256'])==64 for w in writes)
assert all(r['main']['sha256'] in [v['sha256']for v in v2]for r in saves[1:])
assert len(cards)>=2 and len(saves)>=3
assert all(r['legacy']['sha256']==legacy[0]['sha256']and r['main']['layer']=='L+1'for r in saves[2:])
assert all(card(q,1) for q in cards[1:])
assert [q['stage']for q in cards[:2]]==['before','reward']
assert [q['stage']for q in saves[:3]]==['fresh','outside','reward']
assert cards[0]['n']<firstStop['n']<firstStar['n']<=cards[1]['n']
assert all('流灯茶棚'in q['text']for q in cards)
firstRest=checkpoint('first-rest')
assert rested(firstRest) and radius(firstRest)<1.8
assert pairs[4][0]['n']<firstStop['n']<firstStar['n']<=pairs[4][1]['n']<=firstRest['n']
assert firstRest['n']<=cards[1]['n']
assert all(r['ground']and r['reward']=='1'for r in [firstRest])
assert len(tags('chart'))==len(cards)
assert [q['layer']for q in tags('chart')]==['L0']+['L+1']*(len(cards)-1)
def part(stage,a,b):
 run=trace(a,b)
 return dict(leg=stage,first=a['n'],last=b['n'],chordsM=round(length(run),4),samples=len(run),
  sampledGrounded=all(v['ground']for v in run),minRadiusM=round(min(map(radius,run)),4),maxRadiusM=round(max(map(radius,run)),4),
  finish=brief(b))
legs=[part('first',outside,firstRest)]
result.update(firstVisit=firstStop,firstStar=firstStar,visitWrite=firstV,starWrite=firstS,compatibility=legacy[0],v2Writes=len(v2),
 wingHUD='100% throughout sampled island frames; numerical gain not demonstrated',journey=cards,visits=[visit],stars=[star],
 writeTransition='0 visits / 0 stars -> 1 / 0 -> 1 / 1',firstReward='PASS for same-session HUD, map, v2 and v1 mirror')
# The ring has 9 m of solid floor. Reject unexplained jumps and controls.
assert max(dist(pos(a),pos(b)) for a,b in pairwise(zone))<.49
assert all(v['n']<=pairs[4][0]['n'] or v['ground']for v in zone)
assert all(q['n']>=jumps[0][1] and q['ground']and not q['dialog']for q in touch if q['key']=='stick')
assert all(r['phase']=='walk'and r['hp']=='100%'and not r['busy']for r in zone)
assert all(v['anim']in ('idle','run','brake','start','turn','walk')for v in zone if v['n']>=land['n'])
assert all(t['ms']<s['ms'] and t['n']<=s['n'] for t,s in zip([firstStop,firstStar],[firstStar,one('first-rest')]))
for a in [firstStop,firstStar]:
 b=byN[a['n']]
 assert dist(a['p'],b['p'])<.001 and b['ground']
assert firstV['ms']<firstS['ms'] and firstS['ms']<=legacy[0]['ms']<saves[2]['ms']
assert writes.index(firstV)<writes.index(firstS)<writes.index(legacy[0])
assert all(visit not in r.get('visits',[])and star not in r.get('stars',[])for r in writes if r['ms']<pairs[4][0]['ms'])
assert all(len(w['stars'])<=1 and len(w['visits'])<=1 for w in v2)
assert all(v['stars']==[star]and v['visits']==[visit]for v in v2[v2.index(firstS):])
assert all(r['main']['sha256']==[z for z in v2 if z['ms']<=r['ms']][-1]['sha256']for r in saves[1:])
result.update(allSamplesGroundedAfterLanding=True,peakChordM=round(max(dist(pos(a),pos(b))for a,b in pairwise(zone)),5),firstStopRadiusM=round(radius(firstStop),5),firstStarRadiusM=round(radius(firstStar),5))
complete=one('complete');closed=one('closed')
assert lease['exit']==0 and not tags('hold')and lease['elapsedS']<1500
assert all(not q[k]for q in (complete,closed)for k in ('filesChosen','downloads','navigations','errors'))
assert closed['closed']and closed['disconnected']and closed['expectedOnly']and not closed['exportsMade']
assert complete['revisit']==one('budget')['revisit']
if complete['revisit']:
 assert inputs==['map','L+1','atlas','ws-land','stick','map','L0','close','stick','stick','map','L0']
 assert len(cards)==3 and len(saves)==4 and cards[2]['stage']==saves[3]['stage']=='revisit'
 # Map pauses simulation. The driver's resume notification can still describe the
 # pre-chart frame. Use the independent frame *at the next real touch* for walking.
 assert cards[1]['ms']<pairs[7][-1]['ms']<pairs[8][0]['ms']and not pairs[8][0]['dialog']
 resume=byN[pairs[8][0]['n']];away=checkpoint('leave-rest');again=checkpoint('return-rest')
 assert resume['ms']>pairs[7][-1]['ms']and resume['ms']<=pairs[8][0]['ms']and dist(pos(resume),pos(pairs[8][0]))<.001
 assert firstRest['n']<=cards[1]['n']<resume['n']<away['n']<again['n']<=cards[2]['n']
 assert all(rested(v)for v in (resume,away,again))
 assert dist(pos(resume),pos(firstRest))<.1 and radius(resume)<1.8
 assert 6<radius(away)<8.5 and ring(away)>6
 assert radius(again)<1.8 and abs(again['p'][1]-41.16)<3
 assert all(v['reward']=='1'and v['ground']for v in trace(resume,again))
 assert all(tags('stick')[k]['leg']==name for k,name in enumerate(['first','leave','return']))
 for s,t0,t1 in [(8,resume,away),(9,away,again)]:
  assert t0['n']<=pairs[s][0]['n']<pairs[s][1]['n']<=t1['n']
  assert length(trace(t0,t1))>4.2 and any(v['axis']for v in trace(t0,t1))
 assert len([v for v in notices if v['n']>=resume['n']and ('龙翼已充能'in v['text']or'星光'in v['text'])])==0
 assert saves[2]['legacy']==saves[3]['legacy']
 assert all(progress(r,1)for r in v2[v2.index(firstS):])
 legs.extend([part('leave',resume,away),part('return',away,again)])
 result.update(revisit='PASS on foot outside both radii and back in, same browser session',oneVisitNotice=True,oneStarNotice=True,compatibilityRewardWrites=1)
else:
 assert inputs==['map','L+1','atlas','ws-land','stick','map','L0']
 assert len(cards)==2 and len(saves)==3
 result.update(revisit='NOT RUN / elapsed time')
result.update(legs=legs,observedWalkXZMetres=round(sum(length(trace(byN[p['first']],byN[p['last']])) for p in legs),4),
 sumOfStepIntervals=sum(p['last']-p['first']for p in legs),
 closed=closed,storage='v2 localStorage and compatibility mirror confirmed in this session, not verified after reopening',
 notRun=['browser restart and reloading this location','real user saves or import/export','Android or Windows hardware','hardware frame rate','full pilgrimage or transport','wing refill starting below maximum'])
print(json.dumps(result,ensure_ascii=False,indent=1))
