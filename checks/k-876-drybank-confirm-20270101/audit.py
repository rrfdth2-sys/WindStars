"""Audit digest-only production events. No browser or player archive is needed."""
from pathlib import Path
import hashlib,json,math,lzma,sys
if not __debug__:raise SystemExit('enable assertions')
here=Path(__file__).resolve().parent
def load(n):return json.loads((here/n).read_bytes())
def sha(data):return hashlib.sha256(data).hexdigest()
def short(b):return dict(bytes=len(b),sha256=sha(b))
def form(d):return json.dumps(d,separators=(',',':'),ensure_ascii=False).encode()
def need(rows,t):return [r for r in rows if r['tag']==t]
def one(rows,t,**filters):
 a,=[r for r in need(rows,t)if all(r.get(k)==v for k,v in filters.items())]
 return a
def store(rows,label):return one(rows,'store',label=label)
def xz(a,b):return math.hypot(a[0]-b[0],a[2]-b[2])
def check(s,count,quay=False):
 m=s['main']
 assert s['stars']==m['stars']==count and s['outside']==int(quay) and s['more']==int(quay) and s['pre2']is None
 assert m['schema']==2 and m['quality']==2 and not m['adaptive'] and m['layer']=='L0'
 assert m['unlocked']==1+int(quay) and not m['items'] and not m['quests'] and m['visits']==int(quay)
 assert m['fields']['stars']==sha(form(['windstars.base.star.001']if count else []))
 assert m['fields']['unlocked']==sha(form(['windstars.base.site.meadow']+(['windstars.base.site.quay']if quay else [])))
 assert m['fields']['visits']==sha(form(['windstars.base.trail.quay']if quay else []))
 assert s['mirror']==short(form({'open':[0,5]if quay else[0],'found':[0]if count else[]}))
def segment(label,script):
 raw=lzma.decompress((here/(label+'.jsonl.xz')).read_bytes())
 lease=load(label+'.lease.json')
 assert lease['attempts']==1 and lease['started'] and lease['exclusive']
 rows=[json.loads(s)for s in raw.splitlines()]
 assert all(r['ms']<=s['ms']for r,s in zip(rows,rows[1:]))
 assert one(rows,'driver')['sha']==sha((here/script).read_bytes())==lease['driver']
 assert one(rows,'driver')['input']==sha((here/'identity.json').read_bytes())==lease['identity']
 assert all(r['trusted'] or (r['key']=='saveFile'and r['kind']=='click') for r in need(rows,'ui'))
 assert all(r['valid']for r in need(rows,'ticket')+need(rows,'navigation'))
 assert all(r['source'] and r['correctName']for r in need(rows,'download'))
 assert all(r['closed']and r['disconnected']and not r['errors'] for r in need(rows,'closed'))
 missing=[x for x in need(rows,'write')if x['role']=='outside']
 if label=='journal':assert not missing
 else:
  assert len(missing)==1 and missing[0]['change']=='domStorageItemAdded'
  assert one(rows,'core-passed')['ms']<one(rows,'tap',selector='#site-5')['ms']<missing[0]['ms']<=store(rows,'quay-earned')['ms']
 assert all(x['role'] in ('main','mirror','backup') or x in missing for x in need(rows,'write'))
 assert all(r['quality']==2 and not r['adaptive'] and r['ready']=='1'and r['countVisible']and r['webgl2'] and r['coarse']for r in need(rows,'document'))
 assert all('WebGL 2' in r['version']and'SwiftShader' in r['renderer']for r in need(rows,'gl'))
 assert all(r['high'] and r['screen']==[800,400]and all(r['guards'])and r['solver']==[r['n'],r['n'],0]and r['owned']==[7784,5,2]for r in need(rows,'frame'))
 boot=[]
 for r in need(rows,'launch'):
  assert r['web']==meta['builds'][r['side']]['web'] and r['launcher']==meta['builds'][r['side']]['launcher']
  first=one(rows,'opened',boot=r['boot'])
  stop=one(rows,'closed',boot=r['boot'])
  gl=one(rows,'gl',boot=r['boot'])
  assert first['fresh']==r['fresh'] and not first['errorCount'] and first['version'] in meta['browser']
  boot.append(dict(boot=r['boot'],who=r['side'],fresh=r['fresh'],files=stop['files'],seconds=round((stop['ms']-r['ms'])/1000,3),canvas=gl['size']))
 docs=[]
 for r in need(rows,'document'):
  d=r['doc']; frames=[q for q in need(rows,'frame') if q['doc']==d]
  assert all(q['n']<z['n']for q,z in zip(frames,frames[1:]))
  docs.append(dict(doc=d,boot=r['boot'],samples=len(frames),first=frames[0]['n'],last=frames[-1]['n'],maxGap=max([q['n']-z['n']for z,q in zip(frames,frames[1:])]or[0])))
 return rows,dict(sha256=sha(raw),events=len(rows),ui=len(need(rows,'ui')),trustedTouches=sum(x['trusted']and x.get('type')=='touch'for x in need(rows,'ui')),delegatedFileClicks=sum(not x['trusted']for x in need(rows,'ui')),processes=boot,documents=docs,elapsed=lease['elapsedS'])
