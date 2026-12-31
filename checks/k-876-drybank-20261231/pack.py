"""Create the authorized private ZIP from the exact old archive, corrected player and checks.
No network I/O, no profile packaging. Original and fixed sources are both complete.
python3 -B pack.py ORIGINAL_876_ZIP FIXED_JOB EMPTY_DELIVERY
"""
import io,json,re,os,sys,zipfile,shutil,stat,tempfile
from pathlib import Path,PurePosixPath
from rebuild import title,safe,local,tree,h,sha,enc,digest,source,web,base,patch,originalZip,oldIndex,oldInputs,current,prior,checkzip
if not __debug__:raise RuntimeError('verification requires assertions')
os.umask(0o077)
src,fixed,out=[Path(x).resolve()for x in sys.argv[1:]]
root=Path(__file__).resolve().parent
prev=(root.parent/prior).resolve(strict=True)
assert root.name==current and not out.is_relative_to(fixed)
assert h(src)==originalZip and src.stat().st_size==100073354
assert digest(fixed/'coach')==source and h(prev/'dive.patch')==patch
assert h(root/'CASESUMS')=='8e4530c18d5fe123f818ee6a0dbe2cf3214b64e662038748e06a4c8e3ddf3c6a'
assert h(prev/'SHA256SUMS')=='de1be8005e01cfc6ff1ffb8ef5333328ff7067e80d363db0ff10ac0a5333441e'
report=json.loads((root/'all44.json').read_bytes())
assert report['totals']==dict(listed=44,fromA=5,fromB=39,PASS=44,HOLD=0,NOT_RUN=0,webTouched=2,webNotRun=42)
assert report['source']==source and report['web']==web
if not out.exists():out.mkdir(mode=0o700)
assert out.is_dir() and not list(out.iterdir()) and shutil.disk_usage(out).free>144*1024**2
oldTop='WindStars-Mirror-K-CloudBrook-Private-20261231/'
footprint='d66f5eefc016a39cbdbd38fe151f9912f62ea00a'
target=out/(title+'.zip')
def add(table,k,body):
 safe(k)
 assert k not in table,k
 if not k.endswith(('.zip','.xz')):
  assert not re.search(rb'-----BEGIN (?:[A-Z]+ )?PRIVATE KEY-----|github_pat_[A-Za-z0-9_]{30}|ghp_[A-Za-z0-9]{35}|(?<![a-zA-Z0-9+/])AKIA[0-9A-Z]{16}(?![a-zA-Z0-9+/])',body),k
 table[k]=body
def addtree(table,t,pre):
 for k in sorted(tree(t)):add(table,pre+k,local(t,k).read_bytes())
def pincheck(table,name,folder):
 add(table,name,(folder/name.split('/')[-1]).read_bytes())
 for line in table[name].decode().splitlines():
  hv,k=line.split('  ',1)
  p=local(folder,k);assert h(p)==hv,k
  add(table,name.rsplit('/',1)[0]+'/'+k,p.read_bytes())
def write(z,k,body):
 safe(k)
 e=zipfile.ZipInfo(k,(2026,12,31,0,0,0))
 e.create_system=3;e.external_attr=(stat.S_IFREG|0o600)<<16
 if k.endswith(('.zip','.xz')):z.writestr(e,body)
 else:z.writestr(e,body,compress_type=zipfile.ZIP_DEFLATED,compresslevel=6)
def hashes(data):return {k:sha(v)for k,v in data.items()}
def archive(dst,table,prefix=''):
 with zipfile.ZipFile(dst,'x' if isinstance(dst,Path)else'w')as z:
  for k,body in sorted(table.items()):write(z,prefix+k,body)
def verify(dst,table,prefix=''):
 with zipfile.ZipFile(dst)as z:
  checkzip(z,{prefix+k:v for k,v in table.items()})
  for k,v in table.items():assert z.read(prefix+k)==v,k
