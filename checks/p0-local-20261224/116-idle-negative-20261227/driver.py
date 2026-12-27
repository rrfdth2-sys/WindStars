import sys,os,pathlib,json,hashlib,subprocess
from pathlib import Path
assert __debug__
os.umask(0o077)
H=Path(__file__).resolve().parent
D=H.parent/'local'
def external(name):return Path(os.environ['P116_'+name]).resolve()
A=external('PREPARE')
assert hashlib.sha256(A.read_bytes()).hexdigest()=='065de75d636dfc0be793040043fe6ae3df9d57a919022687d6f0b611edbf19bb'
sys.path.insert(0,str(A.parent))
from prepare import source,identity,inventory,verify,WEB,SOURCE,file,save,put,sha
S=external('BASE')
F=external('INPUTS')
E=external('SEED')
N=external('FAR')
stock=external('STOCK')
def once(s,a,b):
 assert s.count(a)==1,a
 return s.replace(a,b)
def stage():
 for key,h in (('yard.mjs','b62592ca1037801b219fcc04d25998ddf7303e2da6e7032bfaee8ac41998602f'),('host.ts','ec3698a99b01d1c6524917e3342c70f653506d7b13c0cc9814f253b4599770ef'),('input.json','490c5db22ec7ac2588ca9def9423b325d71fcd6d05c278e2fe74b3f579d719a6')):
  assert file(N/key)==h
 verify(stock,WEB)
 fs=source(S)
 return (N/'yard.mjs').read_text(),fs
def launch(name,s,root):
 out=D/name;out.mkdir()
 for n in ('host.ts','input.json'):put(out/n,(N/n).read_bytes())
 put(out/'yard.mjs',s.encode())
 expected=identity(inventory(root))
 cmd=['nice','-n','18','node',str(out/'yard.mjs'),str(root),str(stock/'web'),str(F/'field-habitat-v1/districts.json'),str(F/'flora.json'),str(E)]
 env={'HOME':str(out),'PATH':os.environ['PATH'],'LANG':'C.UTF-8','GOMAXPROCS':'2','OPENBLAS_NUM_THREADS':'1','OMP_NUM_THREADS':'1'}
 with (out/'log').open('xb') as f:proc=subprocess.run(cmd,env=env,cwd=root,stdout=f,stderr=f)
 print(name,proc.returncode,(out/'log').read_text()[-1150:],flush=True)
 proc.check_returncode()
 assert identity(inventory(root))==expected
 assert identity(source(S))==SOURCE
 rec=json.loads((out/'complete.local.json').read_bytes())
 assert rec['state']=='MEASURED' and rec['probe']['quality']==2
 save(out/'run.json',dict(base=SOURCE,source=expected,driver=file(out/'yard.mjs'),readings=file(out/'readings.json'),web=WEB,steps=rec['ticks'],legacy=rec['legacyInput'],profile=rec['probe']))
