"""Build one self-contained player ZIP, plus a small offline extension for the existing terrain recovery ZIP."""
from packlib import *
import sys,subprocess,zlib
os.umask(0o077)
here=Path(__file__).resolve().parent
proof,original,merged,eco,baseline,prior,baseZip,dst=map(lambda s:Path(s).resolve(),sys.argv[1:])
assert not dst.exists()
assert baseZip.name==TERRAIN+'.zip'and baseZip.stat().st_size==88385107 and h(baseZip)==TERRAIN_SHA
assert h(proof/'SHA256SUMS')=='c37c3852f3c010f9aa71534d7d93388c0d214b37efe9de399b00e8d8221229d9'
assert h(proof/'build.py')=='af04872f332fae150b06baa89614915ef9066cc7e74592bd59a9435eb95a6949'
assert h(original/'build.py')=='328c5f70c1526fe3ee8b04fed9233283053ee7e3aa4f2a56a32ba55a6a1fb60c'
assert h(proof/'journal.patch')==h(original/'journal.patch')=='bb553a1b8b72df2b56738a35c25fa83c9e6315090a3a40aec79c0ebc87073184'
assert h(proof/'straight.patch')=='ebb935bf88055a1d6987224e0088406ccd77caf3351f5c064080ae16636ea552'
assert h(proof/'files.json')==INDEX
for name in ['files.json','source.json','build.json','launcher.json']:
 assert h(proof/name)==h(merged/name)
assert h(proof/'manifest.json')==h(merged/'production/manifest.json')
for name in ['source.json','build.json','launcher.json']:
 assert h(original/name)==h(eco/name)
assert h(eco/'files.json')=='93244ddd75c682e352fdb232f2855486c524f80025980c6449b5a53cf7ac1ef3'
src,build,launch,ledger=[load(proof/(n+'.json'))for n in ['source','build','launcher','files']]
assert src['source']==build['source']==launch['source']==SOURCE and launch['web']==build['manifest']==WEB
assert src['journalRuntimeCrossChecked']and src['duplicateRefused']and len(src['changed'])==9
assert build['flagsAdded']==[] and build['typecheck']and build['pins']==103 and build['identicalAssets']==70
assert launch['profile']==PROFILE and not launch['memoryOverlay']
app=merged/GAME
runtime=directory(app)
assert len(runtime)==121 and hashes(runtime)==ledger and sum(map(len,runtime.values()))==36168082
assert runtime['Play-High.cmd'].count(b'node play.mjs --high')==1 and PROFILE.encode()in runtime['play.mjs']
assert subprocess.check_output(['node','play.mjs','--verify'],cwd=app,text=True).strip()=='OK 101 '+WEB
web={k[4:]:v for k,v in runtime.items()if k.startswith('web/')}
assert len(web)==101 and sum(map(len,web.values()))==28329216
manifest=[dict(name=k,bytes=len(v),sha256=sha(v))for k,v in sorted(web.items())]
assert manifest==load(proof/'manifest.json')
assert sha(json.dumps(manifest,separators=(',',':'),ensure_ascii=False).encode())==WEB
priorZip=prior/'WindStars-DryBank-Complete-Terrain-20270101.zip'
assert h(priorZip)=='a0d0bba49fcb71071a00702ad0a1675597af08f988893f1b95389ea857be8b0c'
art=directory(baseline/'public')
assert len(art)==70 and all(web[k]==b for k,b in art.items())
with zipfile.ZipFile(priorZip)as z:
 assert len(z.namelist())==123
 for key in ('Play-High.cmd','desktop-save.mjs',*['web/'+k for k in art],'web/'+build['css'],*[k for k in ledger if k.startswith('runtime/')]):
  assert z.read(priorZip.stem+'/'+key)==runtime[key]
 assert PROFILE.encode()not in z.read(priorZip.stem+'/play.mjs')
assert len([k for k in ledger if k.startswith('runtime/')])==17
assert all(h(baseline/'source/coach'/k)==h(merged/'source/coach'/k)==v for k,v in src['retained'].items())
assert subprocess.check_output([sys.executable,'-B',proof/'wiring.py',baseline,merged])==(proof/'wiring.json').read_bytes()
source=merged/'source/coach'
table={f.relative_to(source).as_posix():f for f in source.rglob('*')if f.is_file()and f.relative_to(source).parts[0]!='node_modules'}
digest=hashlib.sha256()
for k,p in sorted(table.items()):
 assert not p.is_symlink()
 digest.update(k.encode()+b'\0'+p.read_bytes()+b'\0')
