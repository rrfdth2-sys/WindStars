"""Cross-check the sanitized menu observations, never access a Profile or raw save.
Usage: python3 -B audit.py [directory-with-the-four-session-logs]
"""
from pathlib import Path
import hashlib,json,math,gzip,sys
if not __debug__:raise RuntimeError('assertions required')
here=Path(__file__).resolve().parent
work=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else here
def data(name,folder=here):
 p=folder/name
 return p.read_bytes() if p.exists() else gzip.decompress((folder/(name+'.gz')).read_bytes())
def read(name,folder=here):return json.loads(data(name,folder))
def h(s):return hashlib.sha256(s).hexdigest()
def pin(name,folder=here):return h(data(name,folder))
def by(xs,key):return next(x for x in xs if x['label']==key)
def slot(x,k):return by(x['storage'],k)
def out(x,k):return by(x['exports'],k)
def imp(x,k):return by(x['imports'],k)
def same(a,b):
 for k in ('current','backup','compat','old'):assert a[k]==b[k],k
def compare(x,y):
 assert x['schema']==y['schema']==2
 for k in x.keys()-{'xyz'}:assert x[k]==y[k],k
 delta=math.dist(x['xyz'],y['xyz']);assert delta<=.25
 return delta
def station(s):
 assert s['region']=='windstars.base.site.meadow'and s['layer']=='L+1'
 return [i+j for i,j in zip(s['xyz'],[0,18.279682575062147,115])]
def same_actor(x,doc,original):
 w=x['world'][doc-1];assert w['doc']==doc
 d=math.dist(station(original),w['world']);assert d<=.25
 assert int(w['stars'])==3 and w['volume']==.37 and not w['shake'] and not w['adaptive']
 return d
build=read('build.json');node=read('node.json');life=read('activation.json');seeds=read('inputs-summary.json')
assert build['base']=='e21d77a0cf5d27b505a34e89dc82e006e68f7d94'
assert build['input']=='0c50f864054fcfc4b23830b74525ce38b7697905'
assert build['manifest']=='41bd43c07a33c6ba583bd92fac18774ae8a87337bee21f25aa0d3a4fef0cdd16'
assert build['launcher']=='80bcf02b9efc87f0c4df355cbf7ce5002bdaf1606642bf27347db712ce0dbacf'
assert build['replay']==pin('adapt.py')
assert build['patches']=={k:pin(k)for k in ['desktop-save.patch','desktop-launch.patch','backup-menu.patch']}
assert [build[k]for k in ['sourceFiles','sameSource','pins','effective','identicalAssets','entries','runtimeFiles','reachable','storage','rejected']]==[860,858,87,57,70,101,17,29,30,6]
assert all(build[k] for k in ('reversedMenu','reapplyIdentical','revertedLauncher','types','duplicateRejected','sameFlagsAndObservations'))
assert set(build['changes'])=={'src/core/files.ts','src/core/manage.ts'}
assert node['launcher']==build['launcher'] and node['script']==pin('menu_unit.mjs')
assert len(node['cases'])==31 and node['backupShaUnchanged'] and not node['nativeBridgeInjected']
assert life['script']==pin('activation.mjs')and len(life['legacyNames'])==8
assert [t['revealedOnExpand']for t in life['results']]==[False,True]
for t in life['results']:
 assert t['legacyBefore']==t['legacyAfter']and len(t['legacyBefore'])==8 and t['legacyWrites']==t['writesOnToggleOrRead']==0
 assert t['emptyHidden']and t['stagingHidden']and t['rejectedHidden']and t['availableAfterActivation']and t['originalSha']==t['previousSha']
