"""Verify the private copy against the local archive, both production builds and prior D.
This script is local only and never addresses the Library or exports a profile.
"""
import sys,json,hashlib,zipfile,subprocess,tempfile
from pathlib import Path
if not __debug__:raise RuntimeError('assertions required')
base,copy,a,b,d=map(lambda x:Path(x).resolve(),sys.argv[1:6])
receipt=json.loads((base/'checks/zip-receipt.json').read_text())
def h(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def table(root):return {x.relative_to(root).as_posix():h(x)for x in root.rglob('*')if x.is_file()}
name=receipt['archive'];old=h(d)
assert old==receipt['originalD']
for suffix,key in [('', 'sha256'),('.sha256','sidecar')]:
 p=copy/(name+suffix);o=base/p.name
 assert h(p)==h(o)==receipt[key] and p.read_bytes()==o.read_bytes()
assert (copy/(name+'.sha256')).read_text()==receipt['sha256']+'  '+name+'\n'
with zipfile.ZipFile(copy/name)as f:
 assert not f.testzip() and len(set(f.namelist()))==len(f.namelist())==123
 prefix=receipt['name']+'/'
 assert all(x.startswith(prefix)and '\\'not in x and ':'not in x and not {'.','..',''}.intersection(x.split('/'))for x in f.namelist())
 for v in f.infolist():assert v.external_attr>>16==0o100644 and not v.flag_bits&1
 with tempfile.TemporaryDirectory(dir=base/'private',prefix='receipt-')as folder:
  f.extractall(folder);root=Path(folder)/receipt['name']
  assert sorted(x.name for x in root.iterdir())==['START-HERE.txt','Start-WindStars.cmd','play.mjs','runtime','web','web.manifest.json','web.receipt.json']
  for part,size in [('web',101),('runtime',17)]:
   assert table(root/part)==table(a/part)==table(b/part) and len(table(root/part))==size
  assert h(root/'play.mjs')==receipt['launcher']
  oldLauncher=(a/'play.mjs').read_text()
  assert (root/'play.mjs').read_text()==oldLauncher.replace('R8-69-Unified-D',receipt['profile']).replace('R8-69','R8-96 Candidate')
  assert 'R8-69-Unified-D' not in (root/'START-HERE.txt').read_text()
  assert receipt['profile'] in (root/'START-HERE.txt').read_text()
  assert b'node.exe "%~dp0play.mjs" --high\r\n' in (root/'Start-WindStars.cmd').read_bytes()
  result=subprocess.run(['node','play.mjs','--verify'],cwd=root,check=True,capture_output=True,text=True)
  assert result.stdout.strip()==receipt['verifiedBeforeAndAfterMutations']
assert h(d)==old
print(json.dumps(dict(status='PASS_PRIVATE_READBACK',privateCopySHA=receipt['sha256'],sidecarSHA=receipt['sidecar'],sameBytes=True,byteCount=(copy/name).stat().st_size,
 members=123,crc=True,webEqualsBothBuilds=101,runtimeEqualsBothBuilds=17,profile=receipt['profile'],launcher=result.stdout.strip(),
 windows='UNTESTED',GPU='UNTESTED',android='UNTESTED',originalDUnchanged=old),indent=2))
