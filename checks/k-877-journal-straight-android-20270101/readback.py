"""Validate the private Library return. No Library IDs or signed transfers are logged."""
from bundle import *
def compare(old,new,sub,count):
 a,b=old/sub,new/sub
 x,y=tree(a),tree(b)
 assert len(x)==count and x==y
 for key in x:
  assert not (a/key).samefile(b/key)
  assert ((a/key).stat().st_mode&0o111)==((b/key).stat().st_mode&0o111)
 return dict(count=count,bytes=sum(map(len,x.values())),tree=digest(x),manifest=manifest(x),differentInodes=True)
def main(work,pack,copy,stage,second,fixtures,*zips):
 rec=load(HERE/'package.json')
 assert len(zips)==3 and pack.name==copy.name==NAME+'.zip'==rec['name']
 assert pack.is_file() and copy.is_file() and not pack.is_symlink()and not copy.is_symlink()and not pack.samefile(copy)
 assert h(pack)==h(copy)==rec['sha256'] and pack.stat().st_size==copy.stat().st_size==rec['bytes']
 for key in ('user.library-file-id','user.library-file-version'):
  old=os.getxattr(pack,key);assert old and old==os.getxattr(copy,key)
  if key.endswith('version'):assert old==b'0'
 data=check(copy,expected(work))
 assert manifest(data)==rec['body'] and sha(data['SHA256SUMS'])==rec['checksums']
 assert not stage.exists()and not second.exists()
 root=stage/NAME
 for key,b in data.items():put(root/safe(key),b)
 assert tree(root)==data
 run(root,'sha256sum','--check','--strict','--quiet','SHA256SUMS')
 print('Library return and private inputs verified. Rebuilding from new paths.',flush=True)
 out=run(root,'nice','-n','10',sys.executable,'-Bu','build.py',*map(str,zips),str(second),timeout=300)
 assert b'Pinned A06 and all 107 files matched'in out.stdout
 put(HERE/'independent.log',out.stdout)
 print(out.stdout.decode().strip(),flush=True)
 groups={'inputs/coach':877,'AndroidProject':107,'android-kit':12,'inputs/kit/node_modules':3234,
         'compilation/build/web':31,'inputs/public':70}
 exact={sub:compare(work,second,sub,count) for sub,count in groups.items()}
 assert exact['inputs/coach']['tree']==SOURCE and exact['inputs/public']['manifest']==ART
 info=load(second/'android.json')
 assert exact['AndroidProject']['tree']==info['projectTree']
 assert exact['AndroidProject']['manifest']==info['projectManifest']
 assert exact['android-kit']['tree']==load(second/'rollback.json')['a06']
 assert tree(root/'reader')==tree(second/'android-kit/reader')
 for name in ('project-files.json','android.json','rollback.json'):
  assert h(work/name)==h(second/name)==h(root/name)
 web=tree(second/'AndroidProject'/ASSETS)
 assert manifest(web)==info['androidWeb'] and len(web)==101
 results=[]
 for kind in ('manual','landing'):
  source=fixtures/('synthetic-'+kind+'.json')
  r=run(root,'node','reader/read-trace.mjs',str(source),check=False)
  assert r.returncode==2
  t=json.loads(r.stdout)
  assert t['status']=='HOLD' and t['inputSHA256']==h(source) and t['gameplayIntervals'] is None
  assert 'test-fixture'in t['issues'] and t['source']==SOURCE and t['recorder']==REC
  results.append(dict(kind=kind,sha256=h(source),exit=r.returncode,issues=t['issues'],gameplayIntervals=None))
 save(HERE/'readback.json',dict(sha256=h(copy),bytes=copy.stat().st_size,version=0,versionMatched=True,
  archiveIndependent=True,members=len(data),archiveBody=manifest(data),secondBuildFromReceivedFiles=True,
  allBytesMatched=exact,androidWeb=manifest(web),androidFiles=len(web),readers=results,device='NOT RUN',
  originalInputsUntouched=all(h(f)==p[2]for f,p in zip(zips,INPUTS))))
 print('Byte-for-byte and independent inodes for all six groups. Both fixtures HOLD.')
if __name__=='__main__':main(*map(Path,sys.argv[1:]))
