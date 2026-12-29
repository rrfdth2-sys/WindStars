"""Offline assertion-only review. No browser, profile, package, or save needed."""
from pathlib import Path
import json,hashlib
if not __debug__:raise RuntimeError('assertions required')
p=Path(__file__).resolve().parent
h=lambda n:hashlib.sha256((p/n).read_bytes()).hexdigest()
read=lambda n:json.loads((p/n).read_bytes())
b,u,z=map(read,['build-export.json','unit.json','boundaries.json'])
assert b['beforeSource']=='701134f53f37cf41fa780dfdae29f68c993b82c45a9e05a4eceec47e783717ae'
assert b['beforeWeb']=='c1c06468ed700c272cf44f0e40394842025030c29c1a4ad5dbe8eb8e4fd59e06'
assert b['beforeLauncher']=='647b797d0bbc33dfe15cd4480c93fc97de7715c207150233fbe2c34b4179c749'
assert b['buildBase']=='63de75b59f15aaf1cebbc80daa60313360e010ab'
assert b['launcher']==u['launcher']=='8b334bd5a09ab33da5433b54ad540efe3b42529d5e2839b908e721efe93015cb'
assert b['manifest']=='5d1e3b814d05ebee782bb6971aaa27b447230bf8f9f05d1ddfe09a4361f44581'
assert b['sourceDelta']==['src/core/files.ts','src/core/manage.ts'] and b['flagsAdded']==[]
assert [b[k]for k in ['sourceFiles','effective','pins','storage','rejected','entries','identicalAssets','sameWeb']]==[857,57,83,30,6,101,70,86]
assert b['typecheck'] and b['duplicateRejected'] and b['reversible'] and b['oldLauncherUntouched'] and b['alternateProfile']
assert b['replay']==h('build_export.py') and b['patches']=={k:h(k)for k in ['desktop-launch.patch','desktop-save.patch']}
assert b['unchanged']['src/core/save.ts']==z['saveSource']=='f4d499313a275ac851865afacda5a8de9ecf3c6b2a7dbd5d23c464c7a227d371'
assert b['unchanged']['src/game.ts']==z['originalGame'] and b['crestChanges']=='neither'
assert b['android']==b['windows']==z['nativeRuntime']=='NOT RUN'
assert z['crestDryRuns']==2 and len(set(z['conflictingGamePins']))==2 and not z['crestApplied'] and not z['crestStackAllowed']
assert not z['nativePortInjected'] and not u['nativeBridgeInjected'] and u['profiles']==0
assert u['script']==h('menu_unit.mjs') and len(set(u['cases']))==len(u['cases'])==31
assert u['primarySha']!=u['previousSha'] and u['backupShaUnchanged'] and u['oldKeys']==6
assert all(any(k in a for a in u['cases'])for k in ['no active user input','wrong target','foreign-blob','collision','oversize','checksum','file-system error','ordinary Web','no success message'])
print('verified isolated build, 31 Node fixture checks, frozen SaveBook and both crest exclusions')
if not (p/'web.json').exists():
 print('browser NOT RUN');raise SystemExit
w=read('web.json')
assert w['attempts']==1
if w['result']=='NOT RUN':
 assert w['reason']=='exclusive browser slot busy' and w['browserStarted']==False
 assert w['exitCode']==73 and w['nonBlocking'] and not w['profileCreated'] and not w['downloadsFolderCreated']
 print('browser NOT RUN: busy, no wait or retry');raise SystemExit
assert w['script']==h('web_menu.mjs') and w['launcher']==b['launcher'] and w['manifest']==b['manifest']
assert not w['bridgeInjected'] and w['entry']=='https://appassets.androidplatform.net/index.html'
if w['result']=='HOLD':
 print('browser HOLD',w['step'],len(w['downloads']),'downloads');raise SystemExit
assert w['result']=='PASS' and w['nav']==[True,True] and w['closed'] and w['fresh']
assert w['diskCount']==3 and w['settledOnDisk']==[True]*3 and not w['errors'] and not w['crashes']
assert w['checks']['manifest']==101 and w['checks']['pages']==1 and not w['checks']['errors']
assert len(w['ready'])==2 and all(e['quality']==2 and e['touch'][0] and e['touch'][1]>0 and not e['lost'] and not e['loading'] and e['view']==[740,360,1] for e in w['ready'])
assert len(w['boot'])==2 and w['boot'][0]['current']==w['boot'][0]['backup']==None
assert all(q['old']==[True]*6 for q in w['boot']+w['snapshots'])
assert w['imports']==1 and w['confirmOffered'] and len(w['messages'])==3
assert len(w['downloads'])==3 and all(r['origin'] and r['artifact']==r['file'] and r['originalDecoder'] and r['liveSlotMatches'] and r['schema']==2 and r['statusConfirmed'] and r['grant']=='ticket' and r['receipt']=='written' and 0<r['bytes']<=1048576 for r in w['downloads'])
a,bak,prev=w['downloads']
assert [a['prior'],bak['prior'],prev['prior']]==[False,False,True]
assert [a['doc'],bak['doc'],prev['doc']]==[1,1,2]
assert w['importedSha']==a['file']!=bak['file']==prev['file']
assert a['shake']!=bak['shake']==prev['shake'] and w['ready'][1]['shake']==a['shake']
assert w['boot'][1]['current']==a['payload'] and w['boot'][1]['backup']==bak['payload']==prev['payload']
assert all(s['backup']==bak['payload'] for s in w['snapshots'] if s['doc']==2)
expect=['ask-current','ticket','ask-current','ticket','ask-previous','ticket']
assert [q['kind'] for q in w['requests']]==expect and all(q['method']=='GET' for q in w['requests'])
assert [q['request'] for q in w['responses']]==expect and all(q['status']==204 for q in w['responses'])
assert [q['reply'] for q in w['responses']]==['ticket','written']*3
events=w['inputs']
assert all(q['trusted'] and q['device']=='touch' for q in events if q['type'].startswith('pointer'))
clicks=[q for q in events if q['type']=='click' and q['trusted']]
buttons=['exportSave','shake','importSave','confirm','exportPrevious']
assert [(q['doc'],q['id'])for q in clicks if q.get('id') in buttons]==[(1,'exportSave'),(1,'shake'),(1,'exportSave'),(1,'importSave'),(1,'confirm'),(2,'exportPrevious')]
assert all(q['active'] and q['device']=='touch' for q in clicks if q.get('id') in ('exportSave','exportPrevious'))
assert sum(q['type']=='change' and q.get('id')=='saveFile' for q in events)==1
print('browser verified first save, distinct second save, real file import and byte-exact backup after restart, three durable files')
