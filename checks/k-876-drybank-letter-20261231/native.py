"""Isolated two-process CPU check. The authorized archive supplies all game code, assets and locked dependencies."""
import sys,os,zipfile,json,tempfile,re,shutil,subprocess,hashlib
from pathlib import Path
assert __debug__
os.umask(0o077)
home=Path(__file__).resolve().parent
ref=home.parent/'k-876-drybank-20261231'
assert hashlib.sha256((ref/'rebuild.py').read_bytes()).hexdigest()=='4d0b02ee2690cca24dadeb1c7aa7613f1339b89288a0f26b8334a62e24eeeb9a'
sys.path.insert(0,str(ref))
from rebuild import sha,h,source,web,title,put,digest,read,enc,checkzip
pin=read(ref/'archive.json')
expected='45ecc5a4fc16d823e3a4f71c67a9f10356fd06cd56e97d6656484553a489b7ef'
def swap(s,b,a):
 assert s.count(b)==1,b
 return s.replace(b,a)
def player(adapter,target):
 s=adapter
 s=swap(s,'function browserAdapter(web){',(home/'storage.js').read_text()+'\nfunction browserAdapter(web){')
 s=swap(s,'globalThis.localStorage=new Memory();','globalThis.localStorage=new FileLocal();')
 s=swap(s,'assert(tour&&!seed&&localStorage.length===0&&sessionStorage.length===0);','assert(tour&&!seed&&fresh===(localStorage.length===0)&&sessionStorage.length===0);')
 s=swap(s,'const world=new (await mod("world/world")).WorldCore(scene,phys,house,collection,[],book.data,()=>{},()=>controls?.save());','const notes=[];const world=new (await mod("world/world")).WorldCore(scene,phys,house,collection,[],book.data,t=>notes.push(t),()=>controls?.save());')
 s=swap(s,'art,saveModule,wayfinding,labels:[],','art,saveModule,wayfinding,labels:notes,')
 s=swap(s,'assert(!book.data.position,"fresh start required");\n      copy.confirm(true,[],world.locate(game.p,book.data.position?.yaw??0));','assert(fresh===!book.data.position);')
 s=swap(s,'    const beforeArm=phys.world.colliders.len()','    controls.fromExistingSlot();\n    const beforeArm=phys.world.colliders.len()')
 s=swap(s,"assert(trip.fresh&&Math.hypot(game.p.x,game.p.z-115)<.02)","assert.equal(trip.fresh,fresh);if(fresh)assert(Math.hypot(game.p.x,game.p.z-115)<.02)")
 s=swap(s,"assert(stable(snapshot())&&trip.fresh&&io.open.length===1&&!io.found.length)","assert(stable(snapshot())&&trip.fresh===fresh&&io.open.length===1&&!io.found.length)")
 s=swap(s,"console.log('FRESH',","console.log('START',pass,")
 s=swap(s,'const report={ticks:0},inputs=[],pendingInput=[],messages=[]','const report={ticks:0},inputs=[],pendingInput=[],messages=[];atStep=()=>report.ticks')
 s=swap(s,"const control=k=>nodes.find(b=>b.parent===widget()&&b.dataset?.m02===k)","const control=k=>{const panel=widget();return nodes.find(b=>b.parent===panel&&b.dataset?.m02===k)}")
 s=swap(s,"// New game, real map menu, actual click handlers, no rail commands or direct warps.","// First launch or restart from normal saved progress.")
 s=s[:s.index('const catalogs={}')]+s[s.index('const say=(x,z,type)'):s.index('const smallWalk=')]+s[s.index('const settle=()=>'):s.index('const attempt=(kind,layer,key,x,z)=>')]+(home/'letter.js').read_text()+'\n'+s[s.index('const final={through:report.ticks'):]
 s,n=re.subn(r'^  const base=\{"disk".+$',lambda m:'  const base='+json.dumps(target)+',{web,disk,flora}=base;browserAdapter(web);',s,flags=re.M)
 assert n==1
 for v in ['game.warp(','game.p.copy(','game.p.set(','setTranslation(','setVelocity(','setEnabled(','setNextKinematic','isTrusted:true','shaft.request(','localStorage.setItem(','rail.board(','handle.board();','book.data.quests.push','book.data.items.push','world.collect(','use.action();use.action()','world.restore(','io.save()','game.press(']:
  assert v not in s,v
 return s
