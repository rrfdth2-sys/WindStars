"""Rebuild K on the exact Three. Fresh local directory only. No browser or profile."""
from pathlib import Path
import json,os,hashlib,sys,subprocess,runpy,shutil
if not __debug__: raise RuntimeError('assertions required')
here=Path(__file__).resolve().parent
F,entry,assets,inputs,ref,builder,T,U,out=map(lambda s:Path(s).resolve(),sys.argv[1:])
def H(b):return hashlib.sha256(b).hexdigest()
def pin(p):return H(p.read_bytes())
assert pin(builder)=='6e7d609d5973b0c2f2be51ea4a70f2582a4aaf4d53795c57ae3696d3276de224'
assert pin(U/'reversal.json')==pin(T/'reversal.json')=='8d7ed7fd3406ab4534b436ed935ea5a5dc39dc0393b205b60a8e04f82fa3306b'
assert pin(U/'audit.json')==pin(T/'audit.json')=='d77c60ecaa1029bd2d318f28eb5bf9c428e82734ea4aa53c13403db05d5bb35b'
assert pin(T/'observed.json')=='1a320b76c2e28127291b2d54c781a04264b173f20fee19446d3a8c51f1907543'
tools=runpy.run_path(str(builder))
inv,digest,manifest,read,save=map(tools.get,['inventory','digest','manifest','read','save'])
a=read(T/'audit.json');r=read(T/'reversal.json')
assert r['base']==a['base']=='63de75b59f15aaf1cebbc80daa60313360e010ab'
for v in r['inputs'].values():assert pin(U/v['file'])==v['sha256']
patches={'crest.patch':'7067dae5e7da523082b9315f0b624f8a7ec17d63fbac457bffbe34df47a3748f','crest-pin.patch':'0ca95b3c3bf40d608b29d9f80a6dfa6f1d13d9b84346431f6130ddfbbb91a828'}
for k,v in patches.items():assert pin(here/k)==v
base,triad=inv(F/'coach'),inv(T/'coach')
assert len(base)==857 and digest(base)==tools['FOUR']==a['before']
assert len(triad)==860 and digest(triad)==a['sourceSHA256']==r['states']['ABC']['sourceSHA256']=='e2ba5f071004503e47025010d4596a477268214acf879bd7ed8dffb9a1e07e92'
assert manifest(inv(T/'runner/web'))==a['candidateWeb']=='de588435c3fb7df6c1aba94cc5b4010307407f9082affb439e2bd97371fcbf76'
assert base.keys()<=triad.keys() and sorted(k for k in triad if base.get(k)!=triad[k])==r['changed']
tool='tools/m04-69.mjs';game='src/game.ts'
old='ac84fd6d0e41acd43db457ca6394be0f934a5b9b1d683659b950ac512fa2b71c'
new='7993754669f1a275eccccd4e6cfab22541daa711879897129121539d53218c31'
def proof(d):
 q=json.loads(d[tool].split(b'const proof=')[1].split(b'\nfunction attachRidge')[0])
 assert all(H(d[k])==v for k,v in q['files'].items())
 return q
original=proof(base);first=proof(triad)
assert len(original['files'])==83 and len(first['files'])==87 and original['files'].keys()<=first['files'].keys()
assert first['files'][game]==original['files'][game]==old and triad[tool].count(old.encode())==1
assert not out.exists() and not any(out.is_relative_to(x) for x in [F,entry,assets,inputs,ref,U,T])
source=out/'source';code=source/'coach'
code.mkdir(mode=0o700,parents=True)
for k in triad:
 f=T/'coach'/k;g=code/k
 assert f.is_file() and not f.is_symlink()
 g.parent.mkdir(exist_ok=True,parents=True)
 if k in [tool,game]:g.write_bytes(triad[k])
 else:os.link(f,g)
mods=code/'node_modules';mods.mkdir()
for p in (F/'coach/node_modules').iterdir():
 if not p.name.startswith('.'):(mods/p.name).symlink_to(p.resolve(),target_is_directory=p.is_dir())
shutil.copyfile(F/'flags.json',source/'flags.json')
assert read(source/'flags.json')==read(T/'observed.json')['flags']
def apply(reverse=False,duplicate=False):
 cmd=['git','apply','--no-index','--whitespace=error']+(['--reverse'] if reverse else [])
 names=[str(here/k)for k in patches]
 q=subprocess.run(cmd+['--check']+names,cwd=code,capture_output=True)
 if duplicate:
  assert q.returncode!=0
  return
 assert q.returncode==0,q.stderr
 subprocess.run(cmd+names,cwd=code,check=True)
