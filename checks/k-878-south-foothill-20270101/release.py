"""Offline 878 release checks. All inputs are allowlisted. No profile, private signing material or installed game required."""
from packlib import *
import sys,platform,subprocess,zlib,shutil
assert __debug__
PLAYER='WindStars-South-Foothill-20270101'
EXTRA='WindStars-South-Foothill-Offline-Delta-20270101'
SELF='R8-63-127K-South-Foothill-20270101'
OLD_PLAYER='WindStars-South-Coach-20270101'
OLD_EXTRA='WindStars-South-Coach-Offline-Delta-20270101'
OLD_PROFILE='R8-63-127K-South-Coach-20270101'
A='94a55e144e25a955e7b8ee03349955dfe90514923c164a205b6e9fb9b6b83735'
W='aa1a9a9b84ff0e7544be667bb69db53a90ce922565bc8abbad2a937077ad07da'
B='60324d9f6141d3f3eec49150504e12092735899e57c7536342d22e2b51e68041'
Z='4599d12e3a3eeb3afeca38e49fab5e29e6da3d33bab5d6d58dc8f2110919608f'
OLD='ee78b3236a074a2a1677effbb17066a95c6e985b49fa857e8b626cf0d6869792'
JOURNAL='4c8eb276bed8660b116de1f675469bd8fa8964d5724cceed7f7027f6d4046435'
SOUTH='e02d2a99d85ec4f950f15b4930f59df95a05583c97ca0381148dc70a08fe869f'
PACK='8a52c287900a5d461c8f27f6e1d3b1f155601428133bf6d2b825ab502b86a6fa'
BUILDER='5b737c392fe07cfaeef4db8cc7bd5f8d2174074ecbde0267eaa7ed2543663643'
PATCH='10116cb538a20012d0530961a5e332644dcd4c45935ffbf154fcfc4d19636f40'
P0='9aa9443a77edbf689769270298809f838a874006'
REVIEW='3a9362deeba312c25507de96afe3c4da96728571'
FILES='4c3756b622a2c3a715d0c28ed6535523bceaf1dd36445d44b5f61fcf39e28112'
MANIFEST='48b0f24e6df05852a5774fbf7ca096a594274a308a93a502f3c6183642e3544a'
CHECKED={'source.json':'7343fcad6bab1d1ec5d9d39e9392418b0370f793139eee2c01fb4979bc2d8434',
 'build.json':'ba76adfbfa6d4add171fc134662658307becb5b82a90959c4211510af890da68',
 'launcher.json':'7aa10b78bbe86cea7dabcc2d00a33fa4f73f7304f9cb89deca65d4ee5e9abe82','files.json':FILES}
PARTS=set(CHECKED)|{'packlib.py','release.py','build.py','restore.py','dock.patch','manifest.json','START.zh-CN.txt','DEVELOPER.zh-CN.txt','PLAYER-SHA256SUMS','player.json','inputs.json','SHA256SUMS'}
def versions():
 return dict(node=subprocess.check_output(['node','-v'],text=True).strip(),python=sys.version.split()[0],
  git=subprocess.check_output(['git','--version'],text=True).strip(),zlib=zlib.ZLIB_RUNTIME_VERSION)
def checkbase(terrain,journal,south):
 for p,size,key in [(terrain,88385107,TERRAIN_SHA),(journal,60537,JOURNAL),(south,44855,SOUTH)]:
  assert p.is_file()and not p.is_symlink()and p.stat().st_size==size and p.resolve()==p and h(p)==key
 def prior(p,name,count):
  with zipfile.ZipFile(p)as z:
   assert len(z.infolist())==count and z.testzip()is None
   files={v[len(name)+1:]:z.read(v)for v in z.namelist()if v.startswith(name+'/')}
   assert len(files)==count
   verified(files)
   return files
 prev=prior(south,OLD_EXTRA,16)
 assert sha(prev['restore.py'])=='474dfcd1a037fdd29df7afd7aef9233f692fa9a0c8b512d5f180769586586127'
 assert sha(prev['files.json'])=='d1558e38fa5d4cbf63fdfea21e92c8d1743d63ab68d027fa731b62d2a2afa458'
 assert sha(prev['packlib.py'])==PACK
 f=json.loads(prev['files.json']);s=json.loads(prev['inputs.json'])
 assert s['source']==A and s['web']==W and s['originalDelta']==JOURNAL and s['terrain']==TERRAIN_SHA
 assert json.loads(prev['player.json'])['sha256']==OLD
 j=json.loads(prior(journal,DELTA,19)['inputs.json'])
 assert j['source']==SOURCE and j['web']==WEB and j['terrainSHA']==TERRAIN_SHA and len(j['art'])==70
 return dict(files=f,art=j['art'],oldManifest=sha(prev['PLAYER-SHA256SUMS']),stack=s['diff']['reverse'],kit=s['toolsLock'],builder=s['toolsBuild'])
