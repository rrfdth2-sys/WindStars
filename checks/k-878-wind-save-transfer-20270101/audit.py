"""Recheck sealed, de-identified event streams. Success of export never upgrades later stages."""
import json,lzma,hashlib,math
from pathlib import Path
if not __debug__:raise SystemExit('checks required')
base=Path(__file__).resolve().parent
sha=lambda b:hashlib.sha256(b).hexdigest()
digest=lambda n:sha((base/n).read_bytes())
read=lambda n:json.loads((base/n).read_bytes())
l=read('lease.json');s=read('sealed.json');p=read('identity.json')
assert l['exclusive']and l['entered']and l['attempts']==1
assert l['driver']==digest('transfer.mjs')and l['identity']==digest('identity.json')
assert l['source']==p['oldWeb'] and l['target']==p['newWeb'] and p['oldProfile']!=p['newProfile']
assert l['sourceLogPrefix']and l['sessions'][0]['exit']==0 and l['sessions'][0]['unlocked']
proof=read('exported.json')
assert proof['matchesOldJournal'] and proof['originalPrefix']==p['oldDisk'] and proof['oldLogSHA']==l['oldAfterExport'] and proof['exportSHA']==l['exportSHA']
assert p['stars']==['windstars.base.star.030'] and p['visits']==['windstars.base.trail.wind']
def stream(k):
 f=k+'.jsonl.xz';b=lzma.decompress((base/f).read_bytes())
 r=[json.loads(row)for row in b.splitlines()]
 assert s['streams'][k]==dict(bytes=len(b),sha=sha(b),xz=digest(f),records=len(r))
 return r
def allof(e,k):return [t for t in e if t['event']==k]
def one(e,k):
 t,=allof(e,k);return t
def book(e,n):
 b,=[t for t in allof(e,'books')if t['name']==n];return b
def checks(e,old):
 start=one(e,'opening');rec=one(e,'opened')
 assert start['expected']==p['oldWeb'if old else 'newWeb'] and start['boot']==p['oldLauncher'if old else'newLauncher']and start['high']
 assert rec['fresh']==(not old)and rec['offline']
 for i in allof(e,'ready'):
  assert i['gl']and i['ready']=='1'and i['size']==[800,400]and i['visible']=='visible'and i['touch']>0
 for f in allof(e,'frame'):
  assert f['high'] and f['clips']==28 and f['bones']==65 and f['buffers']==[True,True]
 f=allof(e,'settled')[0];assert f['hp']==100 and f['ground'] and f['cap'] and f['phase']=='walk' and f['anim']=='idle'and f['count']==str(int(old))
 keys=allof(e,'input')
 direct=[q for q in keys if q['key']!='saveFile']
 assert [q['type']for q in direct]==['pointerdown','pointerup','click']*3
 assert all(q['trusted'] and q['hit'] and q['device']=='touch' for q in direct)
 assert [q['key']for q in direct if q['type']=='click']==['settings','SUMMARY','exportSave'if old else'importSave']
 hidden=[q for q in keys if q['key']=='saveFile']
 if old:assert not hidden
 else:
  # Original manage.ts calls saves.click() within the trusted import button.
  # Keep its separate synthetic click visible and never count it as a user's button press.
  assert [(t['type'],t['trusted'])for t in hidden]==[('click',False),('change',True)]
 return dict(strictAllEventsTrusted=all(t['trusted']for t in keys),directEvents=len(direct),hiddenFileEvents=hidden,stage=start['stage'],fresh=rec['fresh'],version=rec['version'],openedMs=rec['ms'],readyCount=len(allof(e,'ready')),sampleCount=len(allof(e,'frame')),initialPosition=f['p'],initialCount=f['count'],
  inputs=[k['key']for k in direct if k['type']=='click'],events=len(keys),writes=[r['role']for r in allof(e,'write')],failures=allof(e,'failure'),close=allof(e,'closed'))