assert digest.hexdigest()==SOURCE and len(table)==877
for k in ['src/core/save.ts','src/core/manage.ts','src/core/files.ts','src/style.css','src/land.ts','src/physics.ts','src/character.ts','src/game.ts','src/perf-travel.ts']:assert k in src['retained']
with zipfile.ZipFile(baseZip)as z:
 assert len(z.namelist())==16
 assert sha(z.read(TERRAIN+'/files.json'))==h(baseline/'files.json')
 assert sha(z.read(TERRAIN+'/build-land.py'))=='6e69d2a4214018d711e0d18579a4e0ab6c56c528efb215e96bb30c7ae4d59ba3'
 assert sha(z.read(TERRAIN+'/SHA256SUMS'))=='3fd7232dfe354d9154a4e45572de0d63f413e0748eb8b9aa69393499df9c96b0'
player=dict(runtime)
player['README.zh-CN.txt']=(here/'START.zh-CN.txt').read_bytes()
assert player['README.zh-CN.txt'].decode('utf-8-sig').count(WEB)==1
player['SHA256SUMS']=sums(player)
assert len(player)==123
dst.mkdir()
receipt=writezip(dst,GAME,player)
kit={k:(proof/k).read_bytes() for k in ['build.py','journal.patch','straight.patch','wiring.py','wiring.json','source.json','build.json','files.json','launcher.json','manifest.json']}
kit['journal-build.py']=(original/'build.py').read_bytes()
kit['PLAYER-SHA256SUMS']=player['SHA256SUMS']
kit['player.json']=text(receipt)
for n in ('packlib.py','rebuild.py','DEVELOPER.zh-CN.txt','START.zh-CN.txt'):kit[n]=(here/n).read_bytes()
inputs=dict(terrain=baseZip.name,terrainSHA=TERRAIN_SHA,terrainBytes=baseZip.stat().st_size,innerSHA=load(baseline/'source.json')['archive'],
 terrainSource=src['oldSource'],terrainWeb=src['oldWeb'],terrainPlayer=h(priorZip),journalSource=src['journalSource'],journalWeb=src['journalWeb'],
 source=SOURCE,web=WEB,files=INDEX,profile=PROFILE,sourceFiles=877,art=hashes(art),dependencyCount=src['pinnedDependencies'],
 flags=src['flags'],packageLock=src['lock'],kit=src['kitLock'],builder=src['kit'],journalEvidence='970cda691c8b9da40b3083dcbe68bb059f069c36',
 integratedEvidence='ef6683603b2cbdb4735676b3c1ef326716221b5d',toolchain=dict(node=subprocess.check_output(['node','-v'],text=True).strip(),python=sys.version.split()[0],zlib=zlib.ZLIB_RUNTIME_VERSION,git=subprocess.check_output(['git','--version'],text=True).strip()),
 order=['journal.patch','straight.patch'],revert=['straight.patch','journal.patch'],ecology={k:h(eco/k)for k in ['source.json','build.json','launcher.json','files.json','production/manifest.json','production/observed.json']},
 merged={k:h(merged/k)for k in ['source.json','build.json','launcher.json','files.json','production/manifest.json','production/observed.json']})
assert inputs['dependencyCount']==3234 and inputs['toolchain']['node']=='v24.24.0'
kit['inputs.json']=text(inputs)
kit['SHA256SUMS']=sums(kit)
assert len(kit)==19 and sum(map(len,kit.values()))<400000
delta=writezip(dst,DELTA,kit)
print(text(dict(player=receipt,developerDelta=delta,source=SOURCE,web=WEB,profile=PROFILE,sourceFiles=len(table),launchFiles=len(runtime),launchBytes=sum(map(len,runtime.values())),webFiles=len(web),webBytes=sum(map(len,web.values())),art=len(art),runtime=17,priorKept=h(priorZip),recoveryBase=h(baseZip),files=INDEX)).decode(),end='')
