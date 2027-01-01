"""Verify anonymized 877 import evidence without a browser, a save file, or the private game."""
from pathlib import Path
import hashlib,math,json,sys,re
if not __debug__:raise SystemExit('enable assertions')
root=Path(__file__).resolve().parent
def sha(b):return hashlib.sha256(b).hexdigest()
def h(k):return sha((root/k).read_bytes())
def data(k):return json.loads((root/k).read_bytes())
def rows(k):return [json.loads(x)for x in (root/k).read_bytes().splitlines()]
def only(records):
 assert len(records)==1
 return records[0]
def select(events,tag,**props):
 return [v for v in events if (v.get('tag')or v.get('event'))==tag and all(v.get(k)==val for k,val in props.items())]
def unique(events,tag,**props):return only(select(events,tag,**props))
def following(a,order):
 ix=[a.index(q)for q in order]
 assert len(set(ix))==len(ix)and sorted(ix)==ix
def dig(r):return dict(sha=r['sha'],bytes=r['bytes'])
def snapshot(r):return {x:r[x] for x in ['main','mirror','backup','guide','extra']}
def concise(payload):return json.dumps(payload,ensure_ascii=False,separators=(',',':')).encode()
def field(r,keys):return {k:r[k]for k in keys}
def checksum(b):return dict(bytes=len(b),sha=sha(b))
proof=data('source-check.json')
game=data('launcher.json');build=data('build.json')
proc=data('processes.json');bundle=data('dom-build.json')
lease=data('lease.json')
assert lease['attempts']==1 and lease['exit']==73 and not lease['exclusive'] and not lease['stages']
assert lease['driver']==h('journey.mjs') and lease['result']=='HOLD renderer busy'
assert lease['launcher']==game['launcher']and lease['bridge']==game['port']==bundle['bridge']==proc['port']
assert proof['source']==game['source']==build['source']==bundle['source']==proc['source']=='2c70af1782e3f8b29d75767b9ff8cb3a83ae0d2c189b2fd5dc6d90936ab0e38e'
assert proof['web']==game['web']==build['manifest']==bundle['web']==proc['web']=='94f373cf6d12dc75ce3d63a56b2d94620ac70d517abde264e088aee502eb632b'
assert [build['sourceFiles'],build['entries'],build['identicalAssets'],game['directFiles']]==[877,101,70,121]
assert proc['driver']==h('dom.mjs')and proc['mount']==bundle['mount']==h('menu.ts')
assert proc['inputManifest']==h('dom-build.json')and proc['precheck']==h('source-check.json')
assert bundle['css']==build['cssSHA']and len(bundle['inputs'])==8 and bundle['realMenuAndBridge']and not bundle['worldMounted']
assert proc['distinctProfiles']and proc['testOnly']and proc['closedAll']
assert not any(proc[k]for k in ['webgl','physicalOSPicker','gameBoot','rendererLeaseAttempts'])
assert proof['priorTrace']=='95fa5c0a8a924087145de0d744669abc80eac69399e56845b68f88979ff63274'
assert proof['priorExit']=='50307ea81ed8a26d2dcfb4f56970c6dcf6343efa9d09aced532ca7673db54d4f'
assert all(proof[k]for k in ['twoVerifiedCloses','closedBefore','testOnly','priorDownloadDirectoryAbsent'])
assert [q['stage'] for q in proc['stages']]==['compile','export','restore','cold']
assert all(q['exit']==0 and q['durationS']<q['deadlineS']and q['isolatedProcessExited']for q in proc['stages'])
assert proc['afterSourceClose']==proc['afterColdClose']
assert proc['afterSourceClose']['sourceBucket']!=proc['afterReceiverClose']
assert proof['oldReceipt']=='0f369dd77669450517b1a15ad35c6fdf52c0ab369ab9c79ed4996fa680306d92'
journal='windstars.base.journal.windward'
visits=['windstars.base.trail.summit',journal]
sites=['windstars.base.site.meadow','windstars.base.site.starfall']
badge='已收录 · 风写在松梢'
current='c8babfa6363f5ac2ac3183551a1942b28aa9512bf9e63fe372a0412d3c1c47af'
oldfile='92d875e3877402640d054890eb715dedb3db0a1944b86ae5ecfdd0d33b546ec6'
assert proc['afterColdClose']['file']==current and proc['afterColdClose']['size']==782
assert proc['savedAgain']==sorted([current,oldfile])
expectedButtons={
 'export':['settings','SUMMARY','exportSave'],
 'restore':['settings','SUMMARY','importSave','confirm','settings','SUMMARY'],
 'cold':['settings','SUMMARY','exportSave','exportPrevious']}
