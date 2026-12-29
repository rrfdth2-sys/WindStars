"""Pin the original private Mirror K tree and reuse the existing native Tide host for 48+12 steps."""
import hashlib,json,os,re,subprocess,sys
from pathlib import Path
assert __debug__
here=Path(__file__).resolve().parent
unit,web,old,capture,out=[Path(x).resolve() for x in sys.argv[1:]]
root=unit/'source/coach'
sha=lambda b:hashlib.sha256(b).hexdigest()
pin=lambda p:sha(p.read_bytes())
load=lambda p:json.loads(p.read_bytes())
def once(s,x,y):
 assert s.count(x)==1,x
 return s.replace(x,y,1)
def paths(base):
 return sorted(p.relative_to(base).as_posix() for top in base.iterdir() if top.name!='node_modules'
    for p in (top.rglob('*') if top.is_dir() else [top]) if p.is_file())
def tree():
 h=hashlib.sha256()
 names=paths(root)
 for k in names:
  p=root/k
  assert not p.is_symlink()
  h.update(k.encode()+b'\0'+p.read_bytes()+b'\0')
 return len(names),h.hexdigest()
assert not out.exists() and not out.is_relative_to(root) and not out.is_relative_to(web)
m=load(capture/'meter.json')
assert tree()==(860,m['sourceTree']) and m['sourceTree']=='976698ee878ac633fc8e02181678453b0cebbad7e6c75cb89012be0c817679d3'
for base,files in [(root,m['pinnedFiles']),(web,m['pinnedWeb'])]:
 for k,v in files.items():assert pin(base/k)==v,k
manifest=[dict(name=k,bytes=(web/k).stat().st_size,sha256=pin(web/k)) for k in paths(web)]
assert len(manifest)==101 and sha(json.dumps(manifest,separators=(',',':'),ensure_ascii=False).encode())==m['manifest']
assert pin(unit/'source/flags.json')==m['unchangedFlags'] and pin(unit/'build/observed.json')=='1a320b76c2e28127291b2d54c781a04264b173f20fee19446d3a8c51f1907543'
flags=load(unit/'build/observed.json')['effective']
assert flags['VITE_WS_PRIVATE_P0_TIDE_127K']==flags['VITE_WS_PRIVATE_P0_RAIL_127']=='1' and flags.get('VITE_WS_PRIVATE_SHAFT_QUERY_WITNESS')!='1'
es=root/'node_modules/@dimforge/rapier3d-compat/rapier.es.js'
assert pin(es)=='e0f7783dae9d3d175ec62c0cafdad84261d8c64c5f7da6ae5b24e858cf9ab759'
assert load(es.parent/'package.json')['version']=='0.17.3'
inp=[old/x for x in ['input.json','seed.json','inputs/field-habitat-v1/districts.json','inputs/flora.json']]
assert list(map(pin,inp))==['490c5db22ec7ac2588ca9def9423b325d71fcd6d05c278e2fe74b3f579d719a6','c64ae69d60628d943c991247f6f513e050419756c9abcebb6309933e3f856ed0','5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4','6dfcb5e33583a30bc7e730e3010c4a9a2188f3e94e620caf76ce272f26685b5c']
body=(old/'nA-tide6/host.mjs').read_text()
body=re.sub(r'const base=\{".+?\},\{web,disk','const base=INPUTS,{web,disk',body)
assert sha(body.encode())=='7221d46c3dc6fcca93e0bd5b24a8e816a8883050056b61f33918ba730c02c4f0'
assert 'const flags='+json.dumps(flags)+';' in body
body=once(body,'const base=INPUTS','const base='+json.dumps(dict(disk=str(inp[2]),flora=str(inp[3]),web=str(web))))
body=once(body,'function measureNative(w){',(here/'observe.mjs').read_text()+'\nfunction measureNative(w){')
body=once(body," advance(48);mark('ready')"," const probe=observeK(w,canvas)\n advance(48);mark('ready')")
body=once(body,'     tick(++n)','     probe.start(n+1);tick(++n);probe.stop()')
body=once(body,"phase='call';press('call');advance(24)","phase='call';probe.start('call');press('call');probe.stop();advance(12)")
body=body[:body.index("   phase='approach'")]+" }\n"+body[body.index(' const result={which,marks,actions'):]
body=once(body,'const result={which,marks,actions','const result={trace:probe.read(),which,marks,actions')
out.mkdir()
(out/'node_modules').symlink_to(root/'node_modules')
(out/'host.mjs').write_text(body)
env=dict(HOME=str(out),PATH=os.environ['PATH'],LANG='C.UTF-8',NODE_ENV='production',GOMAXPROCS='1',UV_THREADPOOL_SIZE='1',RAYON_NUM_THREADS='1',OMP_NUM_THREADS='1',OPENBLAS_NUM_THREADS='1')
with (out/'native.log').open('w') as log:
 subprocess.run(['node','--v8-pool-size=1',out/'host.mjs',out,'tide',*inp[:2]],cwd=root,env=env,stdout=log,stderr=subprocess.STDOUT,check=True,timeout=110)
res=load(out/'samples.json')
assert res['n']==60 and res['actions']==[[48,'call']] and tree()==(860,m['sourceTree'])
print('OK',res['n'],res['course'],len(res['trace']['rows']))
