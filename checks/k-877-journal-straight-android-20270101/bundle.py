"""Pack only the A06 delta, source locks and offline readers."""
from build import *
NAME='WindStars-Journal-Straight-Android-Source-A06'
FILES=('android.json','build.py','a04-to-a06.patch','project-files.json','rollback.json','DEVICE.zh-CN.md')
def expected(work):
 obj={k:(HERE/k).read_bytes() for k in FILES}
 for k in ('android.json','project-files.json','rollback.json'):
  assert obj[k]==(work/k).read_bytes()
 assert sha(obj['a04-to-a06.patch'])==PATCH
 obj['README.zh-CN.md']=(HERE/'DEVELOPER.zh-CN.md').read_bytes()
 pins=[dict(name=n+'.zip',bytes=size,sha256=dg,members=count)for n,size,dg,count in INPUTS]
 obj['inputs.json']=(json.dumps(pins,indent=1,sort_keys=True)+'\n').encode()
 readers=tree(work/'android-kit/reader')
 assert set(readers)=={'check-report.mjs','read-trace.mjs'} and digest(readers)==load(work/'android.json')['reader']
 obj.update({'reader/'+k:v for k,v in readers.items()})
 obj['SHA256SUMS']=''.join(sha(b)+'  '+safe(k)+'\n' for k,b in sorted(obj.items())).encode()
 assert len(obj)==11
 return obj
def check(zpath,target):
 with zipfile.ZipFile(zpath)as z:
  assert z.testzip()is None and z.namelist()==[NAME+'/'+safe(k)for k in sorted(target)]
  out=subset(z,NAME,11,lambda k:True)
  assert out==target
 return out
if __name__=='__main__':
 work,dest=map(Path,sys.argv[1:])
 files=expected(work)
 path=dest/(NAME+'.zip')
 with zipfile.ZipFile(path,'x')as z:
  for k,b in sorted(files.items()):
   i=zipfile.ZipInfo(NAME+'/'+safe(k),(2027,1,1,0,0,0))
   i.create_system=3
   i.external_attr=0o100644<<16
   z.writestr(i,b,compress_type=zipfile.ZIP_DEFLATED,compresslevel=8)
 check(path,files)
 rec=dict(name=path.name,bytes=path.stat().st_size,sha256=h(path),members=len(files),checksums=sha(files['SHA256SUMS']),
   body=manifest(files),source=SOURCE,androidWeb=load(work/'android.json')['androidWeb'],deltaOnly=True,privateInputCount=3)
 save(HERE/'package.json',rec)
 print(rec)