def tree(src):
 entries={k.relative_to(src).as_posix():k for k in src.rglob('*') if k.is_file()and k.relative_to(src).parts[0]!='node_modules'}
 ledger={};g=hashlib.sha256()
 for name,p in sorted(entries.items()):
  assert not p.is_symlink()and p.resolve().is_relative_to(src)
  raw=p.read_bytes()
  ledger[name]=sha(raw)
  g.update(name.encode()+b'\0'+raw+b'\0')
 return g.hexdigest(),ledger
def source(pre,post):
 for k,v in CHECKED.items():assert h(post/k)==v,k
 a,x=tree(pre/'source/coach');b,y=tree(post/'source/coach')
 assert a==A and b==B and len(x)==877 and len(y)==878 and not x.keys()-y.keys()
 details=load(post/'source.json');build=load(post/'build.json');run=load(post/'launcher.json')
 changed={k:[x.get(k),v]for k,v in y.items()if x.get(k)!=v}
 assert details['changed']==changed and len(changed)==9 and details['patch']==PATCH
 assert details['flags']==h(pre/'source/flags.json')==h(post/'source/flags.json')
 assert details['source']==B and details['oldSource']==details['reverted']==A and details['duplicateRefused']
 assert details['pins']==105 and details['dependencies']==3234 and details['lock']==x['package-lock.json']==y['package-lock.json']
 names=['src/preview/m04-tour/guide.ts','src/preview/m04-tour/notes.ts','src/land.ts','src/map.ts','src/perf-travel.ts','src/style.css','src/core/manage.ts','src/core/library.ts','src/core/files.ts','src/core/save.ts','src/character.ts','src/main.ts','src/cartography/m02-coach-service.local.ts','src/cartography/m02-unified-yard.local.ts','src/cartography/m02-cabin-camera.local.ts','src/cartography/m02-transfer-native-fixture.ts']
 assert all(x[k]==y[k]for k in names)
 assert y[names[0]]==details['guide']
 assert run['source']==build['source']==B and run['web']==build['manifest']==Z and run['profile']==SELF and not run['memoryOverlay']
 assert build['storage']==30 and build['rejected']==6 and build['chunks']==build['reachable']==29 and not build['flagsAdded']
 assert build['effective']==57 and build['typecheck'] and build['identicalAssets']==70
 assert h(post/'production/manifest.json')==MANIFEST and build['observer']==h(post/'production/observed.json')
 return {k:y[k]for k in names}
def runtime(folder,expected,prior,allow_docs=False):
 files=directory(folder)
 if allow_docs:
  verified(files)
  files.pop('SHA256SUMS');body=files.pop('README.zh-CN.txt').decode('utf-8-sig')
  assert body.count(Z)==1 and body.count(SELF)==1
 assert len(files)==121 and sum(map(len,files.values()))==36173217 and hashes(files)==expected
 web={k[4:]:v for k,v in files.items()if k.startswith('web/')}
 assert len(web)==101 and sum(map(len,web.values()))==28334353
 manifest=[dict(name=k,bytes=len(b),sha256=sha(b))for k,b in sorted(web.items())]
 assert sha(json.dumps(manifest,ensure_ascii=False,separators=(',',':')).encode())==Z
 assert len(prior['art'])==70 and all(sha(web[k])==v for k,v in prior['art'].items())
 rt=[k for k in files if k.startswith('runtime/')]
 assert len(rt)==17 and W.encode()not in files['play.mjs'] and OLD_PROFILE.encode()not in files['play.mjs']
 assert files['Play-High.cmd'].count(b'node play.mjs --high')==1
 assert Z.encode()in files['play.mjs']and SELF.encode()in files['play.mjs']
 for k in ('desktop-save.mjs','Play-High.cmd','web/assets/index-DEWQLl1Z.css',*rt):
  assert sha(files[k])==prior['files'][k],k
 assert sum(prior['files'].get('web/'+k)==sha(v)for k,v in web.items())==85
 assert sum(prior['files'].get(k)==sha(v)for k,v in files.items())==104
 assert subprocess.check_output(['node','play.mjs','--verify'],cwd=folder,text=True).strip()=='OK 101 '+Z
 return files,manifest
def payload(before,after,prior):
 preserve=source(before,after)
 expected=load(after/'files.json')
 files,manifest=runtime(after/PLAYER,expected,prior)
 assert load(after/'production/manifest.json')==manifest
 return dict(p0=P0,release=REVIEW,terrain=TERRAIN_SHA,journal=JOURNAL,south=SOUTH,priorPlayer=OLD,source=B,web=Z,
   old=A,oldWeb=W,profile=SELF,files=FILES,manifest=MANIFEST,sourceFiles=878,locked=105,dependencies=3234,productionFlags=57,
   patch=PATCH,builder=BUILDER,toolsLock=prior['kit'],tool=prior['builder'],defaultOn=True,
   reverseStack=[B,*prior['stack']],retained=preserve,webFiles=len(manifest),runtime=17,art=70,launch=len(files),
   launchBytes=sum(map(len,files.values())),webBytes=sum(f['bytes']for f in manifest))