expectedSaves={'export':['save'],'restore':[],'cold':['save','previous']}
dataByStage={};nameTags=[]
for step in proc['stages'][1:]:
 k=step['stage'];f=k+'.jsonl'
 assert h(f)==step['sha']and step['closed']
 r=rows(f);dataByStage[k]=r
 assert len(r)==step['events']and all(e['stage']==k for e in r)
 assert all(a['ms']<=b['ms']for a,b in zip(r,r[1:]))
 assert not select(r,'error')and not select(r,'halt')
 started=unique(r,'started')
 assert started['newProfile']==(k=='restore')and started['sourceReadOnly']==(k=='export')
 assert started['webglDisabled']and started['offline']and not started['game']and not started['world']
 assert started['bridge']==game['port']and started['menu']==bundle['sourceDOM'if k=='export'else'targetDOM']
 closed=unique(r,'closed')
 assert closed['closed']and closed['disconnected']and closed['errors']==0
 complete=unique(r,'complete')
 assert r[-2:]==[closed,complete]and complete['closed']and not complete['actualRevisit']and complete['settingsOnly']
 n=2 if k=='restore'else 1
 assert complete['nav']==len(select(r,'opened'))==n
 assert complete['requests']==sorted(['css','shell','menu']*n)
 assert complete['choosers']==len(select(r,'chooser'))==int(k=='restore')
 assert len(select(r,'mounted'))==len(select(r,'ready'))==n
 for m in select(r,'mounted'):
  earned=k!='restore'or m['doc']==2
  assert m['secure']and m['origin']and m['existing']==m['parsed']==earned
  assert m['badge']==(badge if earned else None)and m['backup']==(earned and k!='export')
 for c in select(r,'controls'):
  assert c['current']==['导出存档',True]and c['load']==['导入存档',True]
  assert c['previous']==['导出上次备份',k=='cold'or k=='restore'and c['doc']==2]
 taps=select(r,'target');inputs=select(r,'input')
 assert 3*complete['taps']==len(inputs)==len(taps)*3==len(expectedButtons[k])*3
 for i,tap in enumerate(taps):
  ev=inputs[i*3:i*3+3]
  following(r,[tap,*ev])
  assert [x['event']for x in ev]==['pointerdown','pointerup','click']
  assert not tap['disabled']
  assert all(x['which']==expectedButtons[k][i]and x['device']=='touch'and x['trusted']and x['activated']and x['hit']and x['doc']==tap['doc']and [x['x'],x['y']]==tap['p']for x in ev)
 bridges=select(r,'bridge');blobs=select(r,'blob');outs=select(r,'written')
 assert len(bridges)==len(outs)*2==complete['downloads']*2==len(blobs)*2==len(expectedSaves[k])*2
 for i,kind in enumerate(expectedSaves[k]):
  first,receipt=bridges[2*i:2*i+2];out=outs[i];blob=blobs[i]
  previous=kind=='previous'
  following(r,[unique(r,'input',event='click',which='exportPrevious'if previous else'exportSave'),first,blob,receipt,out,closed])
  assert first['kind']==out['kind']==blob['kind']==kind and blob['localBlob']
  assert first['code']=='ticket'and receipt['kind']=='receipt'and receipt['code']=='written'
  assert all(t['status']==204 and t['method']=='GET'and t['noBody']for t in (first,receipt))
  assert first['nameHash']==out['nameHash']==blob['nameHash']==receipt['nameHash']
  nameTags.append(out['nameHash'])
  assert out['status']=='存档已保存到用户主目录的 Downloads/WindStars 文件夹'
  assert dig(out)==dict(sha=oldfile if previous else current,bytes=515 if previous else 782)
  key='previous' if previous else 'current'
  assert field(out,complete[key])==complete[key]
 assert complete['writes']==len(select(r,'write'))==(5 if k=='restore'else 0)
 if k!='export':
  assert complete['sourceFileRetained']and step['originalFileUnchanged']and step['sourceDBUnchanged']
  q=unique(r,'verified-source-file');assert q['sha']==current and q['nameHash']==nameTags[0]
