"""Audit digest-only production events. No browser or player archive is needed."""
from pathlib import Path
import hashlib,json,math,lzma,sys,re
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
 assert s['stars']==m['stars']==count and s['outside']==s['more']==int(quay and s['side']=='Seat') and s['pre2']is None
 assert m['schema']==2 and m['quality']==2 and not m['adaptive'] and m['layer']=='L0'
 assert m['unlocked']==1+int(quay) and not m['items'] and not m['quests'] and m['visits']==int(quay)
 assert m['fields']['stars']==sha(form(['windstars.base.star.001']if count else []))
 assert m['fields']['unlocked']==sha(form(['windstars.base.site.meadow']+(['windstars.base.site.quay']if quay else [])))
 assert m['fields']['visits']==sha(form(['windstars.base.trail.quay']if quay else []))
 assert s['mirror']==short(form({'open':[0,5]if quay else[0],'found':[0]if count else[]}))
def evidence(name):
 raw=lzma.decompress((here/(name+'.jsonl.xz')).read_bytes())
 rows=[json.loads(l)for l in raw.splitlines()]
 assert all(a['ms']<=b['ms']for a,b in zip(rows,rows[1:]))
 return raw,rows
def desc(obj):return {k:obj[k]for k in ['bytes','sha256']}
def changed(a,b):
 assert set(a['fields'])==set(b['fields'])
 return sorted(k for k in a['fields']if a['fields'][k]!=b['fields'][k])
def leg(label,scriptBytes,isFirst):
 raw,rows=evidence(label)
 lease=load('lease.json'if isFirst else'resume.lease.json')
 assert lease['attempts']==1 and lease['started'] and lease['exclusive']
 assert lease['exit']==int(isFirst)
 assert one(rows,'driver')['sha']==sha(scriptBytes)==lease['driver']
 assert one(rows,'driver')['input']==sha((here/'identity.json').read_bytes())==lease['identity']
 assert not need(rows,'unexpected') and not need(rows,'close-error')
 assert all(r['trusted'] or (r['key']=='saveFile'and r['kind']=='click') for r in need(rows,'ui'))
 assert all(r['valid']for r in need(rows,'ticket')+need(rows,'navigation'))
 assert all(r['source'] and r['correctName']for r in need(rows,'download'))
 assert all(r['closed']and r['disconnected']and not r['errors'] for r in need(rows,'closed'))
 assert all(r['quality']==2 and not r['adaptive'] and r['ready']=='1'and r['countVisible']and r['webgl2'] and r['coarse']for r in need(rows,'document'))
 assert all('WebGL 2' in r['version']and'SwiftShader' in r['renderer']for r in need(rows,'gl'))
 assert all(len(r['guards'])==8 and r['high'] and r['screen']==[800,400]and all(r['guards'])and r['solver']==[r['n'],r['n'],0]and r['owned']==[7784,5,2]for r in need(rows,'frame'))
 boot=[]
 for r in need(rows,'launch'):
  assert r['web']==meta['builds'][r['side']]['web'] and r['launcher']==meta['builds'][r['side']]['launcher']
  first=one(rows,'opened',boot=r['boot'])
  stop=one(rows,'closed',boot=r['boot'])
  gl=one(rows,'gl',boot=r['boot'])
  assert first['fresh']==r['fresh'] and not first['errorCount'] and first['version'] in meta['browser']
  assert first['p1']==(r['side']=='DryBank')
  boot.append(dict(boot=r['boot'],who=r['side'],fresh=r['fresh'],files=stop['files'],seconds=round((stop['ms']-r['ms'])/1000,3),canvas=gl['size']))
 docs=[]
 for r in need(rows,'document'):
  d=r['doc']; frames=[q for q in need(rows,'frame') if q['doc']==d]
  assert all(q['n']<z['n']for q,z in zip(frames,frames[1:]))
  docs.append(dict(doc=d,boot=r['boot'],samples=len(frames),first=frames[0]['n'],last=frames[-1]['n'],maxGap=max([q['n']-z['n']for z,q in zip(frames,frames[1:])]or[0])))
 return rows,dict(sha256=sha(raw),events=len(rows),ui=len(need(rows,'ui')),trustedTouches=sum(x['trusted']and x.get('type')=='touch'for x in need(rows,'ui')),delegatedFileClicks=sum(not x['trusted']for x in need(rows,'ui')),processes=boot,documents=docs,elapsed=lease['elapsedS'])
