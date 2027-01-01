"""Independent check of browser receipts, post-exit disk digests, and the predecessor's export. No access to the game or any profile."""
import sys,json,lzma,math,hashlib
from pathlib import Path
if not __debug__:raise SystemExit('checks required')
base=Path(__file__).resolve().parent
prior=Path(sys.argv[1]) if len(sys.argv)>1 else base.parent/'k-878-wind-save-transfer-20270101'
digest=lambda v:hashlib.sha256(v).hexdigest()
sha=lambda path:digest(path.read_bytes())
doc=lambda path:json.loads(path.read_bytes())
l=doc(base/'lease.json');s=doc(base/'sealed.json')
assert l['manifest']==sha(prior/'SHA256SUMS')=='4ea27df7679bdd345947c740f588b19715b4466e3d3302844a3b59673f7af89b'
for line in (prior/'SHA256SUMS').read_text().splitlines():
 h,f=line.split('  ',1);assert Path(f).name==f and h==sha(prior/f)
p=doc(prior/'identity.json');prev=doc(prior/'sealed.json');priorReport=doc(prior/'summary.json')
assert l['driver']==sha(base/'confirm.mjs')and l['check']==sha(base/'run.py')
assert l['source']==p['newSource']and l['web']==p['newWeb']and l['archive']==p['zip']
assert l['launcher']==p['newLauncher'] and l['attempts']==1 and l['exclusive'] and l['receiverUnlocked']
assert not l['priorPreviewWrites']and l['oldExport']==prev['exported']and l['senderAndFileUnchanged'] and s['originalExportVerifiedAgain']
assert l['receiverBefore']=={k:prev['receiver'][k]for k in ['bytes','sha']}
assert l['beforeMirror']==prev['receiver']['mirrorLast']and l['expectedBlank']==prev['receiver']['mainLast']
assert l['expectedBlank']['sha']==priorReport['newMainPre']and l['expectedBlank']['visitCount']==l['expectedBlank']['starCount']==0
assert l['oldExport']['sha']=='9f85931eeaf3158256c0b6600146bd6648e75fdd8bec9944f13e937bc837a856'
def one(rows,e):
 v,=[w for w in rows if w['event']==e];return v
def take(rows,e):return [w for w in rows if w['event']==e]
def book(rows,n):
 b,=[k for k in take(rows,'books')if k['name']==n];return b
def decode(path,stats):
 b=lzma.decompress(path.read_bytes());a=[json.loads(r)for r in b.splitlines()]
 assert stats==dict(bytes=len(b),sha=digest(b),records=len(a),xz=sha(path))
 return a
def pair(obj):return {'bytes':obj['bytes'],'sha':obj['sha']}
old=decode(prior/'export.jsonl.xz',prev['streams']['export'])
export=one(old,'export-file');source=export['main']
assert source['sha']==l['oldExport']['mainSHA']and export['bytes']==l['oldExport']['bytes']==719
assert source['stars']==['windstars.base.star.030']and source['visits']==['windstars.base.trail.wind'] and source['unlocked']==['windstars.base.site.meadow']
def earned(obj):
 assert obj['layer']=='L+1'and obj['region']==source['region']and obj['schema']==2
 assert obj['quality']==2 and not obj['adaptive']and obj['stable']==source['stable']==p['stable']
 assert obj['rewards']==source['rewards']==p['rewards']
 assert all(obj[k]==source[k]for k in ['stars','visits','unlocked','items','quests'])
 assert obj['fields']['prefs']==source['fields']['prefs']
def empty(obj):
 assert not obj['stars']and not obj['visits']and obj['layer']=='L0'and obj['schema']==2 and obj['quality']==2 and not obj['adaptive']
 assert obj['items']==obj['quests']==0 and obj['region']==source['region']
def xz(f):return f['p'][::2]
def changes(a,b):
 assert a['fields'].keys()==b['fields'].keys()
 return dict(changed=[k for k,v in a['fields'].items()if b['fields'][k]!=v],horizontal=math.dist(a['xz'],b['xz']),localY=b['heightLocal']-a['heightLocal'],hour=b['hour']-a['hour'],elapsed=b['elapsed']-a['elapsed'])
def verifySource(b):
 earned(b['main']);assert b['mirror']['sha']==p['sourceMirror'] and not b['pre2']
def loaded(stage):
 rows=decode(base/(stage+'.jsonl.xz'),s['streams'][stage])
 start=one(rows,'opening');opened=one(rows,'opened')
 assert start['high']and start['expected']==l['web']and start['boot']==l['launcher']
 assert not opened['fresh'] and opened['offline']and not take(rows,'download') and not take(rows,'ticket')
 assert all(r['ready']=='1'and r['gl'] and r['touch']>0 and r['visible']=='visible'and r['size']==[800,400]for r in take(rows,'ready'))
 frames=take(rows,'frame')
 assert frames and all(a['buffers']==[True,True] and a['bones']==65 and a['clips']==28 and a['high'] for a in frames)
 for f in take(rows,'settled'):
  assert f['ground']and f['anim']=='idle'and f['cap'] and f['phase']=='walk'and not f['busy']and f['hp']==100
  if stage=='confirm' and f['doc']==1:assert f['count']=='0' and f['level'].startswith('L0')
  else:assert f['count']=='1'and f['level'].startswith('L+1')and math.dist(source['xz'],xz(f))<.08
 return rows