assert len(set(nameTags))==3
ex,im,cold=[dataByStage[k]for k in ['export','restore','cold']]
old,new,loaded=map(lambda q:snapshot(unique(q,'state',which='on-open')),[ex,im,cold])
assert all(snapshot(e)==old for e in select(ex,'state'))
assert all(snapshot(e)==loaded for e in select(cold,'state'))
assert all(not s['extra']for s in [old,new,loaded])
assert old['backup']is None and old['guide']['sha']==proof['guide']
assert new['guide']is new['backup']is loaded['guide']is None
assert old['main']==loaded['main']==unique(ex,'written')['main']==unique(cold,'written',kind='save')['main']
m=old['main'];initial=new['main']
assert m['sha']==proof['oldReceipt']and m['bytes']==proof['bytes']==596
assert m['visits']==proof['visits']==visits and m['unlocked']==sites
assert m['quality']==2 and not m['adaptive']and m['fields']['prefs']==proof['prefs']
assert m['position']['layer']=='L+1'and m['position']['region']==sites[1] and m['position']['xyz']==proof['offset']
assert m['position']['yaw']==-2.400283547590417
assert all(m[k]==initial[k]==[]for k in ['stars','items','quests','enabled'])
for rec in [m,initial]:
 assert len(rec['fields'])==11
 for k in ['stars','visits','unlocked','items','quests','enabled','position']:assert sha(concise(rec[k]))==rec['fields'][k]