meta=load('identity.json')
assert meta['builds']['DryBank']['web']=='574e2a40605c3647f4a923c9104b78c85f83a2d3c0a764126ae6c4fca6fe28ee'
assert meta['builds']['Seat']['web']=='029368e6c0c4ef63d3b366165e71f172850523d2460c030b5e493103d23f4917'
for x in meta['builds'].values():
 assert x['appFiles']==120 and x['artCount']==70 and x['art']=='b2997732e85a4262860b20f54244222073d1f97d52fcbb3eb4178c9ba604e091'
 assert set(x['verify'].values())=={'OK 101 '+x['web']}
 assert x['sharedModules']==7 and x['main']=='e703aadceaf4cae5f5b46180b0dfe7c5c79038eeea714f23bbcb111ded304289'
star=[-4.95+3*math.sin(-1.35),0,106]
old,obs=segment('journal','run.mjs')
empty,picked=store(old,'old-empty'),store(old,'old-earned')
check(empty,0);check(picked,1)
assert xz(empty['p'],[0,0,115])<.2 and xz(picked['p'],empty['p'])>9
assert not empty['backup'] and not picked['backup']
fr=need(old,'frame')
hit=next(r for r in fr if r['stars'])
assert hit['ground']and xz(hit['p'],star)<1.8 and all(x['stars']==1 for x in fr if x['n']>=hit['n'])
assert any('星光  +1'in x['message']for x in need(old,'hud'))
def sticks(rows):
 q=[r for r in need(rows,'ui')if r['key']=='stick' and r['kind'].startswith('pointer')]
 assert all(r['type']=='touch'and r['trusted'] for r in q)
 assert [r['kind']for r in q]==['pointerdown','pointermove','pointerup']*(len(q)//3) and len(q)>0
 return len(q)//3
assert sticks(old)==1
oldWalk=one(old,'walk')
assert oldWalk['near']<1.8
out=dict(build=meta['builds']['DryBank']['source'],first=obs,star=dict(n=hit['n'],at=hit['p'],distance=xz(hit['p'],star),net=oldWalk['net'],stoppedAt=oldWalk['to'],mirror=picked['mirror']))
assert one(old,'hold')['location']=='run.mjs:273:2'
assert (here/'run.mjs').read_text().splitlines()[272].strip()=='assert(dist(source.p,out.main.p)<.12)'
source=store(old,'old-saved')
check(source,1)
file=one(old,'source-file')
assert source['main']==file['main'] and not source['backup']
assert source['main']['region']==empty['main']['region']==sha(b'windstars.base.site.meadow')
def clicks(rows,key):return [r for r in need(rows,'ui') if r['kind']=='click' and r['key']==key and r['trusted'] and r['type']=='touch']
assert len(clicks(old,'exportSave'))==1 and len(need(old,'download'))==1
assert [r['kind'] for r in need(old,'ticket')]==['save','receipt']
assert '存档已保存'in one(old,'export-result')['result']and old[-1]['tag']=='closed'
def difference(a,b):return [i-j for i,j in zip(a,b)]
localError=math.dist(difference(source['p'],empty['p']),difference(source['main']['p'],empty['main']['p']))
assert localError<.12 and math.hypot(source['p'][0]-source['main']['p'][0],source['p'][2]-source['main']['p'][2]-115)<.12
assert math.dist(source['p'],source['main']['p'])>115
assert need(old,'write')[-1]['after']=={k:source['main'][k]for k in ['bytes','sha256']}
out['export']=dict(file=file['file'],payload={k:source['main'][k]for k in ['bytes','sha256']},world=source['p'],local=source['main']['p'],frameError=localError,firstDriver='HOLD after file; local offset vs world position')
b,second=segment('transfer','transfer.mjs')
out['second']=second
carry=one(b,'survived-old-close')
assert carry['file']==file['file'] and carry['prior']==obs['sha256']
assert abs(carry['localError']-localError)<1e-8 and carry['world']==source['p']
assert need(b,'opened')[0]['fresh'] and all(r['side']=='DryBank'for r in need(b,'opened'))
def access(t):return store(b,t)
initial=access('new-before')
check(initial,0)
assert not initial['backup']and xz(initial['p'],source['p'])>9
controls=['new-rejected','new-cancelled','new-preview']
for label in controls:
 row=access(label);check(row,0)
 assert all(row[k]==initial[k]for k in ('main','mirror','backup','pre2','p','n'))
assert not any(initial['ms']<=r['ms']<=row['ms'] and r['role'] in ('main','mirror','backup','pre2')for r in need(b,'write'))
assert len(clicks(b,'importSave'))==3 and len(clicks(b,'cancel'))==1
assert one(b,'choose',label='missing-payload')['file']==short(b'{"kind":"windstars-save"}')
assert any('存档校验失败'in r['q'] for r in need(b,'feedback')) and any('未变更'==r['q']for r in need(b,'feedback'))
for label in ('cancel-control','restore'):
 assert one(b,'choose',label=label)['file']==file['file']
 preview=one(b,'preview',label=label)
 assert preview['message']=='导入存档 · 1 个观景点 / 1 枚星光。当前进度将先备份。' and preview['action']=='恢复并重启'
out['guard']={k:initial[k]for k in ['n','mirror','backup']}
out['guard']['before']=initial['main']['sha256']
out['guard']['labels']=controls
assert sum(r['key']=='saveFile'and not r['trusted'] and r['kind']=='click'for r in need(b,'ui'))==3
assert sum(r['key']=='saveFile'and r['trusted'] and r['kind']=='change'for r in need(b,'ui'))==3
stale=[r for r in need(b,'hud')if '存档校验失败'in r['panel'] and r.get('preview')==preview['message']]
assert stale and stale[0]['ms']<=one(b,'preview',label='cancel-control')['ms']and stale[-1]['ms']<=access('new-cancelled')['ms']
out['staleStatus']=dict(firstMs=stale[0]['ms'],lastMs=stale[-1]['ms'],samples=len(stale),priorText=stale[0]['panel'],newPreview=stale[0]['preview'],scope='concurrent DOM content, no claim of exact pixel visibility')
confirm,=clicks(b,'confirm')
before=access('new-preview')
nav=one(b,'navigation')
rest=access('new-reloaded')
assert before['ms']<=confirm['ms']<=nav['ms']<rest['ms']
check(rest,1)
def desc(obj):return {k:obj[k]for k in ['bytes','sha256']}
def changed(a,b):return sorted(k for k in a['fields']if a['fields'][k]!=b['fields'][k])
backup=rest['backup']
assert backup['stars']==0 and backup['unlocked']==1
assert set(changed(backup,initial['main']))<={'position','clock'}
assert math.dist(backup['p'],initial['main']['p'])<.28
stored=[x for x in need(b,'write')if x['role'] in ('main','backup','mirror')]
bk,=[x for x in stored if x['role']=='backup']
assert bk['before']is None and bk['after']==desc(backup)
trans,=[x for x in stored if x['role']=='main' and x['after']==desc(source['main'])]
assert trans['before']==desc(backup) and stored.index(bk)<stored.index(trans)
compat,=[x for x in stored if x['role']=='mirror'and x['after']==source['mirror']]
assert compat['before']==initial['mirror'] and stored.index(trans)<stored.index(compat)
assert bk['boot']==trans['boot']==compat['boot']==2
assert nav['ms']<=compat['ms']<=rest['ms']
assert one(b,'closed',boot=2)['ms']<=one(b,'all-closed')['ms']<=one(b,'launch',boot=3)['ms']
assert one(b,'all-closed')['file']==file['file']and not one(b,'opened',boot=3)['fresh']
again=access('new-restarted');check(again,1)
origin=source['p']
results=[]
for row in [rest,again]:
 assert row['backup']==backup and row['mirror']==source['mirror']
 main=row['main']
 assert main['region']==source['main']['region']
 altered=changed(source['main'],main);assert set(altered)<={'position','clock'}
 offset=math.dist(main['p'],source['main']['p']);shift=math.dist(row['p'],origin)
 assert shift<.28 and offset<.28
 results.append(dict(label=row['label'],doc=row['doc'],boot=row['boot'],n=row['n'],p=row['p'],shift=shift,offsetError=offset,changed=altered,main=desc(main)))
out['restore']=dict(backup=desc(backup),backupChanges=changed(initial['main'],backup),receiptOrder=[x['role'] for x in stored if x['ms']<=rest['ms']],readback=results)
revisit=access('new-revisited');check(revisit,1)
assert revisit['backup']==backup and revisit['mirror']==source['mirror']
frames=[q for q in need(b,'frame') if q['doc']==again['doc']and q['ms']<=revisit['ms']]
assert all(r['stars']==1 for r in frames)and all(f['ground']and f['cap']for f in frames if f['n']==revisit['n'])
assert max(xz(q['p'],star)for q in frames)>1.8 and xz(revisit['p'],star)<1.8
assert not any('星光  +1'in q['message']for q in need(b,'hud'))
assert all(r['stars']==1 for r in need(b,'hud') if r['doc']>=3)
walks=need(b,'walk')
assert walks and walks[-1]['label']=='revisit'and all(w['net']>.15 for w in walks)
assert sticks(b)==len(walks)
assert all(r['ground']and r['anim']=='idle'for r in b if r['tag'].startswith('rest-'))
out['revisit']=dict(legs=[dict(label=r['label'],net=r['net'],first=r['first'],last=r['last']) for r in walks],maxDistance=max(xz(q['p'],star)for q in frames),endDistance=xz(revisit['p'],star),end=revisit['p'],stars=revisit['stars'],newAwardPrompts=0)
visits=[f for f in frames if f['n']>=walks[-1]['first']and xz(f['p'],star)<1.8]
assert visits and all(r['ground']for r in visits)
out['revisit'].update(firstInsideStep=visits[0]['n'],insideSamples=len(visits),stepsAtStop=walks[-1]['last'],groundedSamples=sum(f['ground']for f in frames),samples=len(frames))
autosaves=[r for r in need(b,'write')if r['boot']==3 and r['role']=='main'and again['ms']<r['ms']<revisit['ms']]
assert autosaves and autosaves[-1]['after']==desc(revisit['main'])
out['revisit']['lastAutoWrite']=autosaves[-1]['after']
beforePrevious=access('before-previous');check(beforePrevious,1)
assert beforePrevious['backup']==backup
assert len(clicks(b,'exportPrevious'))==1
assert [r['kind']for r in need(b,'ticket')]==['previous','receipt']
assert '存档已保存'in one(b,'previous-result')['backed'] and len(need(b,'download'))==1
prev=one(b,'previous-file')
assert prev['main']==backup and prev['file']!=file['file']
out['previous']=prev['file']
assert one(b,'core-passed')['boot']==3
site=access('quay-earned')
check(site,1,True)
assert site['backup']==backup and site['main']['region']==sha(b'windstars.base.site.quay')
assert len(clicks(b,'site-5'))==1 and one(b,'card',label='before-quay')['text'].find('0 / 7')>=0
assert one(b,'optional-hold')['location']=='transfer.mjs:44:2'
assert [s['role'] for s in need(b,'write')].count('outside')==1
assert one(b,'closed',boot=3)['ms']>site['ms']
assert one(b,'complete')and not need(b,'hold')and not need(b,'close-error')
mapraw=(here/'map.jsonl').read_bytes()
k=[json.loads(x)for x in mapraw.splitlines()]
lease=load('map.lease.json')
boot=one(k,'start')
assert boot['prior']==second['sha256'] and boot['driver']==lease['driver']==sha((here/'map.mjs').read_bytes())
assert lease['exit']==0 and lease['attempts']==1 and lease['exclusive'] and lease['started']
assert boot['web']==meta['builds']['DryBank']['web']
assert one(k,'boot')['fresh'] is False and one(k,'boot')['version'] in meta['browser']
assert boot['asset']=='0bfea5e22adc5f3ae0429e7d987c87ab01e35a744fb36b76ba938ec8852dc639'
guideKey='windstars.u01-g-copy-v2.wayfinding.1'
prefix='windstars.mirror-perf.127k.windstars.u01-g-m02-unified-copy-v2.'
expected=sorted(sha(s.encode()) for s in [guideKey]+[prefix+v for v in ('windstars.save.2','wind-stars-v1','windstars.backup.import')])
assert boot['guideKey']==sha(guideKey.encode())and one(k,'keyHashes')['keys']==expected
assert one(k,'keyHashes')['guideNameOnly']
q=one(k,'quay')
assert q['high'] and q['gl'] and q['ground'] and q['cap'] and q['walk'] and all(q['guards'])
assert q['solver']==[q['n'],q['n'],0]and q['screen']==[800,400]
assert q['counts']==[1,2,1,0,0] and q['stars']==1 and q['mirror']==site['mirror']and q['backup']==desc(backup)
assert set(changed(q,site['main']))<={'position','clock'}
assert math.dist(q['p'],site['p'])<.28
card=one(k,'map')
assert len(clicks(k,'map'))==1 and all(x['trusted'] for x in need(k,'ui'))
assert card['visible']and card['viewport'] and '1 / 7'in card['text'] and '银月门'in card['text']
assert one(k,'confirmed')['sameTestProfile']
c=one(k,'closed')
assert c['closed'] and c['disconnected'] and not c['errors'] and not need(k,'hold')
out['quay']=dict(at=site['p'],afterReopen=q['p'],shift=q['shift'],unlocked=site['main']['unlocked'],visits=site['main']['visits'],items=site['main']['items'],mirror=site['mirror'],guide=guideKey,route='1/7',next='银月门',reloadSha256=sha(mapraw),files=c['files'],seconds=lease['elapsedS'])
firstGrants=[d for i,d in enumerate(need(old,'hud')) if d['message']=='星光  +1'and (i==0 or need(old,'hud')[i-1]['message']!=d['message'])]
assert len(firstGrants)==1
assert one(old,'hold')['at']=='source-file'and not need(old,'close-error')
assert one(b,'navigation')['valid']
out['controls']=dict(firstOpens=[r['fresh'] for r in need(old,'launch')+need(b,'launch')+need(k,'boot')],browserClosures=len(need(old,'closed'))+len(need(b,'closed'))+len(need(k,'closed')),reloads=len(need(b,'navigation')),pickupNotices=len(firstGrants),trustedTouchEvents=obs['trustedTouches']+second['trustedTouches']+sum(x['trusted']and x.get('type')=='touch' for x in need(k,'ui')))
assert out['controls']['firstOpens']==[True,True,False,False]and out['controls']['browserClosures']==4
print(json.dumps(out,ensure_ascii=False,indent=1))
