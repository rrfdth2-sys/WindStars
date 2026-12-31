"""Two isolated CPU processes. No path argument for saves or profiles. Only real game writes create progress."""
from pathlib import Path
import sys,os,json,shutil,hashlib,tempfile,zipfile,subprocess,io,re,lzma
if not __debug__:raise RuntimeError('use Python with assertions')
os.umask(0o077)
base=Path(__file__).resolve().parent
prev,observed,oldzip,dry,logs,ref=map(lambda p:Path(p).resolve(),sys.argv[1:])
def hashfile(f):
 with f.open('rb')as z:return hashlib.file_digest(z,'sha256').hexdigest()
pins={'native.py':'6ce82a817da9565bd4e05e3ff5e462f2e37be50d0f2cece96906b5d0dc04c8e8','letter.js':'b90b83d0b8998951ee913060ab8710c8ec49bd8de9404d6d625633487f98a4e3','storage.js':'19b6347753562187d6b27df8cd5bfa59ae8a05008b8d0c1152c746c14b7965d7'}
assert all(hashfile(ref/k)==v for k,v in pins.items())
sys.path.insert(0,str(ref))
from native import source,web,sha,h,enc,read,digest,put,swap,player,startup,canonical,pin,expected
src0='3a2fafd34ad403a461a095772144d1142f2a98225306765c323f5598e2dbc024'
web0='029368e6c0c4ef63d3b366165e71f172850523d2460c030b5e493103d23f4917'
zip0='1d6fde17a1ba0fdc0a0bb7ec488e6a45bec30a99295a799feef1d3eef8443334'
orig='b2997732e85a4262860b20f54244222073d1f97d52fcbb3eb4178c9ba604e091'
def historical(tree):
 names=sorted((p.relative_to(tree).as_posix(),p)for p in tree.rglob('*')if p.is_file() and 'node_modules'not in p.parts)
 assert len(names)==870
 return sha(b''.join(n.encode()+b'\0'+p.read_bytes()+b'\0'for n,p in names))
assert h(oldzip)==zip0 and h(dry)==expected and historical(prev)==src0 and not logs.exists()
assert h(observed)=='93ffd64a18bb4acece1d0fad05c87780ea06636131bd0db242c9667d2330bcb2'
obs=read(observed)
assert obs['mode']=='B' and len(obs['effective'])==57
logs.mkdir(mode=0o700)
meta={'browser':False,'mode':'Two Node production-module processes. Headless input callbacks and real fixed-step physics. No user profile, WebGL, package migration, or mobile bridge.','adapter':pins,'launch':{},'runs':[]}
def write_meta():(logs/'identity.json').write_bytes(enc(meta))
def fingerprint(q):
 return sha(json.dumps([dict(name=n,bytes=len(v),sha256=sha(v))for n,v in sorted(q.items())],separators=(',',':'),ensure_ascii=False).encode())
def readsrc(d):
 return {f.relative_to(d).as_posix():f.read_bytes() for f in d.rglob('*') if f.is_file() and 'node_modules' not in f.parts}
def load_archive(app,archive,label,expectedWeb,profile,hashLauncher):
 z=zipfile.ZipFile(archive)
 head,={k.split('/')[0]for k in z.namelist()}
 player={n[len(head)+1:]:z.read(n)for n in z.namelist()if n.startswith((head+'/web/',head+'/runtime/'))or n in [head+'/Play-High.cmd',head+'/play.mjs']}
 assert len(player)==120
 for n,b in player.items():put(app,n,b)
 pack={n[4:]:b for n,b in player.items()if n.startswith('web/')}
 fixed={n:b for n,b in pack.items()if n!='index.html'and not n.startswith('assets/')}
 assert len(pack)==101 and fingerprint(pack)==expectedWeb and len(fixed)==70 and fingerprint(fixed)==orig
 launch=player['play.mjs'].decode()
 assert sha(launch.encode())==hashLauncher and profile in launch
 assert "https://appassets.androidplatform.net/index.html" in launch
 assert "url.pathname==='/__windstars_installed_build.json')return route.fulfill({status:204})" in launch
 assert 'X-WindStars-Save' not in launch and "page.on('download'"not in launch
 html=pack['index.html'].decode()
 assert all('id="'+v+'"'in html for v in ['exportSave','importSave','saveFile'])
 main,=[b for n,b in pack.items() if n.startswith('assets/index-') and n.endswith('.js') and b'windstars.save.2'in b]
 assert all(v.encode() in main for v in ['windstars.mirror-perf.127k.','windstars.u01-g-m02-unified-copy-v2.','wind-stars-v1','importSave','exportSave','X-WindStars-Save','恢复并重启','当前窗口没有可用的存档导出通道'])
 assert subprocess.check_output(['node','play.mjs','--verify'],cwd=app,env=env,text=True).strip()=='OK 101 '+expectedWeb
 meta['launch'][label]=dict(zip=h(archive),profile=profile,web=expectedWeb,art=orig,launcher=hashLauncher,cli=True,compiledEntry=sha(main),fileCount=len(player),webCount=len(pack),offeredImport=True,saveReceiptHeader=False)
 return z,head
