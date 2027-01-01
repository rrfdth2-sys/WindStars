"""Fixed 877 -> optional walk. This module and packlib.py contain no player data."""
from packlib import *
import sys,subprocess,platform,zlib
if not __debug__:raise SystemExit('run with assertions')
PLAYER='WindStars-South-Coach-20270101'
EXTRA='WindStars-South-Coach-Offline-Delta-20270101'
NEW='94a55e144e25a955e7b8ee03349955dfe90514923c164a205b6e9fb9b6b83735'
TARGET='aa1a9a9b84ff0e7544be667bb69db53a90ce922565bc8abbad2a937077ad07da'
SELF='R8-63-127K-South-Coach-20270101'
PARENT='c9bec1e06a27e25652bd12e63a4d8acb07088e96'
WALK='591ba76db4473bd311d04ecf605587337d1348371cbd78827d10c694bcd5fe78'
BUILDER='b01091d60c69c8d2f2d9e1d6c0001837ce86353baff1b1c610c319403823799e'
NEW_FILES='d1558e38fa5d4cbf63fdfea21e92c8d1743d63ab68d027fa731b62d2a2afa458'
NEW_MANIFEST='a3845ee62cf6b46f1f25a69ece26c7f1760fa1b5ba913791b24cfd6f2ba373e2'
OLD_DELTA='4c8eb276bed8660b116de1f675469bd8fa8964d5724cceed7f7027f6d4046435'
PREVIEW='2eb6289d00bb1febc16d104f11694591131e7daf482e3593213ccee9bff23c28'
PACK='8a52c287900a5d461c8f27f6e1d3b1f155601428133bf6d2b825ab502b86a6fa'
GUIDE='src/preview/m04-tour/guide.ts'
SCRIPT='tools/m04-69.mjs'
PINNED=['source.json','build.json','launcher.json','files.json']
EXT_FILES=['packlib.py','release.py','restore.py','build.py','walk.patch','START.zh-CN.txt',
 'DEVELOPER.zh-CN.txt','PLAYER-SHA256SUMS','player.json','inputs.json','manifest.json','SHA256SUMS',*PINNED]
def versions():
 return dict(node=subprocess.check_output(['node','-v'],text=True).strip(),python=sys.version.split()[0],
  git=subprocess.check_output(['git','--version'],text=True).strip(),zlib=zlib.ZLIB_RUNTIME_VERSION)
def inputs(terrain,old):
 assert terrain.is_file()and not terrain.is_symlink()and terrain.stat().st_size==88385107 and h(terrain)==TERRAIN_SHA
 assert old.is_file()and not old.is_symlink()and old.stat().st_size==60537 and h(old)==OLD_DELTA
 with zipfile.ZipFile(old)as z:
  assert len(z.infolist())==19 and z.testzip()is None
  prior={k: z.read(DELTA+'/'+k)for k in ['files.json','source.json','inputs.json','player.json','rebuild.py','packlib.py','launcher.json','build.json','manifest.json','wiring.json']}
 assert sha(prior['packlib.py'])==PACK
 assert sha(prior['rebuild.py'])=='5076f4511ea4b628f451c620bee2a55d000705eb7a7199a4faeba7c309745213'
 assert sha(prior['files.json'])==INDEX
 p={k.split('.')[0]:json.loads(v)for k,v in prior.items()if k.endswith('.json')}
 assert p['player']['sha256']==PREVIEW and p['inputs']['terrainSHA']==TERRAIN_SHA
 assert p['source']['source']==SOURCE and p['build']['manifest']==WEB and p['launcher']['profile']==PROFILE
 assert p['source']['journalRuntimeCrossChecked'] and p['source']['duplicateRefused']and len(p['source']['reverseStack'])==3
 assert len(p['inputs']['art'])==70 and p['inputs']['dependencyCount']==3234
 return p
def tree(src):
 files={f.relative_to(src).as_posix():f for f in src.rglob('*')if f.is_file()and f.relative_to(src).parts[0]!='node_modules'}
 assert len(files)==877
 digest=hashlib.sha256();ledger={}
 for k,f in sorted(files.items()):
  assert not f.is_symlink()and f.resolve().is_relative_to(src)
  b=f.read_bytes();ledger[k]=sha(b)
  digest.update(k.encode()+b'\0'+b+b'\0')
 return digest.hexdigest(),ledger