kit={};player={};data={};reuse={}
addtree(player,fixed/'CloudBrook-Private','')
assert len(player)==120 and len([k for k in player if k.startswith('web/')])==101
assert sha(player['play.mjs'])=='24ac29280b68077f01d4e621daecaa17e1d00527f40514b65349ecbab313cb50'
# Reuse every matching original file, but store all unmatched files for an exact standalone rollback.
with zipfile.ZipFile(src)as z:
 meta=z.read(oldTop+'index.json')
 assert sha(meta)==oldIndex
 oi=json.loads(meta)
 assert len(oi['outer'])==123 and z.namelist().count(oldTop+'index.json')==1
 assert len(z.namelist())==124 and set(z.namelist())=={oldTop+k for k in oi['outer']}|{oldTop+'index.json'}
 add(kit,'original/index.json',meta)
 for k,v in sorted(oi['outer'].items()):
  safe(k)
  raw=z.read(oldTop+k);assert sha(raw)==v,k
  rel=k.removeprefix('CloudBrook-Private/')
  if k=='Offline-Inputs.zip':
   assert sha(raw)==oldInputs
   add(data,'Recovery/Offline-Inputs.zip',raw)
  elif rel!=k and player.get(rel)==raw:reuse[k]=rel
  else:add(kit,'original/'+k,raw)
assert len(reuse)==104 and len(kit)==19 and set(oi['shared'].values())<=set(reuse)
addtree(kit,fixed/'coach','candidate/coach/')
assert len([k for k in kit if k.startswith('candidate/coach/')])==876
add(kit,'candidate/flags.json',(fixed/'flags.json').read_bytes())
for k in ['manifest.json','observed.json']:add(kit,'expected/'+k,(fixed/'web1'/k).read_bytes())
add(kit,'expected/production.json',(fixed/'production.json').read_bytes())
# Only a portable controller template and bindings; no outputs, saved states or local input directory.
host=(fixed/'run/host.mjs').read_text()
host,n=re.subn(r'^  const base=\{"disk".+$','  const base={"disk":"./field-habitat-v1/districts.json","flora":"./flora.json","web":"./web"},{web,disk,flora}=base;browserAdapter(web);',host,flags=re.M)
assert n==1 and sha(host.encode())=='35334c61974df66b70268cd32ac22f077dd8cda2bb16c82ff4ce9ecc48fe1059'
add(kit,'template/host.mjs',host.encode())
add(kit,'template/bindings.ts',(fixed/'run/bindings.ts').read_bytes())
for k,blob in kit.items():
 if k.startswith('template/'):assert not re.search(rb'/(?:workspace|home|tmp|root)/',blob)
pincheck(kit,'checks/'+prior+'/SHA256SUMS',prev)
pincheck(kit,'checks/'+current+'/CASESUMS',root)
assert len(kit)==1000
for k,file in [('README.zh-CN.txt','PLAY.zh-CN.txt'),('Landmarks.zh-CN.txt','Landmarks.zh-CN.txt'),('Recovery/Developer.zh-CN.txt','Developer.zh-CN.txt'),('rebuild.py','rebuild.py')]:
 add(data,k,(root/file).read_bytes())
add(data,'Recovery/dive.patch',(prev/'dive.patch').read_bytes())
iofile=io.BytesIO();archive(iofile,kit);verify(iofile,kit)
add(data,'Recovery/DryBank-Inputs.zip',iofile.getvalue())
index=enc(dict(title=title,source=source,manifest=web,original=originalZip,originalSource=base,proof=footprint,
 player=hashes(player),additional=hashes(data),kit=hashes(kit),originalReuse=reuse))
add(data,'Recovery/inventory.json',index)
body=player|data
add(body,'SHA256SUMS',''.join(sha(blob)+'  '+k+'\n'for k,blob in sorted(body.items())).encode())
assert len(body)==129
assert max(len(title+'/'+k)for k in body)<180
assert len({k.casefold()for k in body})==len(body)
with tempfile.TemporaryDirectory(prefix='wd-release-',dir=out)as scratch:
 tmp=Path(scratch)/'new.zip'
 archive(tmp,body,title+'/')
 verify(tmp,body,title+'/')
 assert not target.exists() and not os.listxattr(tmp)
 os.rename(tmp,target)
assert not os.listxattr(target)
print(json.dumps(dict(filename=target.name,bytes=target.stat().st_size,sha256=h(target),source=source,manifest=web,
 files=len(body),launcherFiles=len(player),recoveryMembers=len(kit),baseEntries=len(oi['inner']),originalShared=len(reuse),sourceFiles=876,
 archiveManifest=sha(index),sha256list=sha(body['SHA256SUMS']),evidence=footprint,changes=['src/perf-travel.ts'],private=True),indent=2))