def common(code,start,end):
 return code[code.index(start):code.index(end,code.index(start))]
with tempfile.TemporaryDirectory(prefix='wsrc-')as temp:
 w=Path(temp)
 env=dict(PATH=os.environ['PATH'],HOME=temp,TMPDIR=temp,LANG='C.UTF-8',GOMAXPROCS='1',RAYON_NUM_THREADS='1',UV_THREADPOOL_SIZE='1',NODE_ENV='production',OMP_NUM_THREADS='1',OPENBLAS_NUM_THREADS='1')
 appA=w/'oldWeb';appB=w/'dryWeb'
 z0,_=load_archive(appA,oldzip,'seat',web0,'R8-63-127K-Mirror-Seat-20261231','a368ee16b4a75e511a948d7084efe49a5e6072cd146342893955da7eb598241f')
 z,head=load_archive(appB,dry,'drybank',web,'R8-63-127K-CloudBrook-Dive-QA-Only','24ac29280b68077f01d4e621daecaa17e1d00527f40514b65349ecbab313cb50')
 raw=z.read(head+'/Recovery/inventory.json')
 assert sha(raw)==pin['archiveManifest']
 inv=json.loads(raw)
 assert inv['source']==source and all(h(appB/k)==v for k,v in inv['player'].items())
 with zipfile.ZipFile(io.BytesIO(z.read(head+'/Recovery/DryBank-Inputs.zip')))as kit:
  for n,v in inv['kit'].items():
   if n.startswith(('candidate/coach/','template/'))or n in ['original/index.json','candidate/flags.json','expected/production.json']:
    b=kit.read(n);assert sha(b)==v;put(w,n,b)
 new=w/'candidate/coach'
 treeA=readsrc(prev);treeB=readsrc(new)
 assert len(treeA)==870 and len(treeB)==876 and digest(new)==source
 changed=sorted(n for n in set(treeA)|set(treeB)if treeA.get(n)!=treeB.get(n))
 assert len(changed)==9 and all(n.startswith('src/preview/m04-tour/')or n in ['src/perf-travel.ts','tools/m04-69.mjs'] for n in changed)
 verifiedFiles=['main','core/u01-v2-copy','core/m02-save-scope','core/save','core/manage','core/files','world/world','game','land','physics']
 same={k:sha(treeA['src/'+k+'.ts']) for k in verifiedFiles}
 assert all(same[k]==sha(treeB['src/'+k+'.ts'])for k in verifiedFiles)
 assert obs['flags']==read(w/'candidate/flags.json') and len(obs['flags'])==40
 prod=read(w/'expected/production.json')
 assert prod['source']==source and prod['manifest']==web and prod['effective']==57 and prod['pins']==102
 inputs=read(w/'original/index.json')['inner']
 node=prev/'node_modules'
 locked={n[18:]:hv for n,hv in inputs.items()if n.startswith('base/node_modules/')}
 assert len(locked)==3234 and all(h(node/n)==hv for n,hv in locked.items())
 (new/'node_modules').symlink_to(node.resolve(),target_is_directory=True)
 with zipfile.ZipFile(io.BytesIO(z.read(head+'/Recovery/Offline-Inputs.zip')))as off:
  for n in ['base/inputs/field-habitat-v1/districts.json','base/inputs/flora.json']:
   b=off.read(n);assert sha(b)==inputs[n];put(w,n,b)
 template=(w/'template/host.mjs').read_text()
 bindings=(w/'template/bindings.ts').read_text()
 assert sha(template.encode())=='35334c61974df66b70268cd32ac22f077dd8cda2bb16c82ff4ce9ecc48fe1059'
 assert sha(bindings.encode())=='6947439fd1b1f4ea1d7ec42f60653956204ce943ef9751c9a719b1dffe0cc469'
 flags=json.loads(next(l for l in template.splitlines()if l.startswith('const flags='))[12:-1])
 assert flags==obs['effective'] and 'VITE_WS_ANDROID_RAIL_PREVIEW' not in flags and flags['VITE_WS_U01_V2_COPY']==flags['VITE_WS_M02_UNIFIED']=='1'
 main=treeA['src/main.ts'].decode()
 sections={
  'pickup':common(main,'    stars.forEach((m, i) => {','  const shaftLayer='),
  'save':common(main,'  function save() {','  const points: (number[]').replace('import.meta.env.VITE_WS_M02_YARD_SAFE_RELOAD','"1"'),
  'stick':common(main,'  let stick = el("stick");','  for (const code of ["jump"'),
  'starPoints':common(main,'  const points: (number[]','  const ambientDrift =')}
 assert all(chunk.rstrip() in bindings for chunk in sections.values()),[n for n,b in sections.items()if b.rstrip() not in bindings]
 hide=next(l.strip()for l in main.splitlines()if 'addEventListener("pagehide", save)'in l)
 assert hide=='addEventListener("pagehide", save);'
 assert 'const { open, found } = legacyView(book.data);'in bindings and 'localRailCandidateStorage(localStorage,"windstars.mirror-perf.127k.")'in main
 assert 'if (!offer ||'in treeA['src/core/files.ts'].decode() and 'book.restore(data);'in treeA['src/core/manage.ts'].decode()
 meta.update(source=[src0,source],items=[len(treeA),len(treeB)],changed=changed,identical=same,callbacks={n:sha(b.encode())for n,b in sections.items()},
  checkedModules=len(locked),inputSwitches=40,flags=57,pagehide=sha(hide.encode()),namespace='windstars.mirror-perf.127k.windstars.u01-g-m02-unified-copy-v2.',webTransfer='NOT RUN: different launcher profiles, neither launcher provides the desktop export ticket')
 write_meta()
 walk=(base/'walk.js').read_text()
 oldslot=w/'earn'/'isolated-local.json'
 start0=None
 for stage,src,app,tag in [('earn',prev,appA,src0),('restart',new,appB,source)]:
  run=w/stage/'run'
  run.mkdir(parents=True)
  (run/'node_modules').symlink_to(node.resolve(),target_is_directory=True)
  disk=run.parent/'isolated-local.json'
  assert not disk.exists()
  if stage=='restart':
   assert h(oldslot)==start0
   oldslot.chmod(0o400)
   shutil.copyfile(oldslot,disk)
   disk.chmod(0o400)
   assert oldslot.read_bytes()==disk.read_bytes() and not oldslot.samefile(disk)
   meta['readOnlyBeforeBoot']=True
  start=None if not disk.exists()else h(disk)
  target=dict(disk=str(w/'base/inputs/field-habitat-v1/districts.json'),flora=str(w/'base/inputs/flora.json'),web=str(app/'web'))
  s=player(template,target)
  s=swap(s,(ref/'letter.js').read_text(),walk)
  if stage=='earn':s=swap(s,source,src0)
  s=swap(s,'io.open.length===1&&!io.found.length','io.open.length===1&&io.found.length===(fresh?0:1)')
  s=swap(s,'\nio.init()\n',"""
assert(prefix===scope)
if(!fresh){
 const input=JSON.parse(localStorage.getItem(primaryKey))
 assert.deepEqual(input,book.data)
 assert.deepEqual(io.found,[0])
 assert(book.writable&&trip.fresh===false)
 const at=world.locate(game.p,io.read().yaw)
 const error=Math.hypot(...at.xyz.map((x,i)=>x-input.position.xyz[i]))
 assert(at.region===input.position.region&&at.layer===input.position.layer&&at.yaw===input.position.yaw&&error<=.25)
 row('restore',{error,p:game.p.toArray(),layer:at.layer,yaw:at.yaw,slot:storeTag(localStorage.getItem(primaryKey)),legacy:storeTag(localStorage.getItem(oldKey)),n:report.ticks})
 localStorage.audit('before-first-save')
}
io.init()
""")
  assert not any(b in s for b in ['io.save(','setTranslation(','game.warp(','localStorage.setItem(','game.p.set(','book.data.stars.push','isTrusted:true','world.restore('])
  t,restore,confirm=startup(bindings,src)
  t=swap(t,'  dialog.addEventListener("close", save);','  window.'+hide+'\n  dialog.addEventListener("close", save);')
  (run/'bindings.ts').write_text(t)
  (run/'host.mjs').write_text(s)
  (run/'actions.jsonl').write_bytes(b'')
  checked=dict(stage=stage,source=tag,input=start,host=canonical(s),bindings=sha(t.encode()),restore=restore,confirm=confirm)
  meta['runs'].append(checked)
  write_meta()
  dest=logs/stage;dest.mkdir()
  try:
   with subprocess.Popen(['node','--v8-pool-size=1',run/'host.mjs',run,stage],cwd=src,env=env)as p:
    if stage=='earn':pid=p.pid
    else:assert p.pid!=pid
    try:checked['code']=p.wait(timeout=165)
    except subprocess.TimeoutExpired:p.kill();p.wait();raise
   assert checked['code']==0 and not (run/'actions.jsonl').read_bytes()
   result=read(run/'end.json')
   assert result['live'] and result['source']==tag and result['count']==1 and result['through']==result['solves'] and result['hash']==h(run/'steps.jsonl')
   checked.update(output=h(disk),solves=result['solves'],stepHash=result['hash'])
   if stage=='earn':start0=h(disk)
   else:assert h(oldslot)==start0==start and h(disk)!=start0
  finally:
   for n in ['start.json','end.json','steps.jsonl','gestures.jsonl','changes.jsonl','journal.jsonl','stores.jsonl','orders.jsonl','restore.jsonl']:
    if (run/n).is_file():shutil.copyfile(run/n,dest/n)
   write_meta()
 assert historical(prev)==src0 and digest(new)==source and h(dry)==expected and h(oldzip)==zip0 and h(oldslot)==start0
 meta.update(oldSnapshotUnchanged=True,distinctProcesses=True,archiveHashesStable=True,realPlayerStorage=False)
 write_meta()
print('CROSS-VERSION CPU',[(s['stage'],s['solves'])for s in meta['runs']])
