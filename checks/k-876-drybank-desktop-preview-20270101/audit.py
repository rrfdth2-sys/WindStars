"""Offline replay of the paired clean-room menu evidence and the one production launch.
No network, browser, executable patch, player directory or original archive needed.
"""
import hashlib,sys,math,json,zipfile
from pathlib import Path
if not __debug__:raise SystemExit("enable assertions")
root=Path(__file__).resolve().parent
def read(k):return (root/k).read_bytes()
def load(k):return json.loads(read(k))
def sha(b):return hashlib.sha256(b).hexdigest()
def digest(k):return sha(read(k))
def field(v):return sha(json.dumps(v,separators=(',',':')).encode())
def one(seq,**args):
 result,=[r for r in seq if all(r.get(k)==v for k,v in args.items())]
 return result
i=load('inputs.json');b=load('build.json');p=load('overlay.json')
assert i['players']['DryBank']['source']==b['before']=='34267cc88a3c14bd32276e876be7d350b503556814c215638df50d0540e6d145'
assert i['players']['DryBank']['web']==b['priorWeb']=='574e2a40605c3647f4a923c9104b78c85f83a2d3c0a764126ae6c4fca6fe28ee'
assert i['overlay']=='44ca5c3df616149bec1c9fadc8826d3fdc666ed9fbfefa51b776188cb63381e4'
assert i['dependencyFiles']==3234 and i['players']['Seat']['files']==870
assert b['sourceChanges']==['src/core/manage.ts'] and b['sourceFiles']==876 and b['reverse']
assert digest('preview.patch')==b['patch']=='2d7f789049a30340bd2286cf82bb060e66d40bd9952e8a9b8087acf823f7dab7'
assert b['source']=='c8a619c21827407fa3c4d51792795da5fc941d608651bffab60b87bb9d20f83b'
assert b['manifest']=='bc7f199266391203cc86571ac11913f7cdd2c73a2b9fce0e4076f295886365a9'
assert b['observer']=='93ffd64a18bb4acece1d0fad05c87780ea06636131bd0db242c9667d2330bcb2'
assert b['checks']=={'effective':57,'pins':102,'entries':101,'storage':30,'rejected':6,'typecheck':True,'identicalAssets':70,'runtime':'a340a2adca614f8eaf04309fa599d2cf146e21f8521491d1a6d3117af4153a99','flagsAdded':[]}
assert len(b['changed'])==p['memoryPatched']==15 and b['fixedCount']==86 and p['filenamesOnly']==14
assert sum(r['newBytes']-r['oldBytes'] for r in b['changed'])==195
assert p['byteEqual']==101 and p['stockIntact']==120 and p['badDeltaRejected'] and p['wrongBaseRejected']
assert set(p['added'])=={'desktop.mjs','desktop-save.mjs','desktop-update.json','Play-Desktop.cmd'}
assert p['verified']=={'desktop.mjs':'OK 101 '+b['manifest'],'play.mjs':'OK 101 '+b['priorWeb']}
a=load('dom-before.json');u=load('dom-after.json')
assert a['result']=='REPRODUCED'and u['result']=='PASS DOM ONLY'
seat,baseline=a['runs'];candidate,=u['runs']
assert seat['source']==baseline['source']==b['oldManage']and candidate['source']==b['manage']
assert baseline['entry']==b['oldIndex']and candidate['entry']==b['index']
assert baseline['launcher']==p['priorQA']and candidate['launcher']==p['added']['desktop.mjs']
def eventCount(r,kind,k,trust=True):
 return sum([event,key,trusted]==[kind,k,trust]for _,event,key,trusted in r['events'])
for r in (seat,baseline,candidate):
 assert r['closed'] and not r['errors'] and not r['unexpected']
 assert all(f[0]<=g[0]for f,g in zip(r['events'],r['events'][1:]))
 assert eventCount(r,'click','importSave')==eventCount(r,'change','saveFile')==eventCount(r,'click','saveFile',False)
 assert all(trust or (t=='click'and (k=='saveFile'or(r is candidate and k=='exportSave')))for _,t,k,trust in r['events'])
assert seat['downloads']==eventCount(seat,'click','exportSave')==1
assert a['download']['stars']==1 and a['download']['body']==seat['checkpoints'][0]['stored']['main']
wanted='导入存档 · 1 个观景点 / 1 枚星光。当前进度将先备份。'
invalid='操作未完成 · Error: 存档校验失败'
ab={}
for case,r in [('baseline',baseline),('updated',candidate)]:
 changed=case=='updated'
 checks=r['checkpoints']
 data={c['label']:c for c in checks}
 initial=data['initial']['stored']
 assert len(data)==len(checks)and all(x['stored']==initial for x in checks[:10])
 assert initial['stars']==0 and not initial['backup']and initial['ids']==field([])
 assert initial['main']['size']==347 and initial['mirror']['size']==23
 assert all(not data[k]['visible'] and not data[k]['yes'] and not data[k]['preview'] and data[k]['enabled'] for k in ('invalid','user-cancelled','oversize'))
 text={}
 for first,then,msg in [('invalid','valid-after-invalid',invalid),('user-cancelled','valid-after-cancel','未变更'),('oversize','valid-after-size','操作未完成 · Error: 存档超过 1 MiB')]:
  assert data[first]['status']==msg
  new=data[then]
  assert new['preview']==wanted and new['yes']=='恢复并重启'and new['visible']and new['enabled']and not new['selected']
  assert new['status']==(''if changed else msg)
  text[then]=new['status']
 held=data['original-read-pending'];end=data['slow-read-finished']
 assert held['status']=='未变更'and not held['visible']and held['enabled']!=changed
 assert end['preview']==wanted and end['visible'] and end['enabled'] and end['selected']==int(not changed)
 assert r['whileReading']==dict(controlled=True,secondPickers=int(not changed),selectedAtEnd=int(not changed))
 assert r['navigations']==int(changed)
 ab[case]=dict(status=text,readDelay=r['whileReading'],checkedBeforeConfirm=10)
