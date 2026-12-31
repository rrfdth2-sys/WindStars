"""39 new menu buttons on the exact dry-bank candidate, one new CPU process.
Arguments: fixed source, private 610-step host template, Four inputs, fixed launcher dir, NEW output.
Only the controller program and its TS bindings are needed. No player state is loaded."""
from pathlib import Path
import hashlib,sys,os,json,subprocess,shutil,re
assert __debug__
os.umask(0o077)
root=Path(__file__).resolve().parent
prev=root.parent/'k-876-regions-20261231'
src,template,assets,app,out=[Path(z).resolve()for z in sys.argv[1:]]
assert not out.exists() and not any(out.is_relative_to(k)for k in [src,template,assets,app])
sha=lambda b:hashlib.sha256(b).hexdigest()
h=lambda p:sha(p.read_bytes())
read=lambda p:json.loads(p.read_bytes())
def inventory(t):
 items=sorted((p.relative_to(t).as_posix(),p)for k in t.iterdir() if k.name!='node_modules'for p in ([k] if k.is_file() else k.rglob('*'))if p.is_file())
 assert len(items)==876 and not any(p.is_symlink()for _,p in items)
 d=hashlib.sha256()
 for name,p in items:d.update(name.encode()+b'\0'+p.read_bytes()+b'\0')
 return d.hexdigest()
assert h(prev/'SHA256SUMS')=='de1be8005e01cfc6ff1ffb8ef5333328ff7067e80d363db0ff10ac0a5333441e'
for row in (prev/'SHA256SUMS').read_text().splitlines():
 hv,k=row.split('  ',1);assert h(prev/k)==hv,k
p=read(prev/'candidate/identity.json')
b=read(prev/'candidate/build.json')
earlier=read(prev/'candidate.json')
web=read(prev/'dive-web.json')
assert earlier['source']==web['source']==p['source']==b['source']==inventory(src)=='34267cc88a3c14bd32276e876be7d350b503556814c215638df50d0540e6d145'
assert b['manifest']==web['manifest']=='574e2a40605c3647f4a923c9104b78c85f83a2d3c0a764126ae6c4fca6fe28ee'
assert p['postFile']==h(src/p['change']) and p['patch']==h(prev/'dive.patch')
assert earlier['through']==610 and p['typecheck'] and p['reversedExactly']
assert h(app/'play.mjs')==b['isolatedLauncher'] and h(app/'Play-High.cmd')==b['cmd']
def check():
 assert subprocess.check_output(['node','play.mjs','--verify'],cwd=app,text=True).strip()=='OK 101 '+b['manifest']
 assert inventory(src)==p['source']
check()
skip=[r['id']for r in earlier['byPoint']if r['kind']=='marker' and r['status']=='PASS']
assert len(set(skip))==len(skip)==5
assert [a['id']for a in web['spots']]==skip[:2]
host=(template/'host.mjs').read_text()
canon=lambda s:sha(re.sub(r'^  const base=\{"disk".+$','  const base=INPUTS;',s,flags=re.M).encode())
assert canon(host)==p['host'] and h(template/'bindings.ts')==p['bindings']
data=dict(disk=assets/'field-habitat-v1/districts.json',flora=assets/'flora.json',web=app/'web')
assert [h(data[key])for key in ('disk','flora')]==['5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4','6dfcb5e33583a30bc7e730e3010c4a9a2188f3e94e620caf76ce272f26685b5c']
base='  const base='+json.dumps({k:str(v)for k,v in data.items()})+',{web,disk,flora}=base;browserAdapter(web);'
assert next(x for x in host.splitlines()if x.startswith('  const base={"disk"')).endswith('},{web,disk,flora}=base;browserAdapter(web);')
host,n=re.subn(r'^  const base=\{"disk".+$',lambda m:base,host,flags=re.M)
assert n==1 and canon(host)==p['host']
a=host.index("attempt('danger','L-2','no-tunnel'")
z=host.index('const final={through:report.ticks',a)
# One additional no-floor case before and one after the inter-layer visits.
host=host[:a]+"""const completed=new Set("""+json.dumps(skip)+""")
const pending=[]
for(const layer of ['L+2','L+1','L-1','L-2','L0']){
 for(const btn of catalogs[layer].buttons)if(!completed.has(btn.id))pending.push([layer,btn.id])
}
assert.equal(pending.length,39)
assert.equal(new Set(pending.map(x=>x[1])).size,39)
attempt('danger','L+2','no-sky-floor',0,115)
for(const [layer,k]of pending)attempt('marker',layer,k)
attempt('danger','L-2','unexcavated',-65.8,-120.8)
"""+host[z:]
# Only the observer's repeated widget query is hoisted. Same optimization as the prior L0 scan.
old="const control=k=>nodes.find(b=>b.parent===widget()&&b.dataset?.m02===k)"
new="const control=k=>{const panel=widget();return nodes.find(b=>b.parent===panel&&b.dataset?.m02===k)}"
assert host.count(old)==1
host=host.replace(old,new)
assert not any(t in host for t in ['game.warp(','game.p.copy(','game.p.set(','setTranslation(','setVelocity(','setEnabled(','setNextKinematic','isTrusted:true','shaft.request(','localStorage.setItem('])
out.mkdir(mode=0o700)
(out/'node_modules').symlink_to((src/'node_modules').resolve(strict=True),target_is_directory=True)
(out/'host.mjs').write_text(host)
shutil.copyfile(template/'bindings.ts',out/'bindings.ts')
(out/'actions.jsonl').write_bytes(b'')
meta=dict(source=p['source'],web=b['manifest'],launcher=b['isolatedLauncher'],inputs={k:h(v)for k,v in data.items()if k!='web'},sourceCount=876,patch=p['patch'],
 prep=h(root/'extra39.py'),host=canon(host),oldHost=p['host'],bindings=p['bindings'],skipped=skip,priorCheck=h(prev/'SHA256SUMS'),newProfile=True,high=True,webPreflight=True,scope='Node CPU, no real browser, no injected business state')
(out/'identity.json').write_text(json.dumps(meta,indent=2)+'\n')
env=dict(HOME=str(out),LANG='C.UTF-8',GOMAXPROCS='1',RAYON_NUM_THREADS='1',UV_THREADPOOL_SIZE='1',NODE_ENV='production',PATH=os.environ['PATH'],OMP_NUM_THREADS='1',OPENBLAS_NUM_THREADS='1')
print('PREPARED',p['source'],b['manifest'],flush=True)
subprocess.run(['node','--check',out/'host.mjs'],cwd=src,env=env,check=True)
subprocess.run(['node','--v8-pool-size=1',out/'host.mjs',out],cwd=src,env=env,check=True)
check()
end=read(out/'end.json')
assert end['source']==p['source'] and end['hash']==h(out/'steps.jsonl') and end['count']==41
assert not (out/'actions.jsonl').read_bytes()
print('RECHECKED',p['source'],b['manifest'],end['through'],end['hash'],flush=True)
