"""Validation-only faults in freshly created fixtures. Existing files are never opened for writing."""
from pathlib import Path
from copy import deepcopy
import hashlib,os,json,subprocess,sys
assert __debug__
os.umask(0o077)
root,report,out=[Path(x).resolve()for x in sys.argv[1:]]
out.mkdir()
a=root/'app'
raw=report.read_bytes()
orig=json.loads(raw)
facts=dict(description='No browser or hardware. Re-opened package, isolated fixtures. All modified bytes belong to new files only.',faults={},reports={})
def run(cwd,*args):
 return subprocess.run(['node',*args],cwd=cwd,stdout=subprocess.PIPE,stderr=subprocess.PIPE)
def hashAll():
 return {p.relative_to(root).as_posix():hashlib.sha256(p.read_bytes()).hexdigest()for p in root.rglob('*')if p.is_file()}
before=hashAll()
for label,leaf,want in [('trace','trace/index.html',(0,1)),('shared','web/THREE-LICENSE.txt',(1,1)),('runtime','runtime/package.json',(1,1))]:
 d=out/label;d.mkdir()
 for p in a.rglob('*'):
  if not p.is_file():continue
  k=p.relative_to(a)
  dst=d/k;dst.parent.mkdir(parents=True,exist_ok=True)
  if k.as_posix()==leaf:
   with dst.open('xb')as fp:fp.write(p.read_bytes()+b' ')
  else:os.link(p,dst)
 results=[]
 for launcher in ['control.mjs','trace.mjs']:
  result=run(d,launcher,'--verify')
  if result.returncode:
   msg='本地浏览器启动组件校验失败'if label=='runtime'else'游戏文件不完整或来自不同版本'
   assert msg.encode()in result.stderr and b'actual - expected'in result.stderr
  results.append(result.returncode)
 assert tuple(results)==want,results
 facts['faults'][label]={'controlExit':results[0],'traceExit':results[1]}
for label,want in [('valid',0),('fake-gpu',1),('fixed-drift',1),('raf-drift',1),('missing-guard',2),('partial',2)]:
 j=deepcopy(orig);r=j['frames'][1]
 if label=='fake-gpu':r['gpuMs']=1.5
 elif label=='fixed-drift':r['fixed']+=1
 elif label=='raf-drift':r['rafGapMs']+=3
 elif label=='missing-guard':r['buffersOk']=False
 elif label=='partial':j['status']='manual'
 q=out/(label+'.json')
 with q.open('x')as f:json.dump(j,f)
 code=run(root,'kit/check-report.mjs',q).returncode
 assert code==want,(code,label)
 facts['reports'][label]=code
assert hashAll()==before and raw==report.read_bytes()
facts['unchangedMembers']=len(before)
print(json.dumps(facts,indent=1))
