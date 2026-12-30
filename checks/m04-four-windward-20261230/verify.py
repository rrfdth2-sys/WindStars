"""Offline consistency check. Does not run the game, replay a walk or access private files."""
from pathlib import Path
import hashlib,json,math,statistics,sys
if not __debug__:raise RuntimeError('assertions required')
d=Path(__file__).resolve().parent
read=lambda k:(d/k).read_bytes()
doc=lambda k:json.loads(read(k))
sha=lambda k:hashlib.sha256(read(k)).hexdigest()
entry=doc('entry.json')
coverage=doc('coverage.json')
assert sha('entry.json')=='2fc7f6a6a09e2236634a5b25fa7188a41f6c520a0fac140c65cc4f7d9f04118e'
assert sha('coverage.json')=='927a4ed6a327607aba9436f7f4cc3c7cdbf42347393f2eb15c359dc7fd57041f'
assert entry['base']=='e37e8827227d66160aa8c371456c0f81b2f62a51' and entry['counts']==[873,99,12]
assert entry['verify']=='OK 101 '+coverage['manifest'] and entry['native']==coverage['sources']['native']['sha256']
assert [s['status']for s in coverage['web'].values()]==['COMPLETE','HOLD','COMPLETE','COMPLETE']
assert coverage['bytes']==447720 and [r['faces'] for r in coverage['resources']]==[3544,187]
assert sha('once.sh')=='36f8c6229b7b59be9324221c6a0afe74fc1e94ca6e0621ad020fd1e37c47cb81'
assert sha('web.log')=='34a40499b7a7a407dbdb19b24211ae1600dab807a0d00b9e0e2ad0ec69c4b0b4' and read('web.exit')==b'0\n'
w=doc('web.json')
assert sha('web.json')==coverage['sources']['windward']['sha256']
assert sha('visit.mjs')==w['driver']=='d2edddb7acd58cfdaaf4049bdf7cf10c11640bc0a8edac9830f261371e526af2'
driver=read('visit.mjs').decode()
assert not any(k in driver for k in ('readPixels','toDataURL','localStorage','sessionStorage','game.warp','dispatchEvent'))
assert driver.count('page.screenshot(')==1 and driver.index('page.screenshot(')>driver.index("result.status='COMPLETE';dump()")
assert w['entry']=='https://appassets.androidplatform.net/index.html' and w['manifest']==entry['manifest']
assert w['status']=='COMPLETE' and w['closed'] and w['fresh'] and not w['errors'] and 'failure' not in w
assert w['images']=={} and w['frameError']=='TimeoutError' and not (d/'return.jpg').exists()
assert w['viewport']==dict(width=800,height=450) and w['loaded']==89 and w['stages'][-1]['name']=='complete'
events=w['events']
assert len(events)==20 and all(e['trusted'] for e in events)
assert [e['type'] for e in events]==['keydown','keyup','click','click']*2+['keydown','keyup']+['keydown','keyup','click','click']*2+['keydown','keyup']
for kind in ['keydown','keyup']:assert [e['key'] for e in events if e['type']==kind]==['Key'+k for k in 'MMWMMS']
assert [r['steps'] for r in events]==[48]*4+[62]*4+[65,137]+[191]*4+[251]*4+[257,329]
assert '星落山峰' in w['preview']==events[3]['caption'] and events[2]['layer']=='L+1' and events[3]['id']=='site-3'
assert [p['word']for p in w['prompts']]==['沿金环看偃松','金色长穗','冰蓝星花']
for click,p in zip((7,13,17),w['prompts']):
 e=events[click]
 assert events[click-1]['id']=='wayNavigate' and e['guide']=='pine' and e['steps']==p['steps']
 assert e['caption'] in p['buttons'] and p['word'] in e['caption']
 if click>7:assert p['caption'].startswith('松梢向哪一簇花偏？') and p['buttons'][:2]==['? 金色长穗','? 冰蓝星花']
path=w['path']
assert len(path)==62 and [r['steps'] for r in path if r['paper']]==[48,62,191,251]
assert [r['steps'] for r in path if not r['ground']]==[50]
for r in path:
 assert r['buffers']==[1,1] and r['locked'] and r['restored']==r['steps']
 assert not any(r.get(k) for k in ('bypass','fallback','busy','reject','lost'))
 assert r['quality']==2 and not r['auto'] and r['canvas']==[800,450]
 assert r['renderer']['calls']>0 and r['renderer']['triangles']>0 and r['bodies']==627
assert [s['steps'] for s in path]==sorted(s['steps'] for s in path)
stamp='已收录 · 风写在松梢'
stage=[('spawn',42,''),('summit',56,''),('guide',62,'向西南穿过金环'),('watch',131,'站稳看松梢'),
       ('question',191,'步行导航里答题'),('look again',192,'再看看树梢向哪簇花偏'),('second question',245,'步行导航里答题'),
       ('return instruction',257,'顺原路回圆心'),('returned',335,stamp)]
assert [s['label']for s in w['states']]==[k for k,n,t in stage]
states={s['label']:s for s in w['states']}
idx={}
for key,n,t in stage:
 s=states[key]
 assert s['steps']==n and t in s['route'] and s['ground'] and not s['paper']
 idx[key]=path.index({k:v for k,v in s.items()if k!='label'})
