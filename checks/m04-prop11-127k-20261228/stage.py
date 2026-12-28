"""Verify both bases, apply one spawn-point edit in independent trees, reverse and replay."""
from pathlib import Path
import hashlib,json,shutil,subprocess,sys,os
from probe import rootsha,sha,base,prior,here
assert __debug__
path='src/valley.ts'
def run(joint,quay,target):
 os.umask(0o077)
 assert not target.exists()
 target.mkdir()
 assert sha(joint/'flags.json')==sha(quay/'flags.json')=='c91cf318d2ae614a6bf620bfca201057ee93250dcb0185fa5fefad8587f31be1'
 assert sha(joint/'coach'/path)==sha(quay/'coach'/path)=='f994fdfdeee572dcc607b33678167fe5424b6b66c936bff65510c1427de27939'
 patch=here/'landing.patch'
 def stage(fromdir,dest,ref):
  meta=json.loads((fromdir/'result.json').read_bytes())
  assert rootsha(fromdir/'coach')==ref==meta['source'] and len(meta['observed']['effective'])==57
  d=target/dest;d.mkdir()
  r=d/'coach';shutil.copytree(fromdir/'coach',r,symlinks=True)
  shutil.copyfile(fromdir/'flags.json',d/'flags.json')
  def apply(reverse=False):
   c=['git','apply','--no-index','--whitespace=error-all']+(['--reverse'] if reverse else [])
   subprocess.run(c+['--check',patch],cwd=r,check=True)
   subprocess.run(c+[patch],cwd=r,check=True)
   assert subprocess.run(c+['--check',patch],cwd=r,stderr=subprocess.DEVNULL).returncode!=0
   return rootsha(r)
  digest=apply()
  assert apply(True)==ref and apply()==digest and rootsha(fromdir/'coach')==ref
  origin=(fromdir/'coach'/path).read_bytes()
  assert origin.count(b'    [39, 70],')==1
  assert sha(r/path)=='af27cc2110e8af5410ba4e7c8c14ec2c0fd39cbac36e97d081b45076f0ceed3c'
  def rows(folder):return {str(i.relative_to(folder)):sha(i) for t in folder.iterdir() if t.name!='node_modules' for i in ([t] if t.is_file() else t.rglob('*')) if i.is_file()}
  a,b=rows(fromdir/'coach'),rows(r)
  assert a.keys()==b.keys() and sorted(k for k in b if b[k]!=a[k])==[path,'tools/m04-69.mjs']
  pins=json.loads((r/'tools/m04-69.mjs').read_text().split('const proof=',1)[1].split('\nfunction attachRidge',1)[0])['files']
  assert len(pins)==(82 if ref==prior else 80) and all(sha(r/k)==v for k,v in pins.items())
  (d/'result.json').write_text(json.dumps({**meta,'source':digest,'parentSource':ref},indent=1)+'\n')
  return dict(parent=ref,candidate=digest,rollback=ref,duplicateRejected=True,reapplyIdentical=True,files=len(b),pins=len(pins),
   flags=sha(d/'flags.json'),effective=len(meta['observed']['effective']),changed={p:[a[p],b[p]] for p in (path,'tools/m04-69.mjs')})
 k=stage(joint,'joint',base);q=stage(quay,'quay',prior)
 assert k['changed'][path]==q['changed'][path]
 record={**q,'pureK':k,'patch':sha(patch)}
 (target/'stage.json').write_text(json.dumps(record,indent=1,sort_keys=True)+'\n')
 print(q['candidate'])
if __name__=='__main__':run(*(Path(x).resolve() for x in sys.argv[1:]))