pair=read('pairing.json')
assert pair['script']==pin('pairing.py')and pair['archive']=='39697d2d3624c8f0bbdd238d9260e4890ea58979e1729708b1086bc9bafdd65f'
assert pair['entryFilesCompared']==120 and pair['identicalAssets']==70 and pair['cmd']==build['cmd']
assert [t['exit']for t in pair['matrix']]==[0,1,1,0] and not pair['nativeRun']and not pair['bridgeInjected']
s=read('sessions.json',work)
assert s['status']=='PASS'and s['nonblocking']and not s['oldSaveDataRead']
assert s['manifest']==build['manifest']and s['verify']==build['checks'][-1]
assert s['driver']==pin('driver.mjs')and s['script']==pin('sessions.py')
modes=['A','B','restart']
assert [r['mode']for r in s['runs']]==modes
a,b,c=logs=[read(k+'.json',work)for k in modes]
exportCount=0;names=set();steps=[];controls=0
for x,r,mode,n,docs in zip(logs,s['runs'],modes,[2,6,2],[2,4,1]):
 assert r['verifiedAfterExit']and r['exit']==0 and r['evidence']==pin(mode+'.json',work)
 assert x['status']=='CLOSED'and x['mode']==mode and x['profile']==('A' if mode=='A'else 'B')
 assert x['fresh']==(mode!='restart') and x['pages']==1 and x['contextClosed']and x['pageClosed']and x['durable']
 assert not x['errors']and not x['crashes']and not x['androidBridgeInjected']and not x['storageWritesByDriver']
 assert x['manifest']==build['manifest']and x['launcher']==build['launcher']and x['driver']==s['driver']
 assert x['cli']=='node play.mjs --high'and not x['testArgument']and x['entry']=='https://appassets.androidplatform.net/index.html'
 assert x['nav']==[True]*docs and len(x['boot'])==len(x['world'])==len(x['menus'])==docs
 assert x['filesAtClose']==x['files']==r['afterExit']and all(z in r['afterExit'] for z in r['priorFiles'])
 assert len(r['afterExit'])-len(r['priorFiles'])==len(x['exports'])==len(x['downloads'])==n
 assert len(x['requests'])==len(x['responses'])==n*2
 assert all(z['method']=='GET'and not z['body']and z['same']for z in x['requests'])
 assert all(z['kind']=='ticket'and z['blob']for z in x['downloads'])
 for i,(w,boot,menu)in enumerate(zip(x['world'],x['boot'],x['menus']),1):
  assert i==boot['doc']==w['doc']==menu['doc']
  assert menu['open']and menu['visible']==menu['hasBackup']==bool(boot['backup'])
  assert boot['old']==[True]*9
  assert w['quality']==2 and w['ground'] and not(w['busy']or w['lost']or w['controller']or w['active'])
  assert w['main']and w['offline']and w['ready']=='1'and w['locked']and w['buffers']==[1,1]
  assert w['vehicles']==5 and w['lifts']==2 and w['solve']==w['restored']==w['step']>=18 and not(w['bypass']or w['fallback'])
  assert w['view']==[872,520,1]
  steps.append(w['step'])
 assert all(z['old']==[None]*9 for z in x['storage'])
 assert x['exitSlot']==slot(x,'end')['current']
 trusted=[z for z in x['events'] if z.get('trusted')]
 clicks=[z for z in trusted if z['type']=='click']
 assert all(z['device']=='mouse'for z in clicks)
 assert sum(z['id']=='settings'for z in clicks)==docs
 assert sum(z['id']=='importSave'for z in clicks)==len(x['imports'])==sum(z.get('id')=='saveFile'and z['type']=='change'for z in trusted)
 assert sum(z['id']=='confirm'for z in clicks)==sum(q['action']=='restore' for q in x['imports'])
 assert sum(z['id']=='cancel'for z in clicks)==sum(q['action']=='cancel' for q in x['imports'])
 gestures=[z for z in trusted if z.get('id')in ['exportSave','exportPrevious']]
 assert len(gestures)==3*n
 controls+=len(clicks)
 for j,y in enumerate(x['exports']):
  name=y['nameTag'];previous=y['previous']
  assert name not in names;names.add(name)
  assert y['newFile']and y['sameOriginBlob']and y['artifact']==y['file']and y['mode']==0o600 and 0<y['bytes']<=1048576
  assert dict(name=name,file=y['file'])in r['afterExit']
  assert y['unchangedSiblings']==j+len(r['priorFiles'])
  assert y['payloadHash']==slot(x,y['label'])['backup' if previous else 'current']
  assert y['target']==('exportPrevious'if previous else 'exportSave')
  seq=gestures[3*j:3*j+3]
  assert [z['type']for z in seq]==['pointerdown','pointerup','click']and seq[-1]['active']
  assert all(z['id']==y['target']and z['doc']==y['doc']for z in seq)
  assert y['confirmed']=='存档已保存到用户主目录的 Downloads/WindStars 文件夹'
  box=y.get('afterScroll',y['box'])
  assert box['within']and box['visible']and box['role']=='status'and box['opacity']=='1'
  pair=x['responses'][2*j:2*j+2]
  assert [(z['request'],z['reply'])for z in pair]==[('ask-previous' if previous else 'ask-current','ticket'),('ticket','written')]
  assert all(z['doc']==y['doc']and z['status']==204 for z in pair)
  exportCount+=1
 for y in x['imports']:
  before=slot(x,y['label']+'-before')
  if y['action']=='bad':
   assert y['unchanged'] and '存档校验失败' in y['message']
   same(before,slot(x,y['label']+'-rejected'));continue
  assert y['unchangedAtPreview'] and '恢复并重启'in y['preview']and '当前进度将先备份'in y['preview']
  same(before,slot(x,y['label']+'-preview'))
  if y['action']=='cancel':
   assert y['unchanged']and y['message']=='未变更'
   same(before,slot(x,y['label']+'-cancelled'));continue
  boot=x['boot'][y['doc']]
  assert boot['current']==y['offered']==y['initial'] and boot['backup']==y['previous']
  assert y['delta']<=.25 and y['worldDelta']<=.25
