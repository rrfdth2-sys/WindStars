"""Pack a private player and a recoverable source kit sharing 95 identical files.
python3 -B pack.py EXTRACTED_BASE JOB PARENT STAG_SOURCE STAG_PACKAGE UPSTREAM_PATCH NEW_FOLDER
"""
from pathlib import Path,PurePosixPath
import hashlib,json,os,re,sys,tempfile,zipfile
if not __debug__:raise RuntimeError('enable assertions')
os.umask(0o077)
kit,job,cloud,forge,stag,old,out=[Path(k).resolve()for k in sys.argv[1:]]
here=Path(__file__).resolve().parent
title='WindStars-Mirror-K-CloudBrook-Private-20261231'
def h(blob):return hashlib.sha256(blob).hexdigest()
def pin(p):return h(p.read_bytes())
def data(d):return (json.dumps(d,sort_keys=True,indent=1,ensure_ascii=False)+'\n').encode()
def include(tab,key,p):
 parts=PurePosixPath(key).parts
 assert not set(parts)&{'.git','Profile','Default','userdata','saves','.cache','.npmrc','.vite-temp','.ssh','__pycache__','..'}
 assert all(not k.startswith('.env')for k in parts)
 assert ':'not in key and '\\'not in key and not key.startswith('/')and key not in tab
 assert not re.search(r'(?i)\.(apk|keystore|jks|pfx|pem|priv|key|p12|pyc)$',key),key
 assert p.is_file()and not p.is_symlink(),key
 tab[key]=p
def addtree(tab,root,tag,skip=()):
 for d,dirs,files in os.walk(root):
  if Path(d)==root:dirs[:]=[k for k in dirs if k not in skip]
  for k in dirs+files:assert not(Path(d)/k).is_symlink()
  for k in files:
   p=Path(d)/k;include(tab,tag+p.relative_to(root).as_posix(),p)
def write(z,key,blob):
 e=zipfile.ZipInfo(key,(2026,12,31,0,0,0));e.external_attr=0o100600<<16
 if key.endswith(('.zip','.xz')):z.writestr(e,blob)
 else:z.writestr(e,blob,compress_type=zipfile.ZIP_DEFLATED,compresslevel=4)
def put(z,tab,prefix):
 result={}
 for k,p in sorted(tab.items()):
  blob=p.read_bytes()
  if not k.endswith(('.zip','.xz')):
   assert not re.search(rb'-----BEGIN (?:[A-Z]+ )?PRIVATE KEY-----|github_pat_[0-9A-Za-z_]{30}|ghp_[0-9A-Za-z]{35}|(?<![a-zA-Z0-9+/])AKIA[0-9A-Z]{16}(?![a-zA-Z0-9+/])',blob),k
  write(z,prefix+k,blob);result[k]=h(blob)
 return result
def check(zpath,prefix,items):
 with zipfile.ZipFile(zpath)as z:
  assert z.testzip()==None and len(z.namelist())==len(items)and set(z.namelist())=={prefix+k for k in items}
  for k,digest in items.items():assert h(z.read(prefix+k))==digest,k
assert pin(kit/'bundle.json')=='9f52f0d2337e5ae5964b4e8d75533c1f8a7f1e8c351f82379d77c3d1c1132d9a'
assert pin(cloud/'inputs/Kestrel.zip')=='7b247da420d91a95b56dc74151ee140e444751ae67d6d6cc01bfc23c25ba3b18'
assert pin(stag)=='8b88b8b3e4eade292a8439c649e9a03b928aad966ebb1853b8d0610bd9a5b44e'
assert pin(forge)=='e4e5063124ea2a2a92024b1cf61217c1dffc9f45230ee1a6cbebe64fbdac46fa'
assert pin(old)=='face1abb76ab09c75ac08551fb68a626868f015c8fb785ab2d3807fc02a579b0'
assert pin(cloud/'inputs/env.mjs')=='c9c969f15770e06e2796fc2e3625630e3409960736014bae02dce0bb5d932086'
a={};shared={};t={}
addtree(a,job/'CloudBrook-Private','CloudBrook-Private/')
assert len(a)==120
bundle=json.loads((kit/'bundle.json').read_bytes())
assert len(bundle['files'])==5984
include(t,'base/bundle.json',kit/'bundle.json')
for k,d in bundle['files'].items():
 assert pin(kit/k)==d,k
 ak='CloudBrook-Private/'+k.removeprefix('webA/runner/')
 if k.startswith('webA/runner/')and ak in a and pin(a[ak])==d:shared['base/'+k]=ak
 else:include(t,'base/'+k,kit/k)
assert len(shared)==95
addtree(t,job/'brook/coach','candidate/coach/',('node_modules',))
assert sum(k.startswith('candidate/coach/')for k in t)==876
include(t,'candidate/flags.json',job/'brook/flags.json')
# Recover 873 from the original 870 by the already-tested overlay, without duplicating the project.
for k in ['tools/seat-aerie.patch','expected/production.json','expected/manifest.json','expected/observed.json','inputs/env.mjs','inputs/Kestrel.zip','inputs/upstream.patch']:
 include(t,'parent/'+k,cloud/k)
for k,p in [('Stag.zip',forge),('Stag-Forge.zip',stag),('brook.patch',old)]:include(t,'inputs/'+k,p)
for k in ['manifest.json','observed.json']:include(t,'expected/'+k,job/'brook/web1'/k)
for k in ['integration.json','production.json','brook.json.xz','cloud.json.xz','sight.json','renders.json','parent.json']:
 include(t,'expected/'+k,here/k)
for k in ['prepare.py','cloud-brook.patch','audit.py','cpu.py','capture.mjs','play.mjs','render.py','sight.py','view.cpp','pack.py']:
 include(t,'tools/'+k,here/k)
include(a,'rebuild-brook.py',here/'rebuild-brook.py')
include(a,'README.zh-CN.txt',here/'PLAY.zh-CN.txt')
out.mkdir(exist_ok=False)
target=out/(title+'.zip')
with tempfile.TemporaryDirectory(dir=out)as scratch:
 packed=Path(scratch)/'Offline-Inputs.zip'
 with zipfile.ZipFile(packed,'x')as z:inner=put(z,t,'')
 check(packed,'',inner)
 include(a,'Offline-Inputs.zip',packed)
 with zipfile.ZipFile(target,'x')as z:
  outer=put(z,a,title+'/')
  lock=data(dict(inner=inner,shared=shared,outer=outer))
  write(z,title+'/index.json',lock)
 check(target,title+'/',{**outer,'index.json':h(lock)})
assert not os.listxattr(target)
print(json.dumps(dict(filename=target.name,bytes=target.stat().st_size,sha256=pin(target),index=h(lock),outer=len(outer)+1,inner=len(inner),reused=len(shared),original=len(bundle['files'])),indent=1))
