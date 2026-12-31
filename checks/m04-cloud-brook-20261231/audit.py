"""Verify the production output with its original build pins, and give the candidate a separate profile."""
from pathlib import Path
import hashlib,json,sys,os,shutil,subprocess,importlib.util
if not __debug__:raise RuntimeError("assertions required")
os.umask(0o077)
kit,cloud,job=map(lambda p:Path(p).resolve(),sys.argv[1:])
pin=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
assert pin(kit/'tools/build128.py')=='6e7d609d5973b0c2f2be51ea4a70f2582a4aaf4d53795c57ae3696d3276de224'
s=importlib.util.spec_from_file_location('builder',kit/'tools/build128.py')
b=importlib.util.module_from_spec(s);s.loader.exec_module(b)
before=kit/'expected/seat';a=job/'brook';w=a/'web1';r=w/'runner';dest=job/'CloudBrook-Private'
i=b.read(job/'integration.json');p=b.read(w/'proof.json')
release='029368e6c0c4ef63d3b366165e71f172850523d2460c030b5e493103d23f4917'
built='df1be56ee50f45b8656c6f781482c472be0a85fb7af144b202ec68acb158e72e'
assert i['overlay']==p['source']==b.digest(b.inventory(a/'coach'))=='9040000a2119be6af4e44487781c897398890d60aab8d9d20800bdeac1a523b3'
assert i['base']==b.digest(b.inventory(cloud/'coach'))=='902e587e3fdfc8a4634d057416172047e6e58839bb5813b293103299413f971d'
assert p['typecheck'] and p['storage']==30 and p['rejected']==6 and not p['flagsAdded']
assert p['sourceFiles']==876 and p['pins']==102 and p['effective']==57 and p['identicalAssets']==70
data=b.inventory(r/'web')
assert b.catalog(data)==b.read(w/'manifest.json') and len(data)==101
assert b.manifest(data)==p['manifest']==built
assert b.manifest(b.inventory(r/'runtime'))==p['runtime']=='a340a2adca614f8eaf04309fa599d2cf146e21f8521491d1a6d3117af4153a99'
assert b.inventory(job/'public').items()<=data.items()
assert pin(before/'observed.json')==pin(w/'observed.json')=='93ffd64a18bb4acece1d0fad05c87780ea06636131bd0db242c9667d2330bcb2'
observed=b.read(w/'observed.json')
assert observed['mainVisits']==1 and observed['reachable']==observed['chunks']==29
assert set(observed['mounts'].values())=={1}
assert (before/'runner/play.mjs').read_bytes().replace(release.encode(),built.encode())==(r/'play.mjs').read_bytes()
official={v['name']:v['sha256']for v in b.read(before/'manifest.json')}
bundle=b''.join(v for k,v in data.items()if k.endswith('.js'))
markers=['m04Brook','去溪边观鹿','已收录 · 芦汀见鹿','m04Aerie','m04Windward','m04Cascade','m04Roost','m04Quay','m04Lake','m04Tour','m02-coach-occupied','"kestrel"','m04d/cascade-shell','roost-mask','windward-spine']
tokens={k:bundle.count(k.encode())for k in markers}
assert all(tokens.values()),tokens
assert pin(kit/'expected/isolated-play.mjs')=='a368ee16b4a75e511a948d7084efe49a5e6072cd146342893955da7eb598241f'
launcher=(kit/'expected/isolated-play.mjs').read_text()
profile='R8-63-127K-Mirror-CloudBrook-20261231'
for x,y,n in [(release,built,1),('R8-63-127K-Mirror-Seat-20261231',profile,1),('Mirror K 454818c Private 20261231','Mirror K Cloud Brook Private 20261231',3)]:
 assert launcher.count(x)==n and y not in launcher
 launcher=launcher.replace(x,y)
dest.mkdir()
for k in ['web','runtime']:shutil.copytree(r/k,dest/k,copy_function=os.link)
shutil.copyfile(r/'Play-High.cmd',dest/'Play-High.cmd')
assert pin(dest/'Play-High.cmd')=='b167ded1f322e20495853313f5f96ff5bcc02f341b4d65d6847e310fa33dcc62'
(dest/'play.mjs').write_text(launcher)
checks=[subprocess.check_output(['node','play.mjs','--verify'],cwd=folder,text=True).strip()for folder in (r,dest)]
assert checks==['OK 101 '+built]*2 and b.inventory(dest/'web')==data
old=b.read(cloud/'expected/production.json')
assert old['manifest']=='42ace1563776108301d8b1f821a19fe1eaa7d1ea4f4b93cc0b59c94316b153ca'
assert pin(cloud/'expected/observed.json')==pin(w/'observed.json')
prior={v['name']:v['sha256']for v in b.read(cloud/'expected/manifest.json')}
stamp={**p,'cloudWeb':old['manifest'],'sameCloudEntries':sum(prior.get(k)==b.sha(v)for k,v in data.items()),'seatWeb':release,'sameSeatEntries':sum(official.get(k)==b.sha(v)for k,v in data.items()),
 'observer':pin(w/'observed.json'),'entry':observed['transformedMain'],'mounts':observed['mounts'],
 'chunks':observed['chunks'],'tokens':tokens,'profile':profile,'isolatedLauncher':pin(dest/'play.mjs'),
 'isolatedVerify':checks,'comparison':'sameWeb refers to Four. sameSeatEntries compares with 454818c.'}
b.save(job/'production.json',stamp)
print('Production and profile verified',stamp['sameSeatEntries'],built)