def inspect():
 d=inv(code)
 assert d.keys()==triad.keys() and {k for k in d if d[k]!=triad[k]}=={tool,game}
 assert H(d[game])==new and d[tool]==triad[tool].replace(old.encode(),new.encode())
 assert proof(d)==first|{'files':first['files']|{game:new}}
 return d
assert inv(code)==triad
apply();candidate=inspect();apply(duplicate=True);apply(reverse=True)
assert inv(code)==triad
apply();assert inspect()==candidate
dest=out/'build'
tools['build'](F,source,inputs,assets,ref,entry,dest)
info=read(dest/'proof.json');obs=read(dest/'observed.json')
assert obs==read(T/'observed.json') and obs['mounts']==a['mounts'] and all(x==1 for x in obs['mounts'].values())
assert info['source']==digest(candidate) and info['pins']==87 and info['sourceDelta']==sorted([game,*r['changed']]) and not info['flagsAdded']
assert inv(F/'coach')==base and inv(T/'coach')==triad and inspect()==candidate
runner=dest/'runner';launch=runner/'play.mjs'
title='R8-63 127K Four Mirror K Preview';profile='R8-63-127K-Four-Mirror-K-Preview'
text=launch.read_text()
assert launch.stat().st_nlink==1 and text.count('R8-63-127K-Four-World-Private')==1 and text.count('R8-63 127K Four World Private')==3
launch.write_text(text.replace('R8-63-127K-Four-World-Private',profile).replace('R8-63 127K Four World Private',title))
check=subprocess.check_output(['node','play.mjs','--verify'],text=True,cwd=runner).strip()
assert check=='OK 101 '+info['manifest']
full=inv(runner/'web')
assert manifest(full)==info['manifest'] and inv(assets).items()<=full.items()
assert {k:H(v)for k,v in full.items() if k.endswith('.css')}==a['css']
assert full['index.html'].count((ref/'walk.css').read_bytes())==1
js=b'\n'.join(v for k,v in full.items() if k.endswith('.js'))
tokens=['召唤潮汐矿车','紧急停车','空车升井中','辅助试停','制动停车','紫藤寻星','双鲤衔月','放灯 · 青鲤逐浪','m04-lake-note','性能记录 10秒']
for t in tokens:assert t.encode() in js
preserved=['src/main.ts','src/core/manage.ts','src/core/save.ts','src/core/files.ts','src/cartography/m02-full-world-perf.local.ts']
assert all(candidate[k]==base[k]for k in preserved)
pins=proof(candidate)['files']
updated=sorted(k for k,v in original['files'].items() if pins[k]!=v)
assert updated==[game,'src/preview/m04-tour/tea.ts']
for k in ['elapsedS','maxBuildChildKiB','launcher']:info.pop(k)
info.update(launcher=pin(launch),cmd=pin(runner/'Play-High.cmd'),profile=profile,finalVerify=check,
 original=tools['FOUR'],originalWeb=tools['MANIFEST'],baseRef=a['base'],upstream='39f0a0dfe20dc15397b52277fa28e2cfcd41496b',upstreamSource=digest(triad),
 upstreamWeb=a['candidateWeb'],upstreamInputs=r['inputs'],addedFrom='8b673fd4662f97d06b3eaa0137c47b3ca45a8e85',diffs=patches,
 newVsTriad={k:[H(triad[k]),H(candidate[k])]for k in [game,tool]},duplicateRejected=True,reverseToTriad=True,identicalReapply=True,
 guardPathsKept=83,changedOriginalGuards=updated,addedGuards=sorted(pins.keys()-original['files'].keys()),allDigestsVerified=True,
 preserved={k:H(candidate[k])for k in preserved},rawFlags=pin(F/'flags.json'),observation=pin(dest/'observed.json'),builder=pin(builder),script=pin(Path(__file__)),
 mounts=obs['mounts'],reachable=obs['reachable'],css=a['css'],tokens=tokens,runtimeFiles=17,versions=a['versions'],sameAsTriadCSS=True)
save(out/'stage.json',info)
print('verified stage',info['manifest'],info['launcher'],info['profile'])