def check_source(before,after,prior):
 a,left=tree(before/'source/coach');b,right=tree(after/'source/coach')
 assert a==SOURCE and b==NEW and left.keys()==right.keys()
 diff={k:dict(old=v,new=right[k]) for k,v in left.items() if v!=right[k]}
 receipt=load(after/'source.json')
 assert list(diff)==[GUIDE,SCRIPT]and diff==receipt['changed']and receipt['patch']==WALK
 assert receipt['oldSource']==receipt['reverted']==a and receipt['source']==b and receipt['duplicateRefused']
 assert receipt['sourceFiles']==877 and receipt['otherIdentical']==875 and receipt['pins']==103
 assert prior['source']==load(before/'source.json')
 protected=dict(prior['source']['retained'])
 for k,v in prior['source']['changed'].items():
  if k!=SCRIPT:protected[k]=v['new']
 assert len(protected)==22
 assert all(left[k]==right[k]==v for k,v in protected.items())
 assert all(k in protected for k in ['src/land.ts','src/core/manage.ts','src/physics.ts','src/style.css','src/core/save.ts',
  'src/character.ts','src/map.ts','src/cartography/m02-transfer-native-fixture.ts','src/preview/m04-tour/notes.ts'])
 for k in ['src/cartography/m02-coach-service.local.ts','src/cartography/m02-unified-yard.local.ts','src/cartography/atlas-host.ts','src/perf-travel.ts']:
  assert left[k]==right[k]
 assert receipt['flags']==h(after/'source/flags.json')==h(before/'source/flags.json')==prior['inputs']['flags']
 assert right['package-lock.json']==prior['inputs']['packageLock']==receipt['lock'] and receipt['dependencies']==3234
 return dict(only=list(diff),sourceItems=877,unchanged=875,originalVerified=len(protected),retained=protected,
             reverse=[NEW,*prior['source']['reverseStack']],flags=receipt['flags'],packageLock=receipt['lock'],
             dependencies=receipt['dependencies'],pins=103,rejectDuplicate=True)
def runtime(folder,expected,prior,extras=False):
 files=directory(folder)
 if extras:
  verified(files)
  files.pop('SHA256SUMS')
  assert files.pop('README.zh-CN.txt').decode('utf-8-sig').count(TARGET)==1
 assert len(files)==121 and hashes(files)==expected
 web={k[4:]:v for k,v in files.items()if k.startswith('web/')}
 assert len(web)==101 and sum(map(len,web.values()))==28330647 and sum(map(len,files.values()))==36169508
 manifest=[dict(name=k,bytes=len(b),sha256=sha(b))for k,b in sorted(web.items())]
 assert sha(json.dumps(manifest,ensure_ascii=False,separators=(',',':')).encode())==TARGET
 assert all(sha(web[k])==v for k,v in prior['inputs']['art'].items())
 libs=[k for k in files if k.startswith('runtime/')]
 assert len(libs)==17
 for k in ['Play-High.cmd','desktop-save.mjs','web/'+prior['build']['css'],*libs]:
  assert prior['files'][k]==sha(files[k])
 assert files['Play-High.cmd'].count(b'node play.mjs --high')==1
 assert SELF.encode() in files['play.mjs'] and PROFILE.encode() not in files['play.mjs']
 assert TARGET.encode() in files['play.mjs'] and WEB.encode() not in files['play.mjs']
 assert sum(prior['files'].get(k)==v for k,v in expected.items())==97
 assert subprocess.check_output(['node','play.mjs','--verify'],cwd=folder,text=True).strip()=='OK 101 '+TARGET
 return files,manifest
def inspect_build(after,prior):
 n=load(after/'build.json');l=load(after/'launcher.json')
 assert h(after/'files.json')==NEW_FILES and h(after/'production/manifest.json')==NEW_MANIFEST
 assert n['manifest']==l['web']==TARGET and n['source']==l['source']==NEW
 assert n['typecheck'] and n['chunks']==n['reachable']==29 and n['flagsAdded']==[]
 assert n['effective']==57 and n['storage']==30 and n['rejected']==6 and n['identicalAssets']==70
 assert n['observer']==h(after/'production/observed.json')and n['cssSHA']==prior['build']['cssSHA']
 assert l['profile']==SELF and not l['memoryOverlay'] and l['port']==prior['launcher']['port']
 assert l['cmd']==prior['launcher']['cmd'] and l['runtime']==17 and l['directFiles']==121
 return {k:h(after/k)for k in [*PINNED,'production/manifest.json','production/observed.json']}
