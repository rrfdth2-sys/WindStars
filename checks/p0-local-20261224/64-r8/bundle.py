"""Pin the private R8-62 desktop launcher and preserve every offline packaging check."""
from pathlib import Path
import hashlib,json,os,sys,subprocess,zipfile
assert __debug__ and len(sys.argv)==5,'python3 bundle.py STAGE62 WORK64 NEW_STAGE NEW_ZIP'
os.umask(0o077)
base,work,out,target=[Path(k).resolve() for k in sys.argv[1:]]
assert not out.exists() and not target.exists()
out.mkdir()
sha=lambda b:hashlib.sha256(b).hexdigest()
source='5f616e9d12c6d5a2fe46bd106fe94762756bbed652a7f3cde575927d0a381ad8'
web='21ca3067338376477ff5ee986e548487e6e620011e3cdf1595ff860c894b91a2'
old='6f2223615d19f01edcb743856b0f5e839c0a575d4c82ff1b991b9e7346570707'
def get(name,h):
 b=(base/name).read_bytes()
 assert sha(b)==h,name
 return b.decode().replace('R8-62','R8-64').replace(old,web)
def save(name,b):
 with (out/name).open('xb') as f:f.write(b.encode() if isinstance(b,str) else b)
for k in ('web-coach.json','web.manifest.json'):save(k,(work/k).read_bytes())
meta=json.loads((work/'web-coach.json').read_text())
assert meta['source']==source and meta['id']=='WindStars-R8-64' and meta['manifest']==dict(files=99,bytes=28054875,sha256=web)
assert sha((work/'web.manifest.json').read_bytes())==web
flags=json.loads((base/'web-coach.json').read_bytes())['allowList']
assert len(flags)==32 and meta['allowList']==dict(flags,VITE_WS_PRIVATE_P0_SUPPORTS64='1')
play=get('play.mjs','8ae22b0bbce6292341ffaca78d46b478eeb32b9602977d749f7c7a987f7097a0')
cmd=get('Start-WindStars.cmd','7bccfb91a0c42ea4a90be83974cde62656d43a9d840d302e1bfa67aafcaca94c')
guide=get('START-HERE.txt','128aa97bf925f61112fa212b88fc3e4e0714d585b9ba4810cd734f822c422322')
guide=guide[:guide.index('本版在')]+('本版从 R8-62 接续。竖井和换乘场的可见支架按材质合批，保留原画质和道岔停靠复用。\n'
 '未加入 63 首次转镜实验。保留 R8-62 原目录。两版各用独立存档，回退时关闭本包并打开原版。\n')+guide[guide.index('先完整解压'):]
assert ' --high' in cmd and '\r\n' in cmd and "'WindStars','R8-64','Profile'" in play
assert web in guide and web in play
for k,v in [('play.mjs',play),('Start-WindStars.cmd',cmd),('START-HERE.txt',guide)]:save(k,v)
pack=get('pack.py','1658e477b1207c68ee9a5677df773df9fa84bf1ffba7c324da27a338b747bb6a')
save('pack.py',pack.replace('a65aaf3c1a03b7e15e2e14ac7092f2194235ae903b382141e3f19d849bbed931',source))
check=get('check-package.py','6f8b5fd40836c1fabd7109ea9a2718fecad0fc851d1f546cfd60e9f595786f47')
save('check-package.py',check.replace('28050861','28054875'))
run=lambda *args:subprocess.check_output(args,cwd=out).decode().strip()
proof=json.loads(run(sys.executable,out/'pack.py',work,target))
assert (proof['files'],proof['web'],proof['runtime'])==(122,99,17)
proof.update(launcherSHA=sha(play.encode()),cmdSHA=sha(cmd.encode()),guideSHA=sha(guide.encode()))
save('package-proof.json',json.dumps(proof,indent=2)+'\n')
print(run(sys.executable,out/'check-package.py',target))
root=out/meta['id']
root.mkdir()
with zipfile.ZipFile(target) as z:
 for name in z.namelist():
  rel=name.split('/',1)[1]
  if rel.startswith('web/'):
   f=root/rel;f.parent.mkdir(parents=True,exist_ok=True)
   os.link(work/'web-coach'/rel[4:],f)
  else:z.extract(name,out)
assert run('node',root/'play.mjs','--verify')=='OK 99 '+web
print(json.dumps(proof,indent=2))