assert old['mirror']==loaded['mirror']==checksum(concise(dict(open=[0,3],found=[])))
assert new['mirror']==checksum(concise(dict(open=[0],found=[])))
assert initial==loaded['backup']==unique(cold,'written',kind='previous')['main']
assert initial['bytes']==347 and initial['position']is None and initial['visits']==[]and initial['unlocked']==sites[:1]
assert snapshot(unique(im,'state',which='before-confirm'))==new
assert snapshot(unique(im,'state',which='after-confirm-reload'))==snapshot(unique(im,'state',which='after-reopen-settings'))==loaded
binding=unique(im,'binding');selection=unique(im,'selected');preview=unique(im,'preview')
assert not binding['physicalOSPicker']and binding['slot']==['saveFile','file','.json,application/json']
assert selection['trusted']and selection['input']=='saveFile'and dig(selection)==dig(unique(ex,'written'))
assert preview['detail']=='导入存档 · 2 个观景点 / 0 枚星光。当前进度将先备份。'and preview['actions']==[['恢复并重启',True],['取消',True]]and preview['ready']
boundary=unique(im,'consent-boundary')
assert boundary['whilePreview']==0 and boundary['priorWrites']==2 and boundary['sourceMain']==m['sha']and boundary['targetBefore']==initial['sha']
changes=select(im,'write')
assert [q['role']for q in changes]==['main','mirror','backup','main','mirror']
assert [q['event']for q in changes]==['domStorageItemAdded']*3+['domStorageItemUpdated']*2
assert [q['before']for q in changes]==[None,None,None,dig(initial),new['mirror']]
assert [q['after']for q in changes]==[dig(initial),new['mirror'],dig(initial),dig(m),loaded['mirror']]
following(im,[changes[0],changes[1],unique(im,'input',event='click',which='importSave'),unique(im,'chooser'),binding,selection,preview,boundary,unique(im,'input',event='click',which='confirm'),changes[2],changes[3],unique(im,'opened',doc=2),changes[4],unique(im,'confirmed')])
result=dict(source=game['source'],web=game['web'],fullWebGL='HOLD renderer busy, one nonblocking request',desktopDOM='PASS scoped browser menu plus real desktop bridge',
 profiles=2,coldCloseChecks=3,trustedTaps=sum(map(len,expectedButtons.values())),events=sum(map(len,dataByStage.values())),
 file=dig(unique(ex,'written')),main=dig(m),previous=dig(initial),previousEnvelope=dig(unique(cold,'written',kind='previous')),
 visiblePreview=preview['detail'],naturalWebOrigin='970cda6',visits=visits,stars=m['stars'],unlocked=m['unlocked'],prefs=m['fields']['prefs'],position=m['position'],
 confirmationWrites=['backup','main','mirror'],previewWrites=0,sourceWrites=0,guideTransferred=False,allElevenFieldHashesEqual=True,exactReexport=True,
 physicalOSPicker='NOT RUN',originalDesktopFullWorldRevisit='NOT RUN',Windows='NOT RUN',Android='NOT RUN',hardwareFPS='NOT RUN')

prefix='windstars.mirror-perf.127k.windstars.u01-g-m02-unified-copy-v2.'
mainKey=prefix+'windstars.save.2'
mirrorKey=prefix+'wind-stars-v1'
backupKey=prefix+'windstars.backup.import'
guideKey='windstars.u01-g-copy-v2.wayfinding.1'
plain=sorted([mainKey,mirrorKey,backupKey])
guided=sorted(plain+[guideKey])
assert proof['guide']==sha(concise(dict(target=None,signs=True)))
def clean(r):return {k:v for k,v in r.items()if k not in ('event','n','label')}
def slot(events,label):return unique(events,'storage',label=label)
def controls(items):return [q['control']for q in select(items,'button')]
def xz(a,b):return math.hypot(a[0]-b[0],a[2]-b[2])
def did(save,withGuide,backup):
 assert save['keys']==(guided if withGuide else plain)
 assert save['navigation']==(proof['guide']if withGuide else None)
 assert save['backupHash']==backup and save['prefs']==proof['prefs']
 assert save['visits']==visits and save['unlocked']==sites
 assert save['stars']==save['quests']==save['items']==[]
 assert save['region']==sites[1]and save['layer']=='L+1'and save['quality']==2 and not save['adaptive']
 assert set(save['changed']).issubset({'clock','position'})
def samples(rows):
 s=select(rows,'sample')
 for i,v in enumerate(s):
  assert v['ground']and not v['busy'] and v['locked']and v['buffers']==[True,True]
  assert (v['bones'],v['clips'],v['q'],v['vehicles'],v['lifts'])==(65,28,2,5,2)
  assert v['colliders']>0 and v['n']==v['restored']==v['steps']==(i+1)*6
  assert not v['fallback']and not v['bypass']
  if i:assert xz(v['p'],s[i-1]['p'])<.94
 assert s and rows[-1]['n']==s[-1]['n']
 return s
