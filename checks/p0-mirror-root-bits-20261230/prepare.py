"""Pin the untouched host, five real keys, one 7x7 window and its single actual turn."""
import csv,hashlib,json,math,os,re,shutil,subprocess,sys
from pathlib import Path
assert __debug__
os.umask(0o077)
here=Path(__file__).resolve().parent
mobile,host,prior,old,layout,previous,world,out=[Path(x).resolve()for x in sys.argv[1:]]
root=mobile/'coach'
assert root not in out.parents and not (out/'roots.bin').exists()
def digest(b):return hashlib.sha256(b).hexdigest()
def pin(path,h):
 b=path.read_bytes();assert digest(b)==h,path.name
 return b
def load(path,h):return json.loads(pin(path,h))
profile=load(old/'profile.json','32c19dcd610f7b61062e780717db3e3b0b08b5803878c880a294e9c946aa028b')
assets=load(old/'bake.json','1af5dbfa91b7674b4f30d57c511288aa7ee4bce888c807b5265b77c192f55110')
geo=load(previous/'window.json','38a2e71ad963eb2f87b0a140dc6edf1c139e4c74af7687f0681365986ede790f')
arch=load(previous/'observed.json','185f17ca80e84d55ed23b3e5d944d536ec6b06a8dfc3ccb5bb5b6c9033e280dc')
assert assets['version']==geo['epoch']==profile['epoch'] and arch['source']==profile['commit']
assert profile['commit']=='437291b92faa19561ae6b32c5e95fe442f11acd1'
files=sorted((f.relative_to(root).as_posix(),f)for folder in root.iterdir()if folder.name!='node_modules'for f in ([folder]if folder.is_file()else folder.rglob('*'))if f.is_file())
h=hashlib.sha256()
for name,f in files:
 assert not f.is_symlink();h.update(name.encode()+b'\0'+f.read_bytes()+b'\0')
assert len(files)==profile['files']==861 and h.hexdigest()==profile['source']
for k,v in profile['inputs'].items():pin(root/k,v)
assert subprocess.check_output(['node','play.mjs','--verify'],cwd=mobile/'web1/runner',text=True).strip()=='OK 101 '+profile['assetsPin']
prefix=(host/'prefix').read_text()
clean=re.sub(r'const base=\{.*?\},\{web,disk,flora\}=base;','const base=!HERE!,{web,disk,flora}=base;',prefix)
assert digest(clean.encode())=='fb2af988ed505df30c0c9c15e63c6d76b9691ea7e52f5441cb946c39d5b951a2'
paths=json.loads(re.search(r'const base=(\{.*?\}),\{web,disk,flora\}=base;',prefix)[1])
assert Path(paths['web'])==mobile/'web1/runner/web'
for k in ('disk','flora'):pin(Path(paths[k]),profile[k])
assert digest(re.search(r'^const flags=.*$',prefix,re.M)[0].encode())==profile['flags']
assert 'await rail.mountM02Landscape()'in prefix
pin(host/'clock.node','7be82d604531e5c49b2262884d1797522c7147eb477398c4424be8d1a5ca7228')
pin(host/'bindings.ts','e0c75c4e2073d37857e3726fc6420da639f329f105ce23016ec4cfde49b44900')
sample=load(layout/'layout-private.json','68ce9d592f2e53fdaaf7cf0de3915915e3fe710f311f7af87016371409afc20c')
area=sample['area']
assert list(area)==['cave','bend','surface','plots','bank']
r=load(world/'A1.raw.json','e460820c0540d1b2ccb27c6a3cedeca48c8d5e6ae061a06b9dd5e31333b0baa7')
assert arch['arms']['A1']['rawHashes'][0]==digest((world/'A1.raw.json').read_bytes())
assert r['summary']['quality']==2 and r['summary']['dest']and r['summary']['layer']
poses=[row['cam']for row in r['rows'][16:22]]
def keys(point):
 x,y,z=point
 return [(math.floor(x/10)+i,math.floor(z/10)+j)for i in range(-3,4)for j in range(-3,4)]
windows=list(map(keys,poses));a=windows[0];b=windows[2]
assert windows==[a,a,b,b,a,a]and len(set(a)&set(b))==42
catalog=list(dict.fromkeys(a+b+list(map(tuple,area.values()))))
assert len(catalog)==60 and tuple(area['cave'])==catalog[24]
camera=pin(previous/'geometry.csv','b728ebe4813fa45149aa66c36afc80a70b948004b2a5319f2ea71a3bb517346a').decode()
frames=[{k:q[k]for k in ['i','ordered','sorted','gbytes','gtriangles']}for q in csv.DictReader(camera.splitlines())if q['arm']=='A1']
assert len(frames)==6
census=load(prior/'census.json','6d476a7b5b1df2d86febc275b66279664029be80b43276aaca3ed506e7cb1142')
orig=load(prior/'private.json','bcbaf47b1df2b317092c29c57eef9bca1c29aef55ebad73e19f073fad42562ef')
assert not census['candidate']and census['originalOrder']and len(census['rows'])==len(orig['keys'])==139
known=dict(zip(orig['keys'],census['rows']))
key=lambda v:','.join(map(str,v))
assert list(map(key,a))==orig['groups']['arrival']
basis=[]
for j,loc in enumerate(catalog):
 ref=known.get(key(loc),{})
 row=dict(expected=ref.get('data'),road=ref.get('road'),accepted=ref.get('accepted'),random=ref.get('random'))
 if j<49:
  c=geo['cells'][j]
  assert row['expected']==c['data']and row['random']==c['random']and row['accepted']==c['groups']
  row.update(roots=c['roots'],words=c['randomDigest'])
 for oldrow in assets['rows']:
  if tuple(area[oldrow['name']])==loc:
   assert not row['expected']or row['expected']==oldrow['geometry']
   row.update(name=oldrow['name'],expected=oldrow['geometry'],accepted=oldrow['groups'],random=oldrow['random'],roots=oldrow['rootDigest'],words=oldrow['randomDigest'])
 basis.append(row)
out.mkdir(exist_ok=True)
if not (out/'node_modules').exists():(out/'node_modules').symlink_to(root/'node_modules',target_is_directory=True)
for k in ('clock.node','bindings.ts'):shutil.copyfile(host/k,out/k)
ctx=dict(area=area,keys=catalog,basis=basis,poses=poses,frames=frames,profile=profile)
(out/'private.json').write_text(json.dumps(ctx)+'\n')
src=pin(old/'adapter.mjs','6f7f29c58909455e2fc90723f8ac72aaeeee72a8521f38f9500e8689f86116a6').decode()
helpers=src[src.index('function newLayer('):src.index('function generated(')]+src[src.index('function dispose('):]
check=pin(old/'check.mjs','55eae1e8c1516c7c40dfe375d6bcdf24ac9cfdfcda32be81391322271fe25a58').decode()
masks=check[check.index('const coverage='):check.index('function checkRecords(')]+check[check.index('function maskTests('):check.index('function guards(')]
state=pin(old/'state.mjs','b9e3150d6267daf9377cc7452ee87f25ef37a336b849bbb23aa2521c76ea210f').decode()
access=state[:state.index('async function storageGuard(')]
assert 'loadCell('not in helpers+masks+access and 'function compare(' in masks
(out/'prefix').write_text(prefix+'\n'+helpers+'\n'+access)
(out/'checks').write_text(masks)
print('Pinned clean 437291b, 861 files, 101 assets, original A1 poses, 60 unique keys, prior raw digests',sum(bool(t['expected'])for t in basis))
