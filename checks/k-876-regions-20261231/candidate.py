"""Apply and reverse the dry-landing patch only inside a fresh 876 CPU copy."""
from pathlib import Path
import os,sys,subprocess,json,shutil,hashlib,re
assert __debug__
os.umask(0o077)
root=Path(__file__).resolve().parent
original,baseline,work=[Path(x).resolve() for x in sys.argv[1:]]
assert not work.exists() and not work.is_relative_to(original) and not work.is_relative_to(baseline)
assert shutil.disk_usage(work.parent).free>280*1024**2
file='src/perf-travel.ts'
sha=lambda b:hashlib.sha256(b).hexdigest()
h=lambda p:sha(p.read_bytes())
def inventory(t):
 items=sorted((p.relative_to(t).as_posix(),p)for k in t.iterdir()if k.name!='node_modules'for p in ([k]if k.is_file()else k.rglob('*')) if p.is_file())
 assert len(items)==876 and not any(p.is_symlink()for _,p in items)
 d=hashlib.sha256()
 for name,p in items:d.update(name.encode()+b'\0'+p.read_bytes()+b'\0')
 return d.hexdigest(),{n:h(p)for n,p in items}
identity=json.loads((baseline/'identity.json').read_bytes())
assert identity==json.loads((root/'cpu/identity.json').read_bytes())
assert identity['source']==inventory(original)[0]=='9040000a2119be6af4e44487781c897398890d60aab8d9d20800bdeac1a523b3'
assert h(original/file)=='fd99de5f0670c0cf439074a00d2404fdbf644d1a1c59e66e95b17bca17a18d92'
assert all(h(root/n)==v for n,v in identity['inputs'].items())
host=(baseline/'host.mjs').read_text()
canonical=lambda s:sha(re.sub(r'^  const base=\{"disk".+$','  const base=INPUTS;',s,flags=re.M).encode())
assert canonical(host)==identity['host'] and h(baseline/'bindings.ts')==identity['bindings']
native=work/'coach';out=work/'run'
work.mkdir();out.mkdir()
shutil.copytree(original,native,ignore=shutil.ignore_patterns('node_modules'))
(native/'node_modules').symlink_to((original/'node_modules').resolve(),target_is_directory=True)
(out/'node_modules').symlink_to((native/'node_modules').resolve(),target_is_directory=True)
before=inventory(original)
assert inventory(native)==before
patch=root/'dive.patch'
def apply(reverse=False):
 cmd=['git','apply','--no-index']+(['--reverse'] if reverse else [])
 subprocess.run(cmd+['--check',patch],check=True,cwd=native)
 subprocess.run(cmd+[patch],check=True,cwd=native)
apply()
after=inventory(native)
assert [k for k in before[1]if before[1][k]!=after[1][k]]==[file]
apply(True);assert inventory(native)==before
apply();assert inventory(native)==after
env={'HOME':str(work),'LANG':'C.UTF-8','GOMAXPROCS':'1','RAYON_NUM_THREADS':'1','UV_THREADPOOL_SIZE':'1','NODE_ENV':'production','PATH':os.environ['PATH'],'OMP_NUM_THREADS':'1','OPENBLAS_NUM_THREADS':'1'}
def run(args):subprocess.run(args,cwd=native,check=True,env=env)
run(['node','node_modules/typescript/bin/tsc','--pretty','false','--noEmit','-p','tsconfig.json'])
print('Isolated candidate typecheck and reversal OK',after[0],flush=True)
a=host.index("attempt('danger','L-2','no-tunnel'")
b=host.index('const final={through:report.ticks',a)
short="""attempt('danger','L-2','no-tunnel',0,115)
attempt('marker','L-2','windstars.base.water.night-recess')
attempt('marker','L-2','windstars.base.water.east-channel')
attempt('blank','L-2','old-roof',-144,-198)
attempt('marker','L-2','windstars.base.network.tide')
attempt('marker','L0','windstars.base.water.shallows')
attempt('marker','L0','site-0')
"""
host=host[:a]+short+host[b:]
assert host.count(before[0])==1
host=host.replace(before[0],after[0])
(out/'host.mjs').write_text(host)
shutil.copyfile(baseline/'bindings.ts',out/'bindings.ts')
(out/'actions.jsonl').write_bytes(b'')
proof=dict(scope='Isolated CPU only, unchanged Web assets; no built browser variant',base=before[0],source=after[0],sourceCount=876,change=file,preFile=before[1][file],postFile=after[1][file],patch=h(patch),reversedExactly=True,reappliedExactly=True,typecheck=True,host=canonical(host),bindings=identity['bindings'],input=h(root/'candidate.py'))
(out/'identity.json').write_text(json.dumps(proof,indent=2)+'\n')
run(['node','--check',out/'host.mjs'])
run(['node','--v8-pool-size=1',out/'host.mjs',out])
assert inventory(original)==before and inventory(native)==after
print('Unchanged original, verified isolated inputs',after[0],flush=True)
