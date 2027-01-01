"""Pack only the tested 878 runner and the small private recovery delta. No profiles are included."""
from release import *
os.umask(0o077)
here=Path(__file__).resolve().parent
pre,post,terrain,journal,south,old,dst=[Path(x).resolve()for x in sys.argv[1:]]
assert dst.is_dir() and not any(dst.iterdir())and not dst.is_relative_to(here)
assert h(here/'packlib.py')==PACK and versions()['node']=='v24.24.0'
assert h(here/'dock.patch')==PATCH and h(here/'build.py')==BUILDER
assert all(h(here/n)==v for n,v in CHECKED.items()if n!='files.json')
assert subprocess.check_output([sys.executable,'-B',here/'cpu-audit.py'])==(here/'cpu.json').read_bytes()
cpu=load(here/'cpu.json')
assert cpu['source']==B and cpu['web']==Z and cpu['cabin']=='PASS' and cpu['settings']==['aisle','seated']
assert cpu['platformClosed']and cpu['retries']==0 and cpu['routeHint']and cpu['trustedBrowser']=='NOT RUN'
prior=checkbase(terrain,journal,south)
facts=payload(pre,post,prior)
files,manifest=runtime(post/PLAYER,load(post/'files.json'),prior)
assert len(facts['reverseStack'])==5 and facts['reverseStack'][:3]==[B,A,SOURCE]
assert h(old)==OLD and old.stat().st_size==17940319
with zipfile.ZipFile(old)as z:
 assert z.testzip()is None and len(z.infolist())==123
 oldfiles={k:z.read(OLD_PLAYER+'/'+k)for k in [*prior['files'],'README.zh-CN.txt','SHA256SUMS']}
 verified(oldfiles)
 assert oldfiles==directory(pre/OLD_PLAYER)
 assert sha(oldfiles['SHA256SUMS'])==prior['oldManifest'] and h(old)==OLD
 assert all(sha(oldfiles[k])==v for k,v in prior['files'].items())
 assert all(oldfiles['web/'+k]==files['web/'+k]for k in prior['art'])
 assert SELF.encode()not in oldfiles['play.mjs']
notes=(here/'START.zh-CN.txt').read_bytes()
body=notes.decode('utf-8-sig')
for s in [SELF,Z,PLAYER,'Play-High.cmd','导出存档','恢复并重启','换乘银岭客车','Desktop-DryBank-P1','仍未测','山麓','七段','松岭南站换乘版']:
 assert s in body
assert body.count(Z)==body.count(SELF)==1 and W not in body and OLD_PROFILE not in body
assert notes.startswith(b'\xef\xbb\xbf')and notes.count(b'\r\n')==notes.count(b'\n')
player={**files,'README.zh-CN.txt':notes}
player['SHA256SUMS']=sums(player)
verified(player)
assert len(player)==123
d={n:(here/n).read_bytes()for n in ['packlib.py','release.py','build.py','restore.py','DEVELOPER.zh-CN.txt','START.zh-CN.txt','dock.patch']}
d.update({n:(post/n).read_bytes()for n in CHECKED})
d['manifest.json']=(post/'production/manifest.json').read_bytes()
d['inputs.json']=text(facts)
d['PLAYER-SHA256SUMS']=player['SHA256SUMS']
assert set(d)==PARTS-{'player.json','SHA256SUMS'} and sum(map(len,d.values()))<140000
for name,data in d.items():
 if name.endswith('.py'):compile(data,name,'exec')
 assert b'libfile'+b'_' not in data and b'/workspace'+b'/' not in data
r=writezip(dst,PLAYER,player)
d['player.json']=text(r)
d['SHA256SUMS']=sums(d)
assert set(d)==PARTS
dr=writezip(dst,EXTRA,d)
assert h(old)==OLD and checkbase(terrain,journal,south)==prior
print(text(dict(player=r,developerDelta=dr,source=B,web=Z,profile=SELF,priorPlayer=OLD,priorSource=A,priorWeb=W,
 originalKits=[TERRAIN_SHA,JOURNAL,SOUTH],files=FILES,launchItems=121,launchBytes=facts['launchBytes'],webItems=101,art=70,
 webBytes=facts['webBytes'],runtime=17,unchangedRunnerFiles=104,unchangedWeb=85,unchangedSources=869,patch=PATCH,p0=P0,
 cpu=h(here/'cpu.json'),verifyCPU=cpu['cabin'],trustedBrowser=cpu['trustedBrowser'])).decode(),end='')
