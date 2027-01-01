"""Ship only the fingerprinted candidate files already tested. No live browser, no user profiles."""
from release import *
os.umask(0o077)
here=Path(__file__).resolve().parent
walk,before,after,terrain,old,original,dst=[Path(x).resolve()for x in sys.argv[1:]]
assert not dst.exists() and dst.parent.is_dir()and not dst.is_relative_to(here)
assert h(here/'packlib.py')==PACK and versions()['node']=='v24.24.0'
assert h(walk/'SHA256SUMS')=='7afe58d8d1aeb0ee2b2e75c3dcc1fa85a4788e46614d1e734fa8702cec027634'
subprocess.run(['sha256sum','-c','--strict','--quiet','SHA256SUMS'],cwd=walk,check=True)
assert h(walk/'walk.patch')==WALK and h(walk/'build.py')==BUILDER
assert h(walk/'touch.json')=='a9d6a71153fce4b0be98e90a776b6c07739225c4e9bc64b189e6a224379a859d'
assert h(walk/'cpu.json')=='9324ed75bbfe4a917b6a47818011661795a3c95ad9b037a22efd22d413684cc1'
for script,receipt in [('audit.py','cpu.json'),('touch-audit.py','touch.json')]:
 assert subprocess.check_output([sys.executable,'-B',walk/script])==(walk/receipt).read_bytes()
for n in ['source.json','build.json','launcher.json']:assert h(walk/n)==h(after/n)
cpu=load(walk/'cpu.json')['candidate'];touch=load(walk/'touch.json')
assert cpu['solves']==2586 and round(cpu['metresXZ'],3)==119.759 and cpu['strictGround']=='FAIL'
assert touch['web']==TARGET and touch['fullWebWalk']=='NOT RUN' and touch['closed']and touch['trustedTouchEvents']==42
prior=inputs(terrain,old)
assert h(original)==PREVIEW and original.stat().st_size==17940348
assert h(before/'files.json')==INDEX and hashes(directory(before/GAME))==prior['files']
assert subprocess.check_output(['node','play.mjs','--verify'],cwd=before/GAME,text=True).strip()=='OK 101 '+WEB
identity=check_source(before,after,prior)
outputs=inspect_build(after,prior)
files,manifest=runtime(after/PLAYER,load(after/'files.json'),prior)
assert manifest==load(after/'production/manifest.json')
with zipfile.ZipFile(original)as z:
 assert z.testzip()is None and len(z.infolist())==123
 oldfiles={k:z.read(GAME+'/'+k)for k in [*prior['files'],'README.zh-CN.txt','SHA256SUMS']}
 verified(oldfiles)
 assert all(sha(oldfiles[k])==d for k,d in prior['files'].items())
 assert all(oldfiles['web/'+k]==files['web/'+k]for k in prior['inputs']['art'])
 assert all(files[k]==oldfiles[k]for k in ['Play-High.cmd','desktop-save.mjs','web/'+prior['build']['css'],*[x for x in files if x.startswith('runtime/')]])
 assert SELF.encode()not in oldfiles['play.mjs']
notes=(here/'START.zh-CN.txt').read_bytes()
body=notes.decode('utf-8-sig')
for word in [SELF,TARGET,'Play-High.cmd','导出存档','恢复并重启','换乘银岭客车','119.759','Desktop-DryBank-P1','仍未测']:
 assert word in body
assert WEB not in body and PROFILE not in body
player={**files,'README.zh-CN.txt':notes}
player['SHA256SUMS']=sums(player)
assert len(player)==123
verified(player)
kit={n:(here/n).read_bytes()for n in ['packlib.py','release.py','restore.py','DEVELOPER.zh-CN.txt','START.zh-CN.txt']}
kit.update({n:(walk/n).read_bytes()for n in ['walk.patch','build.py']})
kit.update({n:(after/n).read_bytes()for n in PINNED})
kit['manifest.json']=(after/'production/manifest.json').read_bytes()
kit['PLAYER-SHA256SUMS']=player['SHA256SUMS']
pins=dict(previousCommit=PARENT,terrain=TERRAIN_SHA,originalDelta=OLD_DELTA,originalPlayer=PREVIEW,previousSource=SOURCE,
 previousWeb=WEB,source=NEW,web=TARGET,patch=WALK,patchFiles=2,toolsLock=prior['inputs']['kit'],toolsBuild=prior['inputs']['builder'],
 launchBytes=sum(map(len,files.values())),versions=versions(),diff=identity,outputs=outputs)
kit['inputs.json']=text(pins)
assert set(kit)==set(EXT_FILES)-{'SHA256SUMS','player.json'}
assert sum(map(len,kit.values()))<120000
for name,data in kit.items():
 if name.endswith('.py'):compile(data,name,'exec')
 assert b'libfile'+b'_' not in data and b'/workspace'+b'/' not in data
dst.mkdir(mode=0o700)
receipt=writezip(dst,PLAYER,player)
kit['player.json']=text(receipt)
kit['SHA256SUMS']=sums(kit)
assert set(kit)==set(EXT_FILES)
delta=writezip(dst,EXTRA,kit)
print(text(dict(player=receipt,developerDelta=delta,source=NEW,web=TARGET,profile=SELF,sourceItems=877,unchanged=875,launchFiles=121,
 launchBytes=pins['launchBytes'],webFiles=101,webBytes=sum(f['bytes']for f in manifest),art=70,runtime=17,priorKept=PREVIEW,priorDelta=OLD_DELTA,terrain=TERRAIN_SHA,files=NEW_FILES,
 accepted=PARENT,cpuMetres=cpu['metresXZ'],chromeApproach=touch['toStationNetXZ'],chromeOnGuide=touch['onGuideNetXZ'],webFull=touch['fullWebWalk'])).decode(),end='')
