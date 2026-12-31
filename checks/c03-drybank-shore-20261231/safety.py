"""One L0 unmarked water target, no telemetry injection and no trusted-event override.
Uses the established DryBank confirmation callback adapter. No screen coordinate claims."""
from pathlib import Path
import os,sys,hashlib,json,subprocess,shutil,re
assert __debug__
os.umask(0o077)
script=Path(__file__).resolve().parent
a,adapter,kit,work=[Path(s).resolve()for s in sys.argv[1:]]
src=a/'coach';out=work/'dry-check'
h=lambda b:hashlib.sha256(b).hexdigest()
hf=lambda p:h(p.read_bytes())
def tree():
 files=sorted((f.relative_to(src).as_posix(),f)for k in src.iterdir()if k.name!='node_modules'for f in ([k]if k.is_file()else k.rglob('*'))if f.is_file())
 assert len(files)==876
 d=hashlib.sha256()
 for n,f in files:d.update(n.encode()+b'\0'+f.read_bytes()+b'\0')
 return d.hexdigest()
assert tree()=='34267cc88a3c14bd32276e876be7d350b503556814c215638df50d0540e6d145'
text=(adapter/'host.mjs').read_text()
canon=lambda s:h(re.sub(r'^  const base=\{"disk".+$','  const base=INPUTS;',s,flags=re.M).encode())
assert canon(text)=='7d1d9f827266cfafdca13219cc53336d45eb8caabd4f062f89363b2dfed88524'
assert hf(adapter/'bindings.ts')=='6947439fd1b1f4ea1d7ec42f60653956204ce943ef9751c9a719b1dffe0cc469'
inputs=dict(disk=kit/'inputs/field-habitat-v1/districts.json',flora=kit/'inputs/flora.json',web=a/'CloudBrook-Private/web')
assert hf(inputs['disk'])=='5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4'
assert hf(inputs['flora'])=='6dfcb5e33583a30bc7e730e3010c4a9a2188f3e94e620caf76ce272f26685b5c'
assert hf(inputs['web']/'liora.glb')=='cc2b0e4f5699d6973fbde738722dda8aba452e8c2ccc44f9082b25e010363826'
assert not out.exists() and not out.is_relative_to(a)
out.mkdir()
(out/'node_modules').symlink_to((src/'node_modules').resolve(),target_is_directory=True)
shutil.copyfile(adapter/'bindings.ts',out/'bindings.ts')
(out/'actions.jsonl').write_bytes(b'')
for key in ('walk','lake3'):
 raw=(work/key/'raw.jsonl').read_bytes()
 assert h(raw)==json.loads((work/key/'native.json').read_bytes())['hash']
 rows=list(map(json.loads,raw.splitlines()))
 depth={r[1]:r[8]for r in rows if r[0]=='medium'}
 pts=[[r[1],*r[8:11],depth[r[1]]]for r in rows if r[0]=='frame']
 (out/(key+'.points.json')).write_text(json.dumps(pts))
replacement='  const base='+json.dumps({k:str(v)for k,v in inputs.items()})+',{web,disk,flora}=base;browserAdapter(web);'
text,n=re.subn(r'^  const base=\{"disk".+$',lambda _:replacement,text,flags=re.M)
assert n==1
# Only the L0 list and one unsafe confirmation. No 44 point rerun.
i=text.index('const catalogs={}')
j=text.index('const say=(x,z,type)=>',i)
text=text[:i]+'const catalogs={}\n'+text[j:]
i=text.index("attempt('danger','L-2','no-tunnel'")
j=text.index('const final={through:report.ticks',i)
text=text[:i]+(script/'lake-check.js').read_text()+'\n'+text[j:]
assert text.count("attempt('danger'")==1 and "attempt('marker'" not in text
(out/'host.mjs').write_text(text)
env={'HOME':str(out),'LANG':'C.UTF-8','GOMAXPROCS':'1','RAYON_NUM_THREADS':'1','UV_THREADPOOL_SIZE':'1','NODE_ENV':'production','PATH':os.environ['PATH'],'OMP_NUM_THREADS':'1','OPENBLAS_NUM_THREADS':'1'}
subprocess.run(['node','--check',out/'host.mjs'],cwd=src,check=True,env=env)
subprocess.run(['node','--v8-pool-size=1',out/'host.mjs',out],cwd=src,check=True,env=env,timeout=128)
proof=dict(source=tree(),host=canon(text),bindings=hf(out/'bindings.ts'),points=hf(script/'lake-check.js'),assets=hf(inputs['web']/'liora.glb'))
assert proof['source']=='34267cc88a3c14bd32276e876be7d350b503556814c215638df50d0540e6d145'
(out/'identity.json').write_text(json.dumps(proof,indent=1)+'\n')
print('ONE L0 menu response and post-input recorded. Original 876 hashes unchanged.')