meta=load('identity.json')
assert meta['p1']=='64a998b097fcea18b7340221f4352bee14a9c948b0d2e07b6f16200e2754b475'and meta['p1Bytes']==29287
assert meta['binary']=='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
seat,dry=[meta['builds'][k]for k in ('Seat','DryBank')]
assert seat['web']=='029368e6c0c4ef63d3b366165e71f172850523d2460c030b5e493103d23f4917'
assert dry['web']=='bc7f199266391203cc86571ac11913f7cdd2c73a2b9fce0e4076f295886365a9'
assert dry['archive']=='45ecc5a4fc16d823e3a4f71c67a9f10356fd06cd56e97d6656484553a489b7ef'
assert dry['launcher']=='1b491ff2ab205850bb186f3e58eb765b2c26ea8483d72d384d2a041686d2a123'
assert dry['verify']['play.mjs']=='OK 101 574e2a40605c3647f4a923c9104b78c85f83a2d3c0a764126ae6c4fca6fe28ee'
for x,file in [(seat,'save-qa.mjs'),(dry,'desktop.mjs')]:
 assert x['appFiles']==120 and x['artCount']==70 and x['art']=='b2997732e85a4262860b20f54244222073d1f97d52fcbb3eb4178c9ba604e091'
 assert x['verify'][file]=='OK 101 '+x['web']and x['add'][file]==x['launcher']
def clicks(rows,key):return [r for r in need(rows,'ui') if r['kind']=='click' and r['key']==key and r['trusted'] and r['type']=='touch']
def byboot(rows,n):return [r for r in rows if r['boot']==n]
def shape(rows):
 return [r['key']for r in need(rows,'ui') if r['kind']=='click' and r['trusted']and r['type']=='touch']