assert baseline['checkpoints'][0]['stored']==initial
assert not baseline['downloads'] and not baseline['http']
def get(k):return data[k]['stored']
rest=get('confirmed-reload')
assert rest['main']==a['download']['body'] and rest['backup']==initial['main']
assert rest['stars']==1 and rest['ids']==field(['windstars.base.star.001'])
assert rest['mirror']==seat['checkpoints'][0]['stored']['mirror']
assert all(q['stored']==rest for q in checks[10:17])
assert not data['confirmed-reload']['visible']and '失败'not in data['confirmed-reload']['status']
assert candidate['denied']==['unavailable']*3 and candidate['conflictPreserved']
assert '直接点按存档导出' in data['script-cannot-export']['status']
assert '未确认文件保存'in data['reserved-path-visible-failure']['status']==data['keep-separate-download-error']['status']
assert data['keep-separate-download-error']['visible']
assert candidate['noClobber'] and candidate['downloads']==3 and eventCount(candidate,'click','exportSave')==2
assert eventCount(candidate,'click','exportPrevious')==1 and eventCount(candidate,'click','confirm')==2
previous,download=candidate['saved']
assert previous['body']==initial['main']and download['file']==a['download']['file']
clash=get('other-test-writer')
assert clash['stars']==2 and clash['ids']==field(['windstars.base.star.001','windstars.base.star.002'])
assert clash['backup']==rest['backup'] and get('conflicting-restore-blocked')==clash
assert data['conflicting-restore-blocked']['status']=='操作未完成 · Error: 另一页面已保存，请刷新'
out=dict(candidate=b['manifest'],source=b['source'],stock=p['stockIntact'],identical=p['byteEqual'],pairedMenus=ab,
 dom=dict(first=a['download']['file'],prior=previous['file'],restoredBody=rest['main'],conflictingWriterPreserved=True,noClobber=True,confirmedReloads=1))

lease=load('player.lease.json'); rows=[json.loads(line)for line in read('player.jsonl').splitlines()]
assert lease['identity']==digest('overlay.json') and lease['driver']==digest('player.mjs')
assert lease['exclusive']and lease['started']and lease['attempts']==1
assert not lease['exit']and 0<lease['elapsedS']<=950
events=lambda tag:[r for r in rows if r['tag']==tag]
single=lambda tag:one(rows,tag=tag)
assert not events('hold') and not events('unexpected')
assert all(x['ms']<=y['ms']for x,y in zip(rows,rows[1:]))
begin=single('launch');opened=single('opened');end=single('closed')
assert begin['launcher']==p['added']['desktop.mjs']and begin['web']==b['manifest']and begin['driver']==lease['driver']and begin['binary']==i['binary']
assert opened['fresh']and not opened['errors'] and opened['count']>=89
assert not end['errors']and end['closed']and end['disconnected']and end['files']>=89
assert single('passed')['ms']<=end['ms']<=single('on-disk')['ms']
assert single('on-disk')['source']and single('on-disk')['previous']
docs=events('document')
assert [r['panel']for r in docs]==[1,2] and all(r['size']==[800,400]and 'SwiftShader'in r['renderer']and r['loaded']=='./'+b['index']and r['touch']for r in docs)
assert single('navigation')['valid'] and single('navigation')['nav']==1
assert len(events('download'))==2 and all(r['valid']for r in events('download')+events('ticket'))
assert [r['kind']for r in events('ticket')]==['save','receipt','previous','receipt']
assert [r['label']for r in events('choose')]==['invalid','valid-after-error','valid-after-cancel']
ui=events('ui')
def match(key,kind='click',trusted=True):return[r for r in ui if r['key']==key and r['kind']==kind and r['trusted']==trusted]
assert all(q['trusted']or(q['kind']=='click'and q['key']=='saveFile')for q in ui)
assert len(match('saveFile','change'))==len(match('saveFile','click',False))==3
assert len(match('shake','change'))==1
expected=['settings','SUMMARY','exportSave','shake','importSave','importSave','cancel','importSave','confirm','settings','SUMMARY','exportPrevious']
for kind in ('pointerdown','pointerup','click'):
 assert [e['key']for e in ui if e['trusted'] and e['kind']==kind and e.get('type')=='touch']==expected