def closed(rows):
 end=one(rows,'closed')
 assert end['closed']and end['disconnected']and end['errors']==0
 assert not take(rows,'failure') and one(rows,'complete')['errors']==0
def validateProcess(ordinal):
 r=l['processes'][ordinal];assert r['unlocked']and r['sameDirectory']and r['originalPrefixUnchanged']
 assert r['initial']==s['disk']['checkpoints'][ordinal] and r['final']==s['disk']['checkpoints'][ordinal+1]
 assert r['exit']==0
assert l['processes'][0]['stage']=='confirm'
r=loaded('confirm')
assert len(take(r,'ready'))==2 and len(take(r,'settled'))==2
taps=take(r,'input')
visible=[q for q in taps if q['key']!='saveFile']
assert [q['type']for q in visible]==['pointerdown','pointerup','click']*4
assert all(q['trusted'] and q['device']=='touch'and q['hit']for q in visible)
assert [q['key']for q in visible]==sum(([k]*3 for k in ('settings','SUMMARY','importSave','confirm')),[])
hidden=[q for q in taps if q['key']=='saveFile']
assert [(q['type'],q['trusted'])for q in hidden]==[('click',False),('change',True)]
assert hidden[-1]['bytes']==719
preview=one(r,'preview')
assert preview['text']==priorReport['preview'][0]['text']=='导入存档 · 1 个观景点 / 1 枚星光。当前进度将先备份。'
assert preview['picks']==1 and preview['writes']==0 and preview['sha']==export['sha'] and preview['nameSHA']==export['nameSHA']
assert preview['enabled']and preview['labels']==['恢复并重启','取消']
before=book(r,'before-choose');previewed=book(r,'preview');at=book(r,'opened')
assert all(before[k]==previewed[k] for k in ('main','mirror','backup','pre2'))
for v in (before,at,previewed):
 empty(v['main']);assert not v['backup'] and not v['pre2']and v['mirror']==pair(l['beforeMirror'])
tap=visible[-1]
assert r.index(preview)<r.index(tap)<r.index(one(r,'navigation'))
assert not take(r[r.index(before):r.index(tap)],'write')
writes=take(r[r.index(tap)+1:],'write')
put=next(i for i,w in enumerate(writes)if w['role']=='backup')
beforeWrites=writes[:put]
for v in beforeWrites:
 assert v['role']=='main';empty(v['current'])
latest=beforeWrites[-1]['current']if beforeWrites else before['main']
empty(latest)
assert latest['stable']==before['main']['stable']
delta=changes(before['main'],latest)
assert set(delta['changed'])<={'position','clock'}
back=writes[put];store=writes[put+1]
assert len([w for w in writes if w['role']=='backup'])==1 and back['before']is None and back['current']==latest
assert back['after']==pair(latest)==store['before'] and store['role']=='main'
assert store['current']==source and store['after']==pair(source)
mirror,=[v for v in writes if v['role']=='mirror']
assert writes.index(mirror)>put+1 and mirror['before']==before['mirror']and mirror['after']['sha']==p['sourceMirror']
assert all(v['role']!='pre2' for v in writes)
after=book(r,'after-reload');verifySource(after);assert after['backup']==latest
assert one(r,'confirmed')['backup']==latest['sha']and one(r,'navigation')['valid'] and one(r,'reload')['entry']
validateProcess(0);closed(r)
disk=s['disk']
assert disk['finalSHA']==l['processes'][-1]['final']['sha']
assert not disk['pre2'] and len(disk['backup'])==1
assert all(disk['main'][0][key]==value for key,value in l['expectedBlank'].items()) and disk['mirror'][0]==l['beforeMirror']
placed,=[q for q in disk['main']if q['sha']==source['sha']]
backup=disk['backup'][0];recent=[q for q in disk['main']if q['offset']<backup['offset']][-1]
# Preserve the failed separate-on-disk intermediate check. Chromium did not record
# the transient pre-restore main value under the main key in this disk journal.
# Verify the full observed event sequence independently of physical journal order.
separateLatest=recent['sha']==backup['sha']==latest['sha']
assert len(beforeWrites)==1 and len(writes)==5
assert beforeWrites[0]['before']==pair(recent)==pair(before['main'])
assert beforeWrites[0]['after']==pair(backup)==pair(latest)==store['before']
assert backup['prefsSHA']==latest['fields']['prefs'] and backup['xz']==latest['xz']
assert backup['hour']==latest['hour'] and backup['layer']==latest['layer']=='L0'
assert backup['stars']==backup['visits']==[] and backup['items']==backup['quests']==0
assert writes[3]['before']==pair(source) and writes[3]['after']==pair(after['main'])
assert [q['role']for q in writes]==['main','backup','main','main','mirror']
assert [q['ms']for q in writes]==sorted(q['ms']for q in writes)
assert all(q['sha']!=latest['sha']for q in disk['main']) and not separateLatest
assert all(q['prefsSHA']==source['fields']['prefs'] for q in disk['main'])
assert placed['offset']>backup['offset'] and placed['offset']<l['afterConfirm']['bytes']
assert len(disk['mirror'])==2 and disk['mirror'][1]['sha']==p['sourceMirror']
assert disk['mirror'][1]['offset']>placed['offset']and disk['mirror'][1]['found']==[29] and disk['mirror'][1]['opened']==[0]
for q in disk['main']:
 if q['offset']>=placed['offset']:
  assert q['stars']==source['stars']and q['visits']==source['visits']and q['unlocked']==source['unlocked']and q['layer']=='L+1'