def checkCpu(base,tail,success):
 c=data(base+'cpu.json')
 assert c['tail']==h(tail)and c['source']==proof['source']and c['web']==proof['web']
 assert c['cpuOnly']and c['realDiskFile']and c['simulatedFilePicker']and not c['realWebGL']
 assert c['identicalFile']==current and c['prior']=='eb3b66f0a05fa16ad754e649f5240972d22a5405bd8ac3ec66c99e8b8fe01ffc'
 assert [s['mode'] for s in c['stages']]==['pick','revisit']
 log=[]
 for part in c['stages']:
  mode=part['mode'];f=base+mode+'.jsonl'
  assert h(f)==part['sha']and part['newStorage']==(mode=='pick')
  r=rows(f);log.append(r)
  assert part['records']==len(r)and part['n']==r[-1]['n']and part['last']==r[-1]['event']
  assert all(a['n']<=b['n'] for a,b in zip(r,r[1:]))
  fixture=unique(r,'fixture')
  assert fixture['source']==proof['source']and fixture['web']==proof['web']and fixture['raw']==build['indexSHA']
  assert fixture['observed']=='087836c84c2d75a3217dc8bafb54343573bb3c7bb26d82fa9f7c41753712efcd'
  assert fixture['expectedMain']==m['sha'] and fixture['file']==current and fixture['world']and not fixture['inputTrusted']and not fixture['realBrowser']
  s=samples(r)
  if success or mode=='pick':
   assert not select(r,'failure')and r[-1]['event']=='exit'and part['exit']==0 and part['diskExportsUnchanged']
   assert r[-1]['frameCount']==len(s)and r[-1]['fileRetained']and not r[-1]['errors']
   assert r[-1]['reloads']==r[-1]['metadata']==int(mode=='pick')
  else:
   assert part['exit']==1 and r[-1]['event']=='failure' and r[-1]['n']==144 and r[-1]['call']=='driver.mjs:168:9'
 a,b=log
 assert not slot(a,'boot')['keys']and controls(a)==['settings','importSave','恢复并重启']
 assert a[-1]['n']==12 and xz(samples(a)[-1]['p'],[0,0,115])<.1
 disk=unique(a,'host-file')
 assert disk['actualDiskFile']and disk['size']==782 and disk['sha']==current
 assert disk['simulatedChooser']and disk['activations']==1 and not disk['trusted']
 assert unique(a,'preview')['message']==preview['detail']+'恢复并重启取消'
 assert clean(slot(a,'fresh'))==clean(slot(a,'before-confirm'))
 assert slot(a,'fresh')['keys']==sorted([mainKey,mirrorKey])and not slot(a,'fresh')['visits']
 backup=unique(a,'backup')
 assert backup['region']==sites[0]and backup['layer']=='L0'and not backup['earned']
 assert xz(backup['offset'],slot(a,'fresh')['xyz'])<.25
 following(a,[disk,unique(a,'preview'),slot(a,'before-confirm'),unique(a,'button',control='恢复并重启'),unique(a,'reload-request'),slot(a,'after-confirm'),slot(a,'closed')])
 assert clean(slot(a,'closed'))==clean(slot(a,'after-confirm'))==clean(slot(b,'boot'))
 start=slot(b,'boot');arrived=slot(b,'after-world')
 did(start,False,backup['sha']);did(arrived,False,backup['sha'])
 assert start['sha']==m['sha']and not start['changed']and start['mirror']==new['mirror']['sha']
 assert arrived['mirror']==proof['mirror']
 landing=unique(b,'landing')
 assert landing['ground']and landing['landing']==xz(landing['p'],landing['saved'])<.25
 assert landing['saved']==[130+proof['offset'][0],None,-142+proof['offset'][2]]
 card=unique(b,'card')
 assert '循星之旅　1 / 7　流灯茶棚'in card['text']and card['count']=='0'
 assert select(b,'panel')[0]['heading']==badge and '重访风栖坡'in select(b,'panel')[0]['buttons'][0]
 assert select(b,'panel')[1]['heading']=='松梢向哪一簇花偏？'
 assert controls(b)[:9]==['map','view L0','close','map','wayNavigate','重访风栖坡','map','wayNavigate','冰蓝星花']
 did(slot(b,'before-return'),True,backup['sha'])
 if not success:
  assert not select(b,'returned')and len(select(b,'walk'))==1
  return
 assert c['firstFailure']==h('first-revisit.jsonl')
 did(slot(b,'before-guidance'),False,backup['sha'])
 did(slot(b,'guidance'),True,backup['sha'])
 assert slot(b,'before-guidance')['sha']==slot(b,'guidance')['sha']
 following(b,[slot(b,'before-guidance'),unique(b,'button',control='重访风栖坡'),slot(b,'guidance'),unique(b,'button',control='冰蓝星花'),slot(b,'before-return'),unique(b,'returned'),slot(b,'after-return')])
 assert controls(b)[9:]==['map','wayNavigate','close']
 keys=[e for e in b if e['event']in ('keydown','keyup')]
 assert [(e['event'],e['code'],e['trusted'])for e in keys]==[(k,x,False)for x in ['KeyW','KeyS']for k in ['keydown','keyup']]
 assert select(b,'panel')[-1]['heading']==badge
 assert unique(b,'returned')['message']=='再访 · 风写在松梢'and unique(b,'returned')['ground']
 assert clean(slot(b,'before-return'))==clean(slot(b,'after-return'))
 for label_ in ['before-return','after-return','closed']:
  state=slot(b,label_);did(state,True,backup['sha'])
  assert state['mirror']==proof['mirror']
 positions=samples(b)
 walks=select(b,'walk')
 assert [e['code']for e in walks]==['KeyW','KeyS']
 for w in walks:
  begin=unique(b,'keydown',code=w['code'])['n']
  p=[e['p'] for e in positions if begin<=e['n']<=w['n']]
  assert len(p)>2 and abs(sum(xz(x,y)for x,y in zip(p,p[1:]))-w['path'])<1e-6 and w['remaining']<.9
 assert xz(positions[-1]['p'],[130,0,-142])<1.1
 assert xz(slot(b,'closed')['xyz'],[0,0,0])<1.1
 result.update(cpu=dict(status='PASS separate CPU import and cold gameplay revisit',input='host callback, simulated file selection, real cold re-export',fixtureFile=current,
  firstAttempt='FAIL test expected no guide key after selecting revisit, step 144',firstFailure=c['firstFailure'],secondAttempt='new independent receiver',
  importSteps=a[-1]['n'],revisitSteps=b[-1]['n'],samples=len(positions),landingXZ=landing['landing'],card=card['text'],starCount=card['count'],
  sizes=[round(r['path'],6)for r in walks],walkXZ=round(sum(r['path']for r in walks),6),returnAt=unique(b,'returned')['n'],message=unique(b,'returned')['message'],
  beforeReturn=slot(b,'before-return')['sha'],afterReturn=slot(b,'after-return')['sha'],worldAutoSaveChanged=arrived['changed'],exitChanged=slot(b,'closed')['changed'],
  backup=backup['sha'],guideCreatedByRevisit=proof['guide'],keysAtExit=len(slot(b,'closed')['keys']),groundedSamples=sum(q['ground'] for q in positions),
  enabledBuffers=2,fallbackSamples=0,visits=slot(b,'closed')['visits'],stars=slot(b,'closed')['stars'],items=slot(b,'closed')['items'],quests=slot(b,'closed')['quests']))
checkCpu('first-','cpu-tail.mjs',False)
checkCpu('','cpu-guidance.mjs',True)

integrity=data('post.json')
assert integrity['profilesClosed']and integrity['sourceBucketUnchanged']and integrity['sourceExportUnchanged']
assert integrity['distinctOutputFiles']==3 and integrity['first']==integrity['second']==current and integrity['previous']==oldfile
assert integrity['compareBytes']and integrity['allCanonical']and [integrity[k]for k in ('mainLength','backupLength','fields')]==[596,347,11]
print(json.dumps(result,ensure_ascii=False,indent=1))