r1,r2,r3=s['runs']
assert r1['priorFiles']==[]and len(r2['priorFiles'])==1 and r3['priorFiles']==r2['afterExit']
assert r2['priorFiles'][0]['file']==h(b'private synthetic sibling\n')
assert all(not x['boot'][0]['current']and not x['boot'][0]['backup']for x in [a,b])
assert [q['label']for q in a['imports']]==['load-A']
assert [q['label']for q in b['imports']]==['load-B','damaged','cancel-A','restore-A']and not c['imports']
for x,key in [(a,'A'),(b,'B')]:
 assert x['imports'][0]['file']==seeds[key]['file']and x['imports'][0]['initial']==seeds[key]['payloadHash']
assert not a['menus'][0]['visible']and a['menus'][1]['visible']
main,repeat=a['exports']
assert main['file']==repeat['file'] and main['nameTag']!=repeat['nameTag']
assert main['file']!=seeds['A']['file'] and slot(a,'load-A-live')['data']['shake'] and not main['data']['shake']
assert any(z.get('id')=='shake'and z['trusted'] and z['type']=='click'for z in a['events'])
assert main['data']['count']==[2,3,1,0,0,0]and main['data']['volume']==.37
start=out(b,'B-start');prior=out(b,'B-before')
assert prior['data']['count']==[2,1,1,0,0,0]and prior['data']['volume']==.69 and prior['data']['shake']
assert prior['data']['region']=='windstars.base.site.mirror'
for key in ['quests','stars']:assert main['data']['fieldHash'][key]!=prior['data']['fieldHash'][key]
assert out(b,'B-start-backup')['file']==start['file']
for key in ['cancel-A','restore-A']:
 trial=imp(b,key)
 assert trial['file']==main['file']and trial['nameTag']==main['nameTag'] and trial['offered']==main['payloadHash']
 assert '2 个观景点 / 3 枚星光'in trial['preview']
