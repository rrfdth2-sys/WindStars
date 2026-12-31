"""Compare a separately acquired supplement to the original and reconstruct in a new temporary directory.
python3 -B readback.py ORIGIN_ZIP DOWNLOADED_ZIP ORIGINAL_DRYBANK_ZIP REFERENCE_PROJECT
No other input projects, SDK, Android device, credentials or user data required.
"""
from bundle import *
from project import verify
def validate(local,download,dry,reference):
 spec=read(here/'archive.json')
 assert h(dry)==spec['baseZip']==DRY
 assert local!=download and not os.path.samefile(local,download) and local.parent!=download.parent
 assert h(local)==h(download)==spec['sha256'] and download.stat().st_size==spec['bytes']
 assert download.read_bytes()==local.read_bytes()
 assert verify(reference)==read(here/'project.json')
 with tempfile.TemporaryDirectory(prefix='ws-dry-separate-')as tmp:
  root=Path(tmp);add=root/'source';out=root/'restored'
  with zipfile.ZipFile(download)as z:
   assert len(z.namelist())==spec['files'] and z.testzip()is None
   assert sum(q.file_size for q in z.infolist())==spec['expanded']
   extract(z,TITLE+'/',add)
  assert h(add/'CONTENTS.sha256')==spec['contents']
  assert inventory(add,'CONTENTS.sha256')==spec['files']-1
  verify_table(by(add))
  def run(*args):
   return subprocess.check_output(args,cwd=add,env=env(root),timeout=180)
  assert not run('sha256sum','--check','--quiet','CONTENTS.sha256')
  res=run(sys.executable,'-B','audit.py','samples')
  assert res==(add/'audit.json').read_bytes() and json.loads(res)['privateSampleComparisons']==450
  for n in read(add/'route.json')['diagnostics']:
   pr=subprocess.run(['node','check-report.mjs','samples/'+n['slug']+'.json'],cwd=add,env=env(root),timeout=30,capture_output=True)
   parsed=json.loads(pr.stdout)
   assert pr.returncode==2 and not parsed['review'] and not parsed['completeWindow'] and parsed['callbacks']==n['frames']
  output=run(sys.executable,'-B','prepare-source.py',dry,out).decode().splitlines()
  p=out/'AndroidProject'
  assert h(out/'receipt.json')==h(add/'project.json')==h(here/'project.json')
  assert run(sys.executable,'-B','project.py','--verify',p)==(add/'project.json').read_bytes()
  assert by(p)==by(reference) and dig(by(p))==spec['androidSource']
  assert not run('sha256sum','--check','--quiet','CONTENTS.sha256')
  assert h(dry)==DRY and h(local)==h(download)==spec['sha256']
  result=dict(sha256=h(download),bytes=download.stat().st_size,independentCopy=True,bytesCompared=True,archiveFiles=spec['files'],
   internalDigests=spec['files']-1,temporaryProject=True,projectDigest=dig(by(p)),samePathsAndBytes=len(by(p)),
   diagnosticWeb=manifest(by(p/'app/src/main/assets')),drybankUnchanged=h(dry),routeChecks=json.loads(res),
   inheritedPartialWindowCodes=[2,2],log=output,apk=False,gradle='NOT RUN',device='NOT RUN',playerData=False)
  print(json.dumps(result,ensure_ascii=False,sort_keys=True,indent=1))
if __name__=='__main__':
 assert len(sys.argv)==5
 validate(*[Path(k).resolve()for k in sys.argv[1:]])
