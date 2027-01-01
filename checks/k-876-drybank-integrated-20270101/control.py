"""Native CPU control sample adapted from 692fa1d dock.py. No rendered or trusted touch claim."""
from pathlib import Path
import os,sys,re,hashlib,subprocess,json,zipfile,io,shutil
if not __debug__:raise SystemExit('enable assertions')
os.umask(0o077)
home=Path(__file__).resolve().parent
def sha(data):return hashlib.sha256(data).hexdigest()
def h(p):return sha(p.read_bytes())
def read(p):return json.loads(p.read_bytes())
def digest(src):
 g=hashlib.sha256();n=0
 for k in sorted(p.relative_to(src).as_posix()for p in src.rglob('*')if p.is_file()and 'node_modules'not in p.parts):
  g.update(k.encode()+b'\0'+(src/k).read_bytes()+b'\0');n+=1
 assert n==876,n
 return g.hexdigest()
def driver(text,target):
 # Retain the existing CPU host, physics, adapter, real menus and controls.
 # Replace the walk-only batch restriction with stopped-vehicle invariants for this separate run.
 before='assert(a.hp>0&&!a.mounted&&!a.calling&&!a.busy&&!a.flight&&!a.glide)'
 guard='assert(a.hp===100&&a.v===0&&!a.calling&&!a.flight&&!a.glide&&(!a.mounted||(!a.cap&&a.busy)))'
 assert text.count(before)==1
 s=text.replace(before,guard)
 s=s.replace('// New game, real map menu, actual click handlers, no rail commands or direct warps.','// New game at a stopped vehicle. No direct warps.')
 slow="const control=k=>nodes.find(b=>b.parent===widget()&&b.dataset?.m02===k)"
 fast="const control=k=>{const panel=widget();return nodes.find(b=>b.parent===panel&&b.dataset?.m02===k)}"
 assert s.count(slow)==1
 s=s.replace(slow,fast)
 s=s[:s.index('const catalogs={}')]+s[s.index('const say=(x,z,type)'):]
 s=s[:s.index('const attempt=(kind,layer,key,x,z)=>')]+(home/'control.js').read_text()+'\n'+s[s.index('const final={through:report.ticks'):]
 s,n=re.subn(r'^  const base=\{"disk".+$',lambda m:'  const base='+json.dumps(target)+',{web,disk,flora}=base;browserAdapter(web);',s,flags=re.M)
 assert n==1
 assert all(v not in s for v in ['game.warp(','game.p.copy(','game.p.set(','setTranslation(','setVelocity(','setEnabled(','setNextKinematic','isTrusted:true','shaft.request(','localStorage.setItem(','rail.board(','handle.board();'])
 return s
def canonical(s):return sha(re.sub(r'^  const base=\{"disk".+$','  const base=INPUTS;',s,flags=re.M).encode())

dry,archive,rebuild,run=[Path(k).resolve()for k in sys.argv[1:]]
assert not run.exists()
build=read(home/'build.json');source=read(home/'source.json')
assert h(dry)==source['inputs']['dry']
kit=archive/'kit';src=rebuild/'source/coach';app=rebuild/'WindStars-DryBank-Complete-P1-20270101'
assert src.joinpath('node_modules').resolve()==(rebuild/'node_modules')
assert digest(src)==source['source']==build['source']
assert h(rebuild/'source/flags.json')==source['originalFlags']
assert h(app/'play.mjs')==read(home/'launcher.json')['launcher']
with zipfile.ZipFile(dry)as z:
 inner=z.read(next(k for k in z.namelist()if k.endswith('/Recovery/DryBank-Inputs.zip')))
 assert sha(inner)==source['inputs']['inner']
 with zipfile.ZipFile(io.BytesIO(inner))as k:
  control=k.read('template/host.mjs');bindings=k.read('template/bindings.ts')
assert sha(control)=='35334c61974df66b70268cd32ac22f077dd8cda2bb16c82ff4ce9ecc48fe1059'
assert sha(bindings)=='6947439fd1b1f4ea1d7ec42f60653956204ce943ef9751c9a719b1dffe0cc469'
data=dict(disk=str(kit/'inputs/field-habitat-v1/districts.json'),flora=str(kit/'inputs/flora.json'),web=str(app/'web'))
s=driver(control.decode(),data)
assert s.count("source:'"+source['base']+"'")==1
s=s.replace("source:'"+source['base']+"'","source:'"+source['source']+"'")
run.mkdir(mode=0o700)
(run/'node_modules').symlink_to(rebuild/'node_modules',target_is_directory=True)
(run/'bindings.ts').write_bytes(bindings)
(run/'host.mjs').write_text(s)
(run/'actions.jsonl').write_bytes(b'')
env=dict(PATH=os.environ['PATH'],HOME=str(run),TMPDIR=str(run),LANG='C.UTF-8',GOMAXPROCS='1',RAYON_NUM_THREADS='1',UV_THREADPOOL_SIZE='1',NODE_ENV='production',OMP_NUM_THREADS='1',OPENBLAS_NUM_THREADS='1')
def check():
 assert digest(src)==source['source']
 assert subprocess.check_output(['node','play.mjs','--verify'],cwd=app,env=env,text=True).strip()=='OK 101 '+build['manifest']
check()
subprocess.run(['node','--check',run/'host.mjs'],cwd=src,env=env,check=True)
info=dict(source=source['source'],web=build['manifest'],template=sha(control),bindings=sha(bindings),commands=h(home/'control.js'),host=canonical(s),program=h(home/'control.py'),browser=False,empty=True,stepsVerified=False)
def identity():(run/'identity.json').write_text(json.dumps(info,indent=1)+'\n')
identity()
subprocess.run(['node','--v8-pool-size=1',run/'host.mjs',run],cwd=src,env=env,check=True,timeout=155)
check()
end=read(run/'end.json')
assert end['source']==info['source'] and end['count']==3 and end['live'] and end['through']==end['solves'] and end['hash']==h(run/'steps.jsonl')
assert not (run/'actions.jsonl').read_bytes()
info.update(stepsVerified=True,solves=end['solves'],stepsSHA=end['hash'])
identity()
print('CPU verified',info['solves'],info['stepsSHA'])