assert slot(b,'protected')['current']==prior['payloadHash']and slot(b,'protected')['backup']==start['payloadHash']
assert b['boot'][2]['current']==main['payloadHash']
assert b['boot'][3]['current']==out(b,'B-current-before-refresh')['payloadHash']
assert c['boot'][0]['current']==b['exitSlot']==out(b,'B-before-restart')['payloadHash']and c['restart']['exactAtExit']
assert out(b,'B-original-backup')['file']==out(c,'restart-backup')['file']==prior['file']
assert all(t['backup']==prior['payloadHash']for t in b['storage']if t['doc']>=3)
assert all(t['backup']==prior['payloadHash']for t in c['storage'])
state=[slot(b,k)for k in ['restore-A-live','B-current-before-refresh','refreshed','B-before-restart']]+[slot(c,k)for k in ['initial','restart-current']]
deltas=[compare(main['data'],z['data'])for z in state]
actors=[same_actor(x,i,main['data'])for x,i in [(b,3),(b,4),(c,1)]]
assert len(set(x['engine'] for x in logs))==1
# The first pair demonstrably failed before the fix. Do not mix its observations
# with this run, even when the two exports happen to contain identical bytes.
f0=read('first-sessions.json');fa,fb=[read('first-'+x+'.json')for x in 'AB']
assert f0['status']=='HOLD'and [z['exit']for z in f0['runs']]==[0,1]
assert f0['runs'][0]['evidence']==pin('first-A.json')
assert f0['manifest']==fa['manifest']==fb['manifest']=='30c3e8dfbf2f4c4747b50d3c723d2ea189ead32594efc8a19855f7cb0a7a21ac'
assert f0['driver']==fa['driver']==fb['driver']=='1a370501323c174fb9a95ca6b07652ba901372de9812ad7a5fd54e4858d3fdf8'
assert fa['status']=='CLOSED'and fb['status']=='HOLD'and fb['failure']['phase']=='B-start-backup'
assert slot(fb,'B-before')['backup']==out(fb,'B-start')['payloadHash']and fb['contextClosed']and not fb['errors']
# Independently validate identities encoded by the old, unchanged SaveBook.
def ids(values):return h(json.dumps(values,separators=(',',':')).encode())
for q,place,stars,quest in [(main,'silver',[4,12,22],'dawn'),(prior,'mirror',[9],'dusk')]:
 fields=q['data']['fieldHash']
 assert fields['stars']==ids(['windstars.base.star.%03d'%n for n in stars])
 assert fields['quests']==ids(['windstars.cloud-harbor.'+quest+'.beacon'])
 assert fields['unlocked']==ids(['windstars.base.site.'+z for z in ['meadow',place]])
if work==here:
 disk=read('disk.json')
else:
 import subprocess
 disk=json.loads(subprocess.check_output([sys.executable,'-B',str(here/'postcheck.py'),str(work)]))
assert disk['script']==pin('postcheck.py')and disk['sessions']==pin('sessions.json',work)
assert disk['sameRepeatBytes']and disk['sameOldBackupBytes']and disk['sameProgressPreferencesAndClock']and disk['unrelatedSiblingPreserved']
assert len(disk['verifiedAfterAllExits'])==exportCount
for x in logs:
 for e in x['exports']:
  d=by(disk['verifiedAfterAllExits'],e['label'])
  assert d['file']==e['file']and d['bytes']==e['bytes']and d['content']==e['payloadHash']and d['group']==x['profile']
print(json.dumps(dict(
 scope='isolated desktop Web, synthetic files, offline Linux Chromium software graphics',
 status='PASS',source=build['source'],manifest=build['manifest'],launcher=build['launcher'],
 profiles=2,processes=3,documents=len(steps),engine=a['engine'],stepsAtChecks=steps,mouseClicks=controls,
 exports=exportCount,filesDecodedAfterAllExits=len(disk['verifiedAfterAllExits']),uniqueOutputNames=len(names),existingSiblingIntact=True,exits=[len(r['afterExit']) for r in s['runs']],
 Afile=main['file'],Abytes=main['bytes'],Acontent=main['payloadHash'],Aimport=imp(b,'restore-A')['file'],
 Bfile=prior['file'],Bbackup=out(c,'restart-backup')['file'],BbackupContent=prior['payloadHash'],
 invalidUnchanged=True,cancelUnchanged=True,firstRestoreExact=True,reloadExact=True,restartExact=True,
 stars=3,quests=1,volume=.37,shake=False,settingsAndClockExact=True,
 actorDistanceMetres=actors,maxStoredDistanceMetres=max(deltas),separateLegacyNodeValues=8,browserEmptyLegacyGuards=9,
 notRun=['user profiles or real saves','native Windows and Edge / CMD','Android bridge or APK','long journey','dynamic clearance','hardware FPS'],
 evidence={z:pin(z+'.json',work)for z in modes+['sessions']}),indent=2,ensure_ascii=False))
