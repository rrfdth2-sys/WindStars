"""Independent new profile. Only remaining L0 named entries on the unchanged 876 tree."""
from pathlib import Path
import os,sys,subprocess,json,shutil,hashlib,re
assert __debug__
os.umask(0o077)
root=Path(__file__).resolve().parent
original,baseline,app,work=[Path(x).resolve() for x in sys.argv[1:]]
assert not work.is_relative_to(app) and not work.exists() and not work.is_relative_to(original) and not work.is_relative_to(baseline)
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
assert not (baseline/'end.json').exists()
# Only the completed button labels are consulted. No state from the previous player enters this process.
visits=[json.loads(line)for line in (baseline/'visits.jsonl').read_bytes().splitlines()]
assert len(visits)==32 and visits[-1]['through']==2906 and visits[-1]['chain']=='764459c43f89ea789d877dc3adb858632cc4df4a0473228d282d3e7633a23553'
print('PREVIOUS VERIFIED',len(visits),visits[-1]['through'],flush=True)
completed=[m['key']for m in visits if m['kind']=='marker'and m['layer']=='L0']
assert completed==['windstars.base.network.ore-lift-1','windstars.base.network.ridge-cable-0','windstars.base.network.jade-lift-1','site-1']
out=work;out.mkdir()
(out/'node_modules').symlink_to((original/'node_modules').resolve(),target_is_directory=True)
before=inventory(original)
env={'HOME':str(work),'LANG':'C.UTF-8','GOMAXPROCS':'1','RAYON_NUM_THREADS':'1','UV_THREADPOOL_SIZE':'1','NODE_ENV':'production','PATH':os.environ['PATH'],'OMP_NUM_THREADS':'1','OPENBLAS_NUM_THREADS':'1'}
def run(args):subprocess.run(args,cwd=original,check=True,env=env)
a=host.index("attempt('danger','L-2','no-tunnel'")
b=host.index('const final={through:report.ticks',a)
host=host[:a]+"""const complete=new Set("""+json.dumps(completed)+""")
for(const item of catalogs.L0.buttons){
 if(complete.has(item.id)||item.id==="site-0")continue
 attempt("marker","L0",item.id)
}
attempt("marker","L0","site-0")
"""+host[b:]
# Synchronous observer only: a single read of the current control panel per lookup.
# Avoid repeating the same full-array lookup for every unrelated detached button.
old="const control=k=>nodes.find(b=>b.parent===widget()&&b.dataset?.m02===k)"
new="const control=k=>{const panel=widget();return nodes.find(b=>b.parent===panel&&b.dataset?.m02===k)}"
assert host.count(old)==1
host=host.replace(old,new)
(out/'host.mjs').write_text(host)
shutil.copyfile(baseline/'bindings.ts',out/'bindings.ts')
(out/'actions.jsonl').write_bytes(b'')
identity.update(host=canonical(host),newProfile=True,observerOnly=True,omitted=completed)
identity['inputs']['surface.py']=h(root/'surface.py')
(out/'identity.json').write_text(json.dumps(identity,indent=2)+'\n')
run(['node','--check',out/'host.mjs'])
run(['node','--v8-pool-size=1',out/'host.mjs',out])
assert inventory(original)==before
assert subprocess.check_output(['node','play.mjs','--verify'],cwd=app,text=True).strip()=='OK 101 '+identity['web']
print('Checked original 876 and Web after independent surface session',before[0],flush=True)