assert all(e['enabled']for e in events('tap')) and len(events('tap'))==len(expected)
states=events('state')
assert [e['label']for e in states]==['natural','saved','toggled','invalid','valid-after-error','cancelled','valid-after-cancel','restored']
natural,saved,switch,invalid,first,cancel,last,restored=states
assert all(e['ground']and e['cap']and e['phase']=='walk'and all(e['guards'])and e['solver']==[e['n'],e['n'],0]for e in states)
assert all(e['quality']==2 and not e['adaptive'] and not e['stars'] and e['position']=='风语草原'for e in states)
assert all(not e['selected']and e['enabled']for e in states)
assert all(not e['backup'] and e['main']==saved['main']and e['mirror']==saved['mirror']for e in states[1:-1])
assert not natural['modal']and not restored['modal'] and all(q['modal']for q in states[1:-1])
assert invalid['status']=='操作未完成 · Error: 存档校验失败'and not invalid['shown']and not invalid['preview']
assert cancel['status']=='未变更'and not cancel['shown']and not cancel['preview']
assert all(e['shown']and not e['status'] and e['preview']==wanted.replace('1 枚星光','0 枚星光')and e['confirm']=='恢复并重启' for e in (first,last))
assert not restored['shown'] and not restored['preview'] and '失败'not in restored['status']
f=single('export');bk=single('backup')
assert f['body']==saved['main']and all(r['file']==f['file']for r in events('choose')[1:])
assert f['stars']==bk['stars']==0 and f['unlocked']==bk['unlocked']==1
assert f['file']!=bk['file'] and bk['body']==restored['backup']
# The flattened event records the saved flag. The driver's UI assertions compare the separate checkbox state.
assert f['shake']==saved['shake']==restored['shake']and bk['shake']==restored['oldShake']!=restored['shake']
assert restored['mirror']==saved['mirror']
confirmed=match('confirm')[0]['ms']
assert single('guards-passed')['ms']<=confirmed<=single('navigation')['ms']
writes=events('write')
assert not any(r['role']not in ('main','backup','mirror')for r in writes)
assert not [x for x in writes if saved['ms']<x['ms']<confirmed]
order=[x for x in writes if x['ms']>=confirmed]
assert [x['role']for x in order[:3]]==['main','backup','main']
assert order[0]['before']==f['body']and order[1]['before']is None
assert order[0]['after']==order[1]['after']==order[2]['before']==bk['body']
assert order[2]['after']==f['body']
assert not any(r['role']=='backup'for r in order[3:])
distance=math.dist(saved['p'],restored['p'])
assert distance<.25 and abs(distance-single('restored')['displacement'])<1.e-8
out['production']=dict(engine=opened['version'],loadedFiles=end['files'],starts=1,reloads=1,coldReopen='NOT RUN',trustedTouches=sum(e['trusted']and e.get('type')=='touch'for e in ui),
 taps=len(expected),fileChanges=len(match('saveFile','change')),arrival=natural['position'],beforeConfirmSame=True,
 states=[dict(label=s['label'],step=s['n'],ms=s['ms'],status=s['status'])for s in states],exported=f['file'],backup=bk['file'],
 persistedShakeAtExport=f['shake'],backupShake=bk['shake'],restoredShake=restored['shake'],drift=distance,
 transaction=[x['role'] for x in order],validAfterCancel=True,retainedBothFilesAfterClose=True,elapsed=lease['elapsedS'])

d=load('release.json');check=load('independent.json')
assert check['independentFile']and check['bothLaunchers']and check['rebuiltFromFourAdditions']
assert check['sha256']==d['sha256']and check['bytes']==d['bytes']
assert check['cleanRollbackStockFiles']==120 and check['assets']==70 and check['checked']==101 and check['exactWeb']==b['manifest']
assert set(d['entries'])=={'Add/'+k for k in p['added']}|{'START.zh-CN.txt','SHA256SUMS'}
for k,h in p['added'].items():assert d['entries']['Add/'+k]==h
assert d['entries']['START.zh-CN.txt']==sha(('\ufeff'+read('START.zh-CN.txt').decode().replace('\n','\r\n')).encode())
assert sha(''.join(v+'  '+k+'\n'for k,v in sorted(d['entries'].items())if k!='SHA256SUMS').encode())==d['manifest']==d['entries']['SHA256SUMS']
if len(sys.argv)==2:
 f=Path(sys.argv[1])
 assert f.stat().st_size==d['bytes']and sha(f.read_bytes())==d['sha256']
 with zipfile.ZipFile(f)as z:
  prefix=Path(d['name']).stem+'/'
  assert not z.testzip() and len(z.namelist())==len(d['entries'])
  assert set(z.namelist())=={prefix+k for k in d['entries']}
  assert all(sha(z.read(prefix+k))==v for k,v in d['entries'].items())
else:assert len(sys.argv)==1
out['delta']=dict(bytes=d['bytes'],sha256=d['sha256'],readback=check['independentFile'],rolledBack=check['cleanRollbackStockFiles'])
print(json.dumps(out,ensure_ascii=False,indent=1))