ex=stream('export');im=stream('import')
old=checks(ex,True);new=checks(im,False)
assert old['inputs']==['settings','SUMMARY','exportSave'] and old['events']==9
assert all(r['trusted']and r['hit']and r['device']=='touch'for r in allof(ex,'input'))
assert [r['type']for r in allof(ex,'input')]==['pointerdown','pointerup','click']*3
assert not old['failures']and one(ex,'closed')['disconnected'] and one(ex,'closed')['closed']
assert one(ex,'complete')['errors']==0 and one(ex,'complete')['downloads']==1
f=one(ex,'export-file');m=f['main']
assert p['sourceXZ']==m['xz']==old['initialPosition'][::2]
assert m['layer']=='L+1'and f['sha']==l['exportSHA']
assert m['stable']==p['stable'] and m['rewards']==p['rewards'] and m['visits']==p['visits'] and m['stars']==p['stars']and m['unlocked']==p['unlocked']
assert m['items']==m['quests']==0 and m['quality']==2 and not m['adaptive']
assert m['sha']==proof['v2SHA'] and m['bytes']==proof['v2Bytes'] and f['bytes']==proof['bytes']
assert m==book(ex,'source-exported')['main'] and m['schema']==2
assert all(b['mirror']['sha']==p['sourceMirror'] and b['backup']==b['pre2']==None for b in allof(ex,'books'))
assert [r['code']for r in allof(ex,'ticket')]==['ticket','written']
assert all(r['nameSHA']==f['nameSHA']and r['status']==204 and r['method']=='GET'and r['noBody']for r in allof(ex,'ticket'))
assert one(ex,'download')['local']and one(ex,'download')['nameSHA']==f['nameSHA']and '已保存' in one(ex,'export-status')['status']
if 'exported' in s:
 assert s['exported']==dict(sha=f['sha'],nameSHA=f['nameSHA'],mainSHA=m['sha'],bytes=f['bytes'])
 assert s['sender']['previousHash']==p['oldDisk'] and not s['sender']['backup'] and not s['sender']['mirror']
 assert s['sender']['mirrorLast']['sha']==p['sourceMirror'] and s['sender']['mainLast']['starCount']==s['sender']['mainLast']['visitCount']==1
blank=book(im,'opened')
assert not blank['backup'] and blank['main']['stars']==blank['main']['visits']==[]
previews=allof(im,'preview')
assert len(previews)==1
if previews:
 assert one(im,'preview')['text']=='导入存档 · 1 个观景点 / 1 枚星光。当前进度将先备份。' and not one(im,'preview')['writes']
 assert all(book(im,'new-menu')[k]==book(im,'preview')[k]==blank[k]for k in ('main','backup','mirror','pre2'))
 assert any(a['type']=='change'and a['key']=='saveFile'and a['trusted']and a['bytes']==f['bytes']for a in allof(im,'input'))
assert l['exit']==124 and l['sessions'][1]['limit']==365 and l['sessions'][1]['unlocked']
assert one(im,'closed')['closed'] and one(im,'closed')['disconnected'] and one(im,'closed')['errors']==0
assert not allof(im,'navigation') and not allof(im,'confirmed') and not allof(im,'write')
assert s['sender']['mainLast']['sha']==m['sha'] and s['sender']['sha']==l['oldAfterExport']
assert s['receiver']['mainLast']['sha']==blank['main']['sha']
assert s['receiver']['mirrorLast']['sha']==blank['mirror']['sha']
assert not s['receiver']['backup']and not s['receiver']['pre2']
assert len(s['receiver']['main'])==len(s['receiver']['mirror'])==1
assert m['fields'].keys()==book(ex,'opened')['main']['fields'].keys()
changed=[k for k,v in m['fields'].items() if book(ex,'opened')['main']['fields'][k]!=v]
assert changed==['clock']
out=dict(status='HOLD',realMenuPreview=True,verifiedNoWriteBeforeConfirmation=True,confirmedRestore='NOT RUN',coldResume='NOT RUN',walk='NOT RUN',changedSinceOldOpen=changed,oldWeb=p['oldWeb'],source=p['newSource'],web=p['newWeb'],archive=p['zip'],verifiedExport=True,exportBytes=f['bytes'],exportSHA=f['sha'],sourceMainSHA=m['sha'],sourceMainBytes=m['bytes'],mirrorSHA=p['sourceMirror'],visit=m['visits'],stars=m['stars'],unlocked=m['unlocked'],sourceHourBefore=p['hour'],exportHour=m['hour'],hoursDelta=m['hour']-p['hour'],sourceXZ=m['xz'],fromPreviousXZ=math.dist(m['xz'],p['sourceXZ']),sessions=[old,new],sourceWriteRoles=old['writes'],preview=previews,confirmed=allof(im,'confirmed'),lastObservedEvent=im[-1]['event'],newMainPre=blank['main']['sha'],newLastStep=allof(im,'frame')[-1]['n'],receiverExit=l['sessions'][-1]['exit'],receiverUnlocked=l['sessions'][-1]['unlocked'],hardwareFPS='NOT RUN',android='NOT RUN')
print(json.dumps(out,indent=1,ensure_ascii=False))