def sticks(rows):
 q=[r for r in need(rows,'ui')if r['key']=='stick' and r['kind'].startswith('pointer')]
 assert all(r['type']=='touch'and r['trusted'] for r in q)
 assert [r['kind']for r in q]==['pointerdown','pointermove','pointerup']*(len(q)//3) and len(q)>0
 return len(q)//3
star=[-4.95+3*math.sin(-1.35),0,106]
a,firstProof=leg('journal',(here/'cold.mjs').read_bytes(),True)
empty=store(a,'old-empty')
check(empty,0)
assert xz(empty['p'],[0,0,115])<.2 and not empty['backup']
initialQuay=store(a,'old-quay')
check(initialQuay,0,True)
assert [k['kind']for k in need(a,'ui')if k['key']=='site-5'and k['kind']in ('pointerdown','pointerup','click')]==['pointerdown','pointerup','click']
assert one(a,'old-quay-ground')['n']+12<=one(a,'old-quay-rest')['n']
assert one(a,'old-quay-rest')['p']==initialQuay['p']
assert len(need(a,'launch'))==1 and one(a,'opened')['fresh']
assert shape(a)==['map','site-5']
assert one(a,'map')['i']==5 and '0 / 7' in one(a,'map')['card']
assert one(a,'old-quay-ground')['ground']and one(a,'old-quay-rest')['ground']
assert one(a,'hold')['location']=='cold.mjs:44:2'
assert a[-1]['tag']=='closed' and a[-2]['tag']=='hold'
assert len([r for r in need(a,'write')if r['role']=='outside'])==1
assert one(a,'write',role='outside')['change']=='domStorageItemAdded'
assert any('流灯古镇'in r['message']for r in need(a,'hud'))
assert [r['fresh']for r in need(a,'opened')]==[True]
def script():
 # Check the driver diff without a checkout, temporary files or execution of driver code.
 src=(here/'cold.mjs').read_bytes().splitlines(keepends=True)
 diff=(here/'resume.patch').read_bytes().splitlines(keepends=True)
 assert diff[:2]==[b'--- cold.mjs\n',b'+++ carry.mjs\n']
 index=2;pos=0;dst=[]
 while index<len(diff):
  m=re.match(rb'^@@ -(\d+),(\d+) \+(\d+),(\d+) @@',diff[index])
  assert m
  line,old,after,new=map(int,m.groups())
  assert pos<=line-1
  dst.extend(src[pos:line-1]);pos=line-1
  assert len(dst)==after-1
  index+=1
  while index<len(diff) and not diff[index].startswith(b'@@ '):
   item=diff[index];index+=1
   assert item[:1]in(b' ',b'-',b'+')
   if item[:1]!=b'+':
    assert item[1:]==src[pos];pos+=1
   if item[:1]!=b'-':dst.append(item[1:])
  assert pos==line-1+old and len(dst)==after-1+new
 return b''.join(dst+src[pos:])
r,finalProof=leg('continue',script(),False)
assert one(r,'carry')['prior']==firstProof['sha256']
assert one(r,'carry')['guideName']==sha(b'windstars.u01-g-copy-v2.wayfinding.1')
assert not need(r,'hold') and r[-1]['tag']=='complete'
assert [q['fresh']for q in need(r,'opened')]==[False,True,False]
assert [q['side']for q in need(r,'opened')]==['Seat','DryBank','DryBank']
assert [q['boot']for q in need(r,'document')]==[1,2,2,3]
assert all(q['role'] in ['main','mirror','backup','guide']for q in need(r,'write'))
assert all(q['active']for q in need(r,'ui') if q['kind'] in ('click','change'))
assert all(q['trusted']for q in need(r,'ui') if q['key']!='saveFile')
old=byboot(r,1)
b=[i for i in r if i['boot']in (2,3)]
assert all(q['role']in ['main','mirror','backup']for q in need(b,'write'))
quay=store(old,'old-quay-cold')
check(quay,0,True)
assert quay['guide']==1 and quay['mirror']==initialQuay['mirror'] and quay['backup']is None
assert math.dist(quay['p'],initialQuay['p'])<.28 and set(changed(quay['main'],initialQuay['main']))<={'position','clock'}
assert one(old,'map')['i']==0 and '1 / 7'in one(old,'map')['card']
back=store(old,'old-return')
check(back,0,True)
assert one(old,'old-return-ground')['ground']and one(old,'old-return-rest')['ground']
assert xz(back['p'],[0,0,115])<.2 and not back['backup']
picked=store(old,'old-earned')
check(picked,1,True)
assert xz(picked['p'],back['p'])>9 and not picked['backup']
fr=need(old,'frame')
hit=next(r for r in fr if r['stars'])
assert hit['ground'] and xz(hit['p'],star)<1.8 and all(x['stars']==1 for x in fr if x['n']>=hit['n'])
assert any('星光  +1'in x['message']for x in need(old,'hud'))
assert sticks(old)==len(need(old,'walk'))
source=store(old,'old-saved')
check(source,1,True)
file=one(old,'source-file')
assert source['main']==file['main'] and not source['backup']
assert source['main']['region']==empty['main']['region']==sha(b'windstars.base.site.meadow')
assert source['main']['shake']!=picked['main']['shake']==empty['main']['shake']
assert all(len(clicks(old,k))==1 for k in ('map','site-0','shake','exportSave','settings'))
assert shape(old)==['map','site-0','settings','SUMMARY','shake','exportSave']
assert len(need(old,'download'))==1 and [r['kind']for r in need(old,'ticket')]==['save','receipt']
assert '存档已保存'in one(old,'export-result')['result']
assert one(old,'closed')['ms']<=one(old,'survived-old-close')['ms']<=one(b,'launch',boot=2)['ms']
assert one(old,'survived-old-close')['file']==file['file']
assert math.hypot(source['p'][0]-source['main']['p'][0],source['p'][2]-source['main']['p'][2]-115)<.12
assert one(old,'survived-old-close')['localError']<.12
out=dict(web=dry['web'],first=firstProof,continuation=finalProof,firstHold=one(a,'hold'),guideNameHash=one(r,'carry')['guideName'])
out['old']=dict(empty=desc(empty['main']),quay=desc(initialQuay['main']),quayReopened=desc(quay['main']),atQuay=quay['p'],returnTo=back['p'],quayShift=math.dist(initialQuay['p'],quay['p']),card=[one(s,'map')['card']for s in [a,old]],starAt=hit['p'],starStep=hit['n'],distance=xz(hit['p'],star),legs=need(old,'walk'),controls=shape(old))
out['export']=dict(file=file['file'],payload=desc(source['main']),mirror=source['mirror'],world=source['p'],local=source['main']['p'],shakeBefore=picked['main']['shake'],shakeSaved=source['main']['shake'],visits=source['main']['visits'],unlocked=source['main']['unlocked'],stars=source['stars'],fields=source['main']['fields'])
def access(t):return store(b,t)
initial=access('new-before');check(initial,0)
before=access('new-preview');check(before,0)
assert not initial['backup']and xz(initial['p'],source['p'])>9 and initial['main']['shake']==empty['main']['shake']
assert all(before[k]==initial[k]for k in ('main','mirror','backup','pre2','p','n'))
assert not any(initial['ms']<=q['ms']<=before['ms']for q in need(b,'write'))
assert shape(b)==['settings','SUMMARY','importSave','confirm']
assert len(clicks(b,'importSave'))==1 and len(clicks(b,'confirm'))==1
assert sum(q['key']=='saveFile'and q['kind']=='change'and q['trusted']for q in need(b,'ui'))==1
assert sum(q['key']=='saveFile'and q['kind']=='click'and not q['trusted']for q in need(b,'ui'))==1
assert one(b,'choose')['file']==file['file']
preview=one(b,'preview')
assert preview['message']=='导入存档 · 2 个观景点 / 1 枚星光。当前进度将先备份。' and preview['action']=='恢复并重启'
confirm,=clicks(b,'confirm');nav=one(b,'navigation')
rest=access('new-reloaded')
assert before['ms']<=confirm['ms']<=nav['ms']<rest['ms']
assert not any(before['ms']<=q['ms']<confirm['ms']for q in need(b,'write'))
check(rest,1,True)
out['guard']=dict(controls=shape(b),before=desc(initial['main']),frozenStep=before['n'],preview=preview['message'],confirmMs=confirm['ms'],reloadMs=nav['ms'])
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
assert confirm['ms']<=bk['ms']<=trans['ms']<=compat['ms']<=rest['ms']
assert one(b,'closed',boot=2)['ms']<=one(b,'all-closed')['ms']<=one(b,'launch',boot=3)['ms']
assert one(b,'all-closed')['file']==one(r,'complete')['file']==file['file']and not one(b,'opened',boot=3)['fresh']
again=access('new-restarted');check(again,1,True)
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
assert backup['shake']==initial['main']['shake'] and backup['visits']==0 and backup['fields']['unlocked']==initial['main']['fields']['unlocked']
assert all(row['main']['shake']==source['main']['shake']for row in (rest,again))
assert [d['shake']for d in need(r,'document')]==[empty['main']['shake'],initial['main']['shake'],source['main']['shake'],source['main']['shake']]
out['restore'].update(shakeUI=[d['shake']for d in need(r,'document')],backupShake=backup['shake'],writeMs=[bk['ms'],trans['ms'],compat['ms']],mirror=again['mirror'])
revisit=access('new-revisited');check(revisit,1,True)
assert revisit['backup']==backup and revisit['mirror']==source['mirror']
frames=[q for q in need(b,'frame') if q['doc']==again['doc']and q['ms']<=revisit['ms']]
assert all(r['stars']==1 for r in frames)and all(f['ground']and f['cap']for f in frames if f['n']==revisit['n'])
assert max(xz(q['p'],star)for q in frames)>1.8 and xz(revisit['p'],star)<1.8
assert not any('星光  +1'in q['message']or '群星归位'in q['message'] for q in need(b,'hud'))
assert all(r['stars']==1 for r in need(b,'hud') if r['doc']>=3)
walks=need(b,'walk')
assert walks and walks[-1]['label']=='revisit'and all(w['net']>.15 for w in walks)
assert sticks(b)==len(walks)
assert all(r['ground']and r['anim']=='idle'for r in b if r['tag'].startswith('rest-'))
out['revisit']=dict(legs=[dict(label=r['label'],net=r['net'],first=r['first'],last=r['last']) for r in walks],maxDistance=max(xz(q['p'],star)for q in frames),endDistance=xz(revisit['p'],star),end=revisit['p'],stars=revisit['stars'],newAwardPrompts=0)
visits=[f for f in frames if f['n']>=walks[-1]['first']and xz(f['p'],star)<1.8]
assert visits and all(r['ground']for r in visits)
minimum=min((math.dist(z['p'],source['p']),z['n'])for z in visits)
assert minimum[0]<.5
assert [w['label']for w in walks]==['out','revisit']
assert max(xz(q['p'],star)for q in frames)>2.28
assert walks[0]['near']>2.28 and walks[1]['near']<1.8
assert math.dist(walks[0]['to'],walks[1]['from'])<.12
assert all(x['ground']and x['cap'] and x['phase']=='walk'for x in frames if x['n']in [walks[0]['last'],walks[1]['last']])
out['revisit'].update(nearestToExport3D=minimum[0],nearestStep=minimum[1],firstInsideStep=visits[0]['n'],insideSamples=len(visits),stepsAtStop=walks[-1]['last'],groundedSamples=sum(f['ground']for f in frames),samples=len(frames))
autosaves=[r for r in need(b,'write')if r['boot']==3 and r['role']=='main'and again['ms']<r['ms']<revisit['ms']]
assert all(q['ground']and q['cap']and q['phase']=='walk'for q in frames)
assert autosaves and autosaves[-1]['after']==desc(revisit['main'])
out['revisit']['lastAutoWrite']=autosaves[-1]['after']
out['revisit']['lastAutoWriteStep']=autosaves[-1]['n']
out['revisit']['touched']=len([q for q in need(b,'ui') if q['boot']==3 and q['key']=='stick' and q['trusted'] and q['kind'].startswith('pointer')])
assert out['revisit']['touched']==6
assert all(q['role']=='main'for q in need(b,'write')if q['boot']==3)
assert set(changed(revisit['main'],source['main']))<={'position','clock'}
out['revisit'].update(backup=desc(revisit['backup']),stars=revisit['main']['stars'],unlocked=revisit['main']['unlocked'],visits=revisit['main']['visits'],shake=revisit['main']['shake'])
print(json.dumps(out,ensure_ascii=False,indent=1))
