"""An independent seat interlock check. Read only the authorized private delivery, no source checkout needed.
Usage: python3 -Bu dock.py DOWNLOADED_ZIP EMPTY_OUTPUT
"""
import sys,os,zipfile,json,tempfile,re,shutil,subprocess
from pathlib import Path
from rebuild import sha,h,source,web,title,put,digest,read,enc,checkzip
assert __debug__
os.umask(0o077)
home=Path(__file__).resolve().parent
pin=read(home/'archive.json')
expected='45ecc5a4fc16d823e3a4f71c67a9f10356fd06cd56e97d6656484553a489b7ef'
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
 s=s[:s.index('const attempt=(kind,layer,key,x,z)=>')]+(home/'dock.js').read_text()+'\n'+s[s.index('const final={through:report.ticks'):]
 s,n=re.subn(r'^  const base=\{"disk".+$',lambda m:'  const base='+json.dumps(target)+',{web,disk,flora}=base;browserAdapter(web);',s,flags=re.M)
 assert n==1
 assert all(v not in s for v in ['game.warp(','game.p.copy(','game.p.set(','setTranslation(','setVelocity(','setEnabled(','setNextKinematic','isTrusted:true','shaft.request(','localStorage.setItem(','rail.board(','handle.board();'])
 return s
def canonical(s):return sha(re.sub(r'^  const base=\{"disk".+$','  const base=INPUTS;',s,flags=re.M).encode())
def main():
 archive,out=[Path(k).resolve()for k in sys.argv[1:]]
 assert h(archive)==pin['sha256']==expected and not out.exists()
 with tempfile.TemporaryDirectory(prefix='ws-dock-')as tmp:
  w=Path(tmp)
  assert shutil.disk_usage(w).free>640*1024**2 and not os.statvfs(w).f_flag&os.ST_NOEXEC
  app=w/title
  with zipfile.ZipFile(archive)as z:
   checkzip(z,z.namelist())
   for n in z.namelist():put(w,n,z.read(n))
  assert h(app/'Recovery/inventory.json')==pin['archiveManifest']
  inv=read(app/'Recovery/inventory.json')
  assert len(inv['player'])==120 and all(h(app/k)==v for k,v in inv['player'].items())
  with zipfile.ZipFile(app/'Recovery/DryBank-Inputs.zip') as z:
   for k in inv['kit']:
    if k.startswith(('candidate/coach/','template/'))or k=='original/index.json':
     data=z.read(k);assert sha(data)==inv['kit'][k];put(w,k,data)
  raw=read(w/'original/index.json')['inner']
  with zipfile.ZipFile(app/'Recovery/Offline-Inputs.zip') as z:
   deps=0
   for k,hv in raw.items():
    dep=k.startswith('base/node_modules/')
    if not dep and k not in ('base/inputs/field-habitat-v1/districts.json','base/inputs/flora.json'):continue
    data=z.read(k);assert sha(data)==hv;put(w,k,data)
    if k.endswith('/bin/esbuild'):(w/k).chmod(0o700)
    deps+=int(dep)
  assert deps==3234
  src=w/'candidate/coach'
  assert digest(src)==pin['source']==source
  env=dict(PATH=os.environ['PATH'],HOME=tmp,TMPDIR=tmp,LANG='C.UTF-8',GOMAXPROCS='1',RAYON_NUM_THREADS='1',UV_THREADPOOL_SIZE='1',NODE_ENV='production',OMP_NUM_THREADS='1',OPENBLAS_NUM_THREADS='1')
  def check():
   assert subprocess.check_output(['node','play.mjs','--verify'],cwd=app,env=env,text=True).strip()=='OK 101 '+web
   assert digest(src)==source
  check()
  run=w/'control';run.mkdir()
  for d in [src,run]:(d/'node_modules').symlink_to(w/'base/node_modules',target_is_directory=True)
  data=dict(disk=str(w/'base/inputs/field-habitat-v1/districts.json'),flora=str(w/'base/inputs/flora.json'),web=str(app/'web'))
  template=w/'template/host.mjs'
  assert h(template)=='35334c61974df66b70268cd32ac22f077dd8cda2bb16c82ff4ce9ecc48fe1059'
  s=driver(template.read_text(),data)
  shutil.copyfile(w/'template/bindings.ts',run/'bindings.ts')
  (run/'host.mjs').write_text(s)
  (run/'actions.jsonl').write_bytes(b'')
  subprocess.run(['node','--check',run/'host.mjs'],cwd=src,env=env,check=True)
  out.mkdir(mode=0o700)
  info=dict(archive=expected,source=source,web=web,deps=deps,physics='production CPU only',template=h(template),bindings=h(run/'bindings.ts'),host=canonical(s),commands=h(home/'dock.js'),program=h(home/'dock.py'),browser=False,empty=True,stepsVerified=False)
  (out/'identity.json').write_bytes(enc(info))
  try:
   subprocess.run(['node','--v8-pool-size=1',run/'host.mjs',run],cwd=src,env=env,check=True,timeout=148)
   check()
   end=read(run/'end.json')
   assert end['source']==source and end['count']==3 and end['live'] and end['through']==end['solves'] and end['hash']==h(run/'steps.jsonl')
   assert not (run/'actions.jsonl').read_bytes()
   assert h(archive)==expected and all(h(w/k)==v for k,v in raw.items()if k.startswith('base/node_modules/'))
   info['stepsVerified']=True
   (out/'identity.json').write_bytes(enc(info))
  finally:
   for name in ['start.json','end.json','steps.jsonl','guard.jsonl','changes.jsonl','gestures.jsonl']:
    if (run/name).is_file():shutil.copyfile(run/name,out/name)
if __name__=='__main__':main()