def startup(t,src):
 # Bring in the actual production restore branch. No coordinate or save override is accepted.
 main=(src/'src/main.ts').read_text()
 fragment=main[main.index('  if (book.data.position) {'):main.index('  if (trialStart && !book.data.position) {')]
 assert 'const pos = world.restore(book.data.position);' in fragment and 'if (copy) throw Error(' in fragment
 confirm=next(x for x in main.splitlines() if 'copy?.confirm(packs.writable,' in x)
 assert t.count('game.warp(')==1 and 'game.warp(dest.x,dest.y,dest.z,-yaw)' in t
 start='''  function fromExistingSlot(){
    let startNotice=""
    if(!copy||androidPreviewScope)throw Error('Expected the original full-world copy')
'''+fragment+confirm+'''
  }
'''
 patched=swap(t,' const tideFoot=()=>',start+' const tideFoot=()=>')
 patched=swap(patched,'  simulate,releaseControls,tideFoot,save,','  fromExistingSlot,simulate,releaseControls,tideFoot,save,')
 return patched,sha(fragment.encode()),sha(confirm.encode())
def canonical(s):return sha(re.sub(r'^  const base=\{"disk".+$','  const base=INPUTS;',s,flags=re.M).encode())
def main():
 archive,out=[Path(k).resolve()for k in sys.argv[1:]]
 assert h(archive)==pin['sha256']==expected and not out.exists()
 with tempfile.TemporaryDirectory(prefix='ws-hearth-')as tmp:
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
  kit=w/'template'
  template=kit/'host.mjs'
  assert h(template)=='35334c61974df66b70268cd32ac22f077dd8cda2bb16c82ff4ce9ecc48fe1059'
  assert h(kit/'bindings.ts')=='6947439fd1b1f4ea1d7ec42f60653956204ce943ef9751c9a719b1dffe0cc469'
  data=dict(disk=str(w/'base/inputs/field-habitat-v1/districts.json'),flora=str(w/'base/inputs/flora.json'),web=str(app/'web'))
  s=player(template.read_text(),data)
  t,restore,confirm=startup((kit/'bindings.ts').read_text(),src)
  info=dict(archive=expected,source=source,web=web,deps=deps,browser=False,productionMode=True,temporaryDirectory=True,
    scope='CPU host only, production input callbacks, disk-backed isolated localStorage adapter. No browser or audio.',
    template=h(template),bindings=h(kit/'bindings.ts'),host=canonical(s),bound=sha(t.encode()),restore=restore,confirm=confirm,
    files={name:h(home/name)for name in ['native.py','storage.js','letter.js']},runs=[],publicFiles=70,webFiles=101,playerFiles=120)
  out.mkdir(mode=0o700)
  def save():(out/'identity.json').write_bytes(enc(info))
  save()
  (src/'node_modules').symlink_to(w/'base/node_modules',target_is_directory=True)
  isolated=w/'isolated-local.json'
  assert not isolated.exists()
  def profile():return h(isolated)if isolated.exists()else None
  firstPid=None
  for stage in ('earn','restart'):
   run=w/stage;run.mkdir()
   (run/'node_modules').symlink_to(w/'base/node_modules',target_is_directory=True)
   (run/'bindings.ts').write_text(t)
   (run/'host.mjs').write_text(s)
   (run/'actions.jsonl').write_bytes(b'')
   subprocess.run(['node','--check',run/'host.mjs'],cwd=src,env=env,check=True)
   start=profile()
   if stage=='restart':assert start==info['runs'][0]['endProfile']
   proof=dict(stage=stage,startProfile=start,code=None,verified=False)
   info['runs'].append(proof)
   save()
   try:
    with subprocess.Popen(['node','--v8-pool-size=1',run/'host.mjs',run,stage],cwd=src,env=env)as process:
     if firstPid is None:firstPid=process.pid
     else:
      assert firstPid!=process.pid
      info['differentProcesses']=True
     try:proof['code']=process.wait(timeout=153)
     except subprocess.TimeoutExpired:
      process.kill();process.wait();raise
    assert proof['code']==0,stage
    check()
    end=read(run/'end.json')
    assert end['source']==source and end['count']==int(stage=='earn') and end['live'] and end['through']==end['solves'] and end['hash']==h(run/'steps.jsonl')
    assert not (run/'actions.jsonl').read_bytes()
    stores=(run/'stores.jsonl').read_text().splitlines()
    stamp=lambda x:x and x['sha256']
    assert stamp(json.loads(stores[0])['file'])==start and stamp(json.loads(stores[-1])['file'])==profile()
    proof.update(verified=True,through=end['through'],steps=end['hash'],endProfile=profile())
   finally:
    scanned=out/stage
    scanned.mkdir()
    for name in ['start.json','end.json','steps.jsonl','orders.jsonl','changes.jsonl','gestures.jsonl','stores.jsonl','journal.jsonl']:
     if(run/name).is_file():shutil.copyfile(run/name,scanned/name)
    save()
  assert h(archive)==expected and all(h(w/k)==v for k,v in raw.items()if k.startswith('base/node_modules/'))
  assert all(h(app/k)==v for k,v in inv['player'].items())
  info.update(unchanged=True,total=sum(r['through'] for r in info['runs']))
  save()
 print('TWO PROCESSES COMPLETE',info['total'],flush=True)
if __name__=='__main__':main()
