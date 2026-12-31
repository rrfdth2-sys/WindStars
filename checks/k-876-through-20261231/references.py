"""Extract six historical test inputs from an existing project clone."""
from pathlib import Path
import hashlib,json,re,sys,subprocess
if not __debug__:raise RuntimeError("Assertions required")
base=Path(__file__).resolve().parent
repo,dst=(Path(s).resolve() for s in sys.argv[1:])
index=json.loads((base/'upstream.json').read_bytes())
assert set(index)=={'native.mjs','prepare.py','bindings.ts','session.mjs','menu.mjs','entry.mjs'}
ready={}
for fn,k in index.items():
 assert re.fullmatch(r'[0-9a-f]{40}',k['ref']) and k['path'].startswith('checks/') and '..' not in k['path']
 spec=k['ref']+':'+k['path']
 data=subprocess.check_output(['git','show',spec],cwd=repo)
 if k.get('extract'):
  assert fn==k['extract']
  blocks=dict(re.findall(r"~~~(?:python|js|ts)\n# file: ([a-z]+\.(?:py|mjs|ts))\n(.*?)\n~~~",data.decode(),re.S))
  data=blocks[fn].encode()
 else:assert hashlib.sha1(b'blob '+str(len(data)).encode()+b'\0'+data).hexdigest()==k['blob']
 assert hashlib.sha256(data).hexdigest()==k['sha256'],fn
 ready[fn]=data
dst.mkdir(mode=0o700)
for fn,data in ready.items():(dst/fn).write_bytes(data)
print('Verified',len(ready),'historical test inputs')
