"""Compare both private copies, unpacked outer, rebuilt workspace and the tested output.
python3 -B archive-check.py SAVED_ZIP READBACK_ZIP UNPACKED REBUILT JOB
Print no addresses, storage IDs, asset bodies, personal data or absolute paths."""
import sys,json,os,hashlib,zipfile,filecmp
from pathlib import Path
assert __debug__
a,z,outer,rebuilt,job=(Path(v).resolve()for v in sys.argv[1:])
root=Path(__file__).resolve().parent
def h(blob):return hashlib.sha256(blob).hexdigest()
def pin(p):return h(p.read_bytes())
def read(p):return json.loads(p.read_bytes())
def inventory(folder,exclude_deps=False):
 return {f.relative_to(folder).as_posix():f for f in folder.rglob('*')if f.is_file()and not(exclude_deps and 'node_modules'in f.relative_to(folder).parts)}
def match(x,y,n,exclude=False):
 f=inventory(x,exclude);g=inventory(y,exclude)
 assert len(f)==n and set(f)==set(g)
 for k in f:
  assert not f[k].samefile(g[k]),k
  assert filecmp.cmp(f[k],g[k],shallow=False),k
 return len(f)
assert not a.samefile(z)and filecmp.cmp(a,z,shallow=False)
assert a.name==z.name=='WindStars-Mirror-K-CloudBrook-Private-20261231.zip'
assert a.stat().st_size==z.stat().st_size==100073354
assert pin(a)==pin(z)=='f7d3949eae1bb9028b2b41117a4ec4445441afe2aacf1a4b9f28a4b57454fae3'
assert os.getxattr(a,'user.library-file-id')==os.getxattr(z,'user.library-file-id')!=b''
assert os.getxattr(a,'user.library-file-version')==os.getxattr(z,'user.library-file-version')==b'0'
index=read(outer/'index.json')
assert pin(outer/'index.json')=='9c1c1486ecbf0802ba12e0f36e3de40541827ab60b17887ed9d2edf00c42fe8d'
with zipfile.ZipFile(z)as archive:
 assert not archive.testzip()
 assert len(archive.namelist())==len(set(archive.namelist()))==124
 for k,p in inventory(outer).items():assert p.read_bytes()==archive.read(z.stem+'/'+k)
assert len(inventory(outer))==124
assert len(index['inner'])==6796 and len(index['shared'])==95
result=read(rebuilt/'rebuild-result.json')
actual=read(rebuilt/'build/production.json');source=read(root/'production.json')
for item in (actual,source):
 assert item['source']==result['source'] and item['manifest']==result['manifest'] and item['typecheck']
 assert item['isolatedLauncher']==pin(job/'CloudBrook-Private/play.mjs')
assert result['runnerMatched']and result['metadataAndFlagsMatched']
assert read(rebuilt/'build/integration.json')==read(root/'integration.json')
assert pin(outer/'rebuild-brook.py')==pin(root/'rebuild-brook.py')
assert pin(outer/'README.zh-CN.txt')==pin(root/'PLAY.zh-CN.txt')
assert pin(root/'cloud-brook.patch')==pin(rebuilt/'tools/cloud-brook.patch')
tools=inventory(rebuilt/'tools')
for k,v in tools.items():assert pin(v)==pin(root/k)
runner=match(job/'CloudBrook-Private',rebuilt/'build/CloudBrook-Private',120)
parent=match(job.parent/'parent/coach',rebuilt/'parent/coach',873,True)
candidate=match(job/'brook/coach',rebuilt/'candidate/coach',876,True)
compiled=match(job/'brook/coach',rebuilt/'build/brook/coach',876,True)
assert pin(rebuilt/'candidate/flags.json')==pin(job/'brook/flags.json')==pin(rebuilt/'base/seat/flags.json')
assert result['runnerFiles']==runner and compiled==candidate
print(json.dumps(dict(filename=a.name,bytes=a.stat().st_size,sha256=pin(a),index=pin(outer/'index.json'),
 scope="Private v0 archive. Separate materialization and fresh directory on Linux x86_64 Node 24.24.0. Comparisons versus the actually tested job require distinct files. No browser replay in the rebuild.",
 codeCommit='51058d8beaf1179119f1655cea073617cd3c12e1',independentReadback=True,byteComparison=True,sameIdentityAndVersion=True,version=0,
 outer=124,inner=len(index['inner']),toolsCompared=len(tools),parentMatched=parent,candidateSourceMatched=candidate,
 compiledSourceMatched=compiled,runnerVsTested=runner,baseFlagIdentity=True,rebuild=result),indent=1))