assert list(idx.values())==sorted(idx.values()) and states['spawn']['title']=='风语草原'
assert states['summit']['level'].startswith('L+1') and states['summit']['p']==states['guide']['p']
# A menu can open and close during one simulation step. Start at the actual guidance row.
walk=[r for r in path[idx['guide']:idx['returned']+1]if not r['paper']]
assert len(walk)==48 and all(r['level'].startswith('L+1') and r['title']=='星落山峰'for r in walk)
assert all(r['ground'] and abs(r['p'][1]-78.312)<.45 for r in walk)
assert sorted(set(r['colliders'] for r in walk))==[19613,19622]
assert all(0<b['steps']-a['steps']<=6 and math.dist(a['p'],b['p'])<.55 for a,b in zip(walk,walk[1:]))
home=entry['plan']['origin']
yaw=math.atan2(-home[0],home[2])
sn,cs=math.sin(yaw),math.cos(yaw)
along=lambda p:(p[0]-home[0])*sn-(p[2]-home[2])*cs
side=lambda p:(p[0]-home[0])*cs+(p[2]-home[2])*sn
dist=lambda p,q:math.dist(p[::2],q[::2])
length=lambda rows:sum(dist(a['p'],b['p'])for a,b in zip(rows,rows[1:]))
target=[home[0]+entry['plan']['walk']*sn,home[1],home[2]-entry['plan']['walk']*cs]
assert all(dist(states[k]['p'],target)<.96 for k,_,_ in stage[3:-1])
assert dist(walk[-1]['p'],home)<1.08
out=[r for r in walk if r['steps']<=191]
back=[r for r in walk if r['steps']>=257]
assert all(along(a['p'])<=along(b['p']) for a,b in zip(out,out[1:]))
assert all(along(a['p'])>=along(b['p']) for a,b in zip(back,back[1:]))
assert all(r['p'][::2]==out[-1]['p'][::2] for r in walk if 149<=r['steps']<=257)
assert max(abs(side(r['p']))for r in walk)<.001
assert [r['steps']for r in walk if '再看看树梢' in r['route']]==[192]+list(range(197,245,6))
assert [r['steps']for r in walk if '答题' in r['route']]==[191,245,251]
assert [r['steps']for r in walk if '在圆台中心站稳收录' in r['route']]==[317,323,329]
assert [r['steps']for r in path if r['route']==stamp]==list(range(335,366,6))
assert abs(length(walk)-length(out)-length(back))<1e-9
stats=coverage['web']['windward']
assert length(walk)==stats['metresXZ'] and 10.68<length(walk)<10.69
for key in ('calls','triangles'):
 v=[r['renderer'][key]for r in walk]
 assert [min(v),statistics.median(v),max(v)]==stats['wholeScene'][key]
diff={}
for key,label in [('guide','guide'),('question','view'),('look again','retry'),('return instruction','solve'),('returned','back')]:
 old=coverage['solo']['checkpoints'][label]
 diff[key]=math.dist(states[key]['p'],old['p'])
 assert diff[key]<(.24 if key=='returned'else .001)
gate=dict(scope='One fresh offline diagnostic Web session at the summit only. Screenshot timeout after the stamp. No handset or visual sign-off.',
 base=entry['base'],manifest=w['manifest'],raw=sha('web.json'),driver=w['driver'],guard='flock -n plus active renderer check',
 attempts=1,exit=0,status=w['status'],trustedInputs=len(events),samples=len(path),ungroundedSamples=[50],quality=2,adaptive=False,
 canvas=walk[0]['canvas'],guards='Both buffers and closed receiver at every sample. No fallback or bypass.',
 route=dict(first=62,stamp=335,firstMenu=191,retry=192,secondMenu=251,walkSamples=len(walk),maxStepGap=6,
   toLookXZ=length(out),backXZ=length(back),totalXZ=length(walk),finalGapXZ=dist(walk[-1]['p'],home),
   maxSampleCrossTrackXZ=max(abs(side(r['p']))for r in walk),target=target,watchGapXZ=dist(target,out[-1]['p']),
   walkBodies=627,walkColliderCounts=sorted(set(r['colliders']for r in walk))),
 wholeSceneMinMedianMax=stats['wholeScene'],states=[{k:s[k]for k in ['label','steps','p','route','renderer']}for s in w['states']],
 cpuSoloPositionDifferencesXYZ=diff,postStampShot=w['frameError'])
if sys.argv[1:]==['--gate']:
 print(json.dumps(gate,ensure_ascii=False,indent=1))
 raise SystemExit(0)
assert len(sys.argv)==1 and doc('gate.json')==gate
checks=[line.split('  ')for line in read('SHA256SUMS').decode().splitlines()]
assert sorted(k for h,k in checks)==sorted(f.name for f in d.iterdir() if f.is_file()and f.name!='SHA256SUMS')
for h,k in checks:assert sha(k)==h
print('Windward Web PASS, %.3f m, stamp at 335. Post-stamp image HOLD. Four separate Web sessions, three stamps. Bower HOLD.'%length(walk))