pf=take(r,'settled')[-1]
result=dict(status='PASS explicit import, program reload and protected backup',
 separateIntermediateOnDisk='FAIL as a separate main record / the latest blank exists on disk under backup only',
 latestMainCDP=beforeWrites[0]['after'],backupOnDisk=pair(backup),lastPriorMainOnDisk=pair(recent),
 mirrorOnDisk=pair(disk['mirror'][1]),reloadMain=pair(after['main']),source=l['source'],web=l['web'],player=l['archive'],exportSHA=export['sha'],exportBytes=export['bytes'],
 primary=pair(source),mirror=mirror['after'],backup=pair(latest),before=pair(before['main']),beforeMirror=before['mirror'],backupVsPreview=delta,
 order=[q['role']for q in writes],visibleButtonEvents=len(visible),hiddenFileClickTrusted=hidden[0]['trusted'],fileChangeTrusted=hidden[1]['trusted'],
 priorDiskMain=l['expectedBlank']['sha'],preview=preview['text'],previewWrites=0,previewMs=preview['ms'],confirmMs=tap['ms'],reloadMs=pf['ms'],
 fromSource=changes(source,after['main']),reloadFoot=pf['p'],reloadXZError=math.dist(xz(pf),source['xz']),
 stars=source['stars'],visits=source['visits'],sites=source['unlocked'],empty=['items','quests'],
 lastOnDisk=pair(disk['main'][-1]),lastDiskXZ=disk['main'][-1]['xz'],sourceUnchanged=True,hardwareFPS='NOT RUN',android='NOT RUN',windows='NOT RUN',
 cold='NOT RUN',walk='NOT RUN')
if len(l['processes'])==2:
 c=loaded('cold');f=one(c,'settled');start=book(c,'opened')
 verifySource(start);assert start['backup']==latest
 assert not take(c,'navigation')and not take(c,'confirmed')
 assert all(q['role']=='main' for q in take(c,'write'))
 assert len(take(c,'ready'))==1 and one(c,'cold-restored')['fromExport']<.08
 onExit=[q for q in disk['main']if q['offset']<l['afterConfirm']['bytes']][-1]
 onCold=next(q for q in disk['main']if q['offset']>=l['afterConfirm']['bytes'])
 assert pair(onCold)==pair(start['main'])and onExit['xz']==onCold['xz']==source['xz']
 assert onExit['heightLocal']==onCold['heightLocal']==source['heightLocal']
 assert set(changes(source,start['main'])['changed'])==set(changes(source,after['main'])['changed'])=={'clock'}
 result.update(cold='PASS',coldMain=pair(start['main']),firstExit=pair(onExit),coldPose=f['p'],coldErrorXZ=math.dist(xz(f),source['xz']),coldDelta=changes(source,start['main']),coldBackup=pair(start['backup']))
 if take(c,'step'):
  step=one(c,'step');post=book(c,'after-step');verifySource(post);assert post['backup']==latest
  assert not step['lost'] and step['start']<step['released']<=step['stop']-18 and .5<step['moved']<3 and step['to'][2]<step['from'][2]
  assert math.isclose(math.dist(step['from'][::2],step['to'][::2]),step['moved'])
  used=[v for v in take(c,'frame') if step['start']<v['n']<=step['stop']]
  assert used and all(v['ground']and v['cap']and v['hp']==100 and v['high']for v in used)
  assert used[-1]['anim']=='idle'and not used[-1]['axis']
  keys=take(c,'input')
  assert all(a['key']=='stick'and a['trusted']and a['device']=='touch'for a in keys)
  assert {'pointerdown','pointerup'}<=set(a['type']for a in keys)
  assert all(q['hit'] for q in keys) and math.dist(step['to'][::2],result['lastDiskXZ'])<.08
  result.update(walk=step,walkDiskGap=math.dist(step['to'][::2],result['lastDiskXZ']))
 validateProcess(1);closed(c)
assert l['exit']==0
print(json.dumps(result,indent=1,ensure_ascii=False))
