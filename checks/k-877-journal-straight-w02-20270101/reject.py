"""Use dedicated disposable copies only. Prior profile and live player folders are not opened."""
from common import *
def test(base,previous,tmp):
 assert not tmp.exists()and tmp.resolve()==tmp
 tmp.mkdir();cold=tmp/'cold-home';cold.mkdir()
 side=base/NAME;pc=base/PARENT
 baseline=tree(pc);init=tree(side)
 assert len(baseline)==123 and len(init)>=5
 assert h(side/'trace.mjs')==load(HERE/'entry.json')['locks']['trace.mjs']
 output=run(tmp,'node',HERE/'mock-boot.mjs',side,cold,extra={'HOME':str(cold)})
 proof=load(cold/'mock.json');assert proof['web']==load(base/'derived.json')['output']
 print('Cold --high, all offline routes and close checked against launch double.',flush=True)
 clone=tmp/'copies';source=clone/PARENT;diag=clone/NAME
 for k,b in baseline.items():put(source/k,b)
 for k,b in init.items():put(diag/k,b)
 app=clone/'app'
 prev=archive(previous,WROOT,W01,156,'73f1416d8a494e424c6c77334317aeb82c5f36ea13ebd5ee9ba7097f78df5772',lambda k:k in ['app/control.mjs','app/trace.mjs','app/save-trace.mjs'])
 for k,v in prev.items():
  if k.startswith('app/'):put(clone/k,v)
 for k,v in baseline.items():
  if k.startswith('web/'):put(app/k,v)
 t=run(app,'node','trace.mjs','--verify',code=1)
 assert b'574e2a40605c3647f4a923c9104b78c85f83a2d3c0a764126ae6c4fca6fe28ee'in t.stderr and RAW.encode()in t.stderr
 failed=[]
 def fail(tag,marker):
  res=run(diag,'node','trace.mjs','--verify',code=1)
  assert marker.encode()in res.stderr and not res.stdout
  assert not (clone/'.local').exists()and not (clone/'Downloads').exists()
  failed.append(dict(reason=tag,code=1,message=marker,priorToProfileOrBrowser=True))
 failmsg='文件不属于指定 877 版本'
 for folder,rel,tag in [(source,'SHA256SUMS','W01 manifest'),(source,'web/'+BASE,'wrong production JS'),
   (source,'web/'+next(k for k in sub(baseline,'web/')if k!='index.html'and not k.startswith('assets/')),'art'),
   (source,'play.mjs','stock launcher'),(source,'desktop-save.mjs','desktop save helper'),(source,'runtime/index.js','runtime'),
   (diag,'web.delta','delta changed'),(diag,'identity.json','identity changed'),(diag,'read-trace.mjs','reader changed'),
   (diag,'Play-Trace.cmd','batch file')]:
  path=folder/rel
  original=path.read_bytes()
  assert path.is_file()and not path.is_symlink()and path.stat().st_nlink==1
  bad=prev['SHA256SUMS']if tag=='W01 manifest'else original[:-1]+bytes([original[-1]^1])
  try:path.write_bytes(bad);fail(tag,failmsg)
  finally:path.write_bytes(original)
 symlink=source/'web'/'bad-link'
 symlink.symlink_to(source/'web/index.html')
 try:fail('unlisted link','目录有未核准文件')
 finally:symlink.unlink()
 patch=diag/'web.delta'
 moved=diag/'parked.delta'
 patch.rename(moved)
 try:fail('missing delta','ENOENT')
 finally:moved.rename(patch)
 assert tree(source)==baseline==tree(pc)and tree(diag)==init==tree(side)
 verified=json.loads(run(diag,'node','trace.mjs','--verify').stdout)
 assert verified['web']==proof['web']
 assert not (clone/'.local').exists()
 save(tmp/'refusal.json',dict(previousRejectedNew=True,checkedOriginalW01Command=True,rejected=failed,restoredVerify=verified,
  noProfileDuringRejections=True,originalPlayerUnchanged=True,sourceDirectoryUnchanged=True))
 print('W01 -> 877 refused; W02 refused',len(failed),'bad combinations before opening a profile.')
if __name__=='__main__':test(*map(Path,sys.argv[1:]))
