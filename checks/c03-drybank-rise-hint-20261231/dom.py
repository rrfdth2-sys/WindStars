"""Read only. Mount the existing DryBank field host and the game's unmodified water modules.
No character/tick/renderer. Only the test's isolated document receives DOM writes."""
from pathlib import Path
import hashlib,re,json,gzip,base64,os,sys,subprocess
here=Path(__file__).resolve().parent
A,B,kit,template,ev,out=[Path(s).resolve()for s in sys.argv[1:]]
assert __debug__ and not out.exists() and not out.is_relative_to(A) and not out.is_relative_to(B)
os.umask(0o077)
h=lambda b:hashlib.sha256(b).hexdigest()
hf=lambda p:h(p.read_bytes())
def tree(src):
 m=hashlib.sha256()
 files=sorted((f.relative_to(src).as_posix(),f)for k in src.iterdir()if k.name!='node_modules'for f in ([k]if k.is_file()else k.rglob('*'))if f.is_file())
 assert len(files)==876
 for n,f in files:m.update(n.encode()+b'\0'+f.read_bytes()+b'\0')
 return m.hexdigest()
sources=[A/'coach',B/'coach']
expected=['34267cc88a3c14bd32276e876be7d350b503556814c215638df50d0540e6d145','b3086ab6c10fe5ea023a94eb9ebd0266036d624c38b033d17b0dcc24f81594dc']
assert [tree(s)for s in sources]==expected
assert all(hf(s/'src/game.ts')=='1bc82bdbfecb980a264752cdf61193c5dca498317cc1cb0eb8e06956933f8fe5'for s in sources)
text=(template/'host.mjs').read_text()
canon=lambda s:h(re.sub(r'^  const base=\{"disk".+$','  const base=INPUTS;',s,flags=re.M).encode())
assert canon(text)=='7d1d9f827266cfafdca13219cc53336d45eb8caabd4f062f89363b2dfed88524'
inputs=dict(disk=kit/'inputs/field-habitat-v1/districts.json',flora=kit/'inputs/flora.json',web=A/'CloudBrook-Private/web')
assert hf(inputs['disk'])=='5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4'
assert hf(inputs['flora'])=='6dfcb5e33583a30bc7e730e3010c4a9a2188f3e94e620caf76ce272f26685b5c'
replacement='  const base='+json.dumps({k:str(v)for k,v in inputs.items()})+',{web,disk,flora}=base;browserAdapter(web);'
text,n=re.subn(r'^  const base=\{"disk".+$',lambda _:replacement,text,flags=re.M)
assert n==1
raw=gzip.decompress(base64.b64decode((ev/'web.jsonl.gz.b64.00').read_bytes()))
assert h(raw)=='b0426f9ca60acbfd6620e372824960d11d7c6b7f210f9fe2831a4b3ea0358403'
assert len(raw.splitlines())==191
frames=[x for x in map(json.loads,raw.splitlines())if x['kind']=='frame']
assert len(frames)==len(set(x['step'] for x in frames))==123
out.mkdir()
(out/'node_modules').symlink_to((B/'coach/node_modules').resolve(),target_is_directory=True)
for tag,s in zip('AB',sources):(out/(tag+'.ts')).write_bytes((s/'src/main.ts').read_bytes())
(out/'frames.json').write_text(json.dumps(frames))
i=text.index('const code=ts.transpileModule')
(out/'host.mjs').write_text(text[:i]+(here/'projection.js').read_text())
env={'HOME':str(out),'PATH':os.environ['PATH'],'LANG':'C.UTF-8','NODE_ENV':'production','GOMAXPROCS':'1','RAYON_NUM_THREADS':'1','UV_THREADPOOL_SIZE':'1','OMP_NUM_THREADS':'1'}
subprocess.run(['node','--v8-pool-size=1',out/'host.mjs',out],cwd=B/'coach',check=True,env=env,timeout=59)
assert [tree(s)for s in sources]==expected
