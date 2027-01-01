"""Offline rebuild of the independent integrated candidate. No game save or browser profile is opened.
python3 -B build.py ORIGINAL_DRYBANK_ZIP NEW_DIRECTORY
"""
from pathlib import Path,PurePosixPath
import hashlib,json,zipfile,io,os,sys,subprocess,shutil,platform,re
if not __debug__:raise SystemExit('assertions required')
os.umask(0o077)
here=Path(__file__).resolve().parent
dry,root=[Path(v).resolve() for v in sys.argv[1:]]
assert not root.exists() and root.parent.is_dir() and shutil.disk_usage(root.parent).free>650*1024**2
assert platform.system()=='Linux' and platform.machine()=='x86_64'
assert subprocess.check_output(['node','-v'],text=True).strip()=='v24.24.0'
def sha(b):return hashlib.sha256(b).hexdigest()
def h(p):
 with p.open('rb')as f:return hashlib.file_digest(f,'sha256').hexdigest()
def js(x):return (json.dumps(x,indent=1,ensure_ascii=False)+'\n').encode()
def safe(k):
 p=PurePosixPath(k)
 assert k==str(p)and not p.is_absolute()and '\\'not in k and ':'not in k and '..'not in p.parts
 assert not {'.git','.npmrc','.env','saves','Profile','Default','userdata','__pycache__'}.intersection(p.parts)
 assert not re.search(r'(?i)\.(apk|keystore|jks|pfx|pem|priv|key|p12|pyc)$',k),k
 return p
def put(base,k,data):
 p=base/safe(k);p.parent.mkdir(parents=True,exist_ok=True)
 with p.open('xb')as f:f.write(data)
def files(p):
 return {f.relative_to(p).as_posix():f for k in p.iterdir()if k.name!='node_modules'for f in ([k]if k.is_file()else k.rglob('*'))if f.is_file()}
def digest(d):
 v=hashlib.sha256()
 for n,b in sorted(d.items()):v.update(n.encode()+b'\0'+b+b'\0')
 return v.hexdigest()
def tree(src):
 d=files(src);assert len(d)==876
 return digest({n:p.read_bytes()for n,p in d.items()})
def catalog(d):return [dict(name=k,bytes=len(v),sha256=sha(v))for k,v in sorted(d.items())]
def stamp(d):return sha(json.dumps(catalog(d),ensure_ascii=False,separators=(',',':')).encode())
def run(args,p):
 return subprocess.run(args,cwd=p,env={'PATH':os.environ['PATH'],'LANG':'C.UTF-8','HOME':str(root),'TMPDIR':str(root),'GIT_CONFIG_NOSYSTEM':'1','NODE_OPTIONS':'','PYTHONDONTWRITEBYTECODE':'1'},text=True,stdout=subprocess.PIPE,check=True).stdout
stock='34267cc88a3c14bd32276e876be7d350b503556814c215638df50d0540e6d145'
p1='c8a619c21827407fa3c4d51792795da5fc941d608651bffab60b87bb9d20f83b'
integrated='906370fc1e32ea02dfb4cc3952fe2e159cd37da4e4099956779bed46de560c95'
coach='src/cartography/m02-coach-service.local.ts'
seat='3a2fafd34ad403a461a095772144d1142f2a98225306765c323f5598e2dbc024'
finalTree='0d63fb280655f4cac9121263348ceba125bb8c8e6b4596a9f05242f5ed1a525a'
patches={'drive-pin.patch':'9fc405054b6d17024395ad0a35f65d13e244eacbc20077e657398dffd1048e63','preview.patch':'2d7f789049a30340bd2286cf82bb060e66d40bd9952e8a9b8087acf823f7dab7','p1-driving.patch':'8c52ac75b713e99288ae6f0f584e6c59781482f5c3abf0986f2b372d0e932a48'}
pins={'dry':'45ecc5a4fc16d823e3a4f71c67a9f10356fd06cd56e97d6656484553a489b7ef',
 'inner':'77f9a77ff216e1c2d7eb2e78f0b1f786e0336d25bd2e0f79a069d410bf448740',
 'offline':'a0923db88d89c28c5dc1b1d0458233f334758b6fee9f496457517bea61c4d09e',
 'builder':'6e7d609d5973b0c2f2be51ea4a70f2582a4aaf4d53795c57ae3696d3276de224',
 'flags':'c91cf318d2ae614a6bf620bfca201057ee93250dcb0185fa5fefad8587f31be1',
 'art':'b2997732e85a4262860b20f54244222073d1f97d52fcbb3eb4178c9ba604e091'}
assert h(dry)==pins['dry']
assert all(h(here/k)==v for k,v in patches.items())
root.mkdir(mode=0o700);kit=root/'kit';game=root/'source';src=game/'coach';public=root/'public'
with zipfile.ZipFile(dry)as z:
 assert len(set(z.namelist()))==len(z.namelist())==129
 name='WindStars-K876-DryBank-Private-20261231/'
 def get(k):return z.read(name+str(safe(k)))
 idx=json.loads(get('Recovery/inventory.json'))
 assert idx['source']==stock and len(idx['player'])==120
 assert all(sha(get(k))==d for k,d in (idx['player']|idx['additional']).items())
 def inner(key,s):
  a=get('Recovery/'+key+'.zip');assert sha(a)==s
  return zipfile.ZipFile(io.BytesIO(a))
 with inner('DryBank-Inputs',pins['inner'])as a,inner('Offline-Inputs',pins['offline'])as b:
  order=json.loads(a.read('original/index.json'));bundle=json.loads(b.read('base/bundle.json'))
  assert len(bundle['files'])==5984 and len(order['shared'])==95
  assert len(b.namelist())==len(order['inner'])==6796 and set(b.namelist())==set(order['inner'])
  assert len(a.namelist())==len(idx['kit']) and set(a.namelist())==set(idx['kit'])
  def base(k):
   n='base/'+k
   data=get(idx['originalReuse'][order['shared'][n]])if n in order['shared'] else b.read(n)
   assert sha(data)==bundle['files'][k],k
   return data
  prev={k[11:]:base(k)for k in bundle['files']if k.startswith('seat/coach/')}
  assert len(prev)==870 and digest(prev)==seat
  original={n[16:]:a.read(n)for n in sorted(a.namelist())if n.startswith('candidate/coach/')}
  assert len(original)==876 and digest(original)==stock
  assert prev[coach]==original[coach] and sha(prev[coach])=='d8dc375845a1af6403bc10be667bda3494c7978d65a51b799ee7874763effb4b'
  for s in ['#m02-unified-yard-controls.m02-coach-occupied) :is(#touch,#skills){display:none!important}', 'ui.classList.toggle("m02-coach-occupied",rider.busy());']:
   assert original[coach].decode().count(s)==1
  for k,v in original.items():put(src,k,v)
  flags=a.read('candidate/flags.json');assert sha(flags)==pins['flags']
  put(game,'flags.json',flags)
  for k in bundle['files']:
   if k.startswith(('node_modules/','Four/','webA/runner/','inputs/','ref/'))or k=='tools/build128.py':
    put(kit,k,base(k))
    if k in bundle['executables']:(kit/k).chmod(0o700)
  assert sum(v.startswith('node_modules/')for v in bundle['files'])==3234
  assert h(kit/'tools/build128.py')==pins['builder']
  art={k[4:]:get(k)for k in idx['player']if k.startswith('web/')and not k.startswith('web/assets/')and k!='web/index.html'}
  assert len(art)==70 and stamp(art)==pins['art']
  for k,v in art.items():put(public,k,v)
  observed=sha(a.read('expected/observed.json'))
  assert observed=='93ffd64a18bb4acece1d0fad05c87780ea06636131bd0db242c9667d2330bcb2'
def apply(k,reverse=False):
 args=['git','apply','--whitespace=error','--no-index']+(['--reverse']if reverse else [])
 for flags in [['--check'],[]]:run(args+flags+[str(here/k)],src)
assert tree(src)==stock
apply('preview.patch');assert tree(src)==p1
apply('p1-driving.patch');assert tree(src)==integrated
apply('p1-driving.patch',True);assert tree(src)==p1
apply('preview.patch',True);assert tree(src)==stock
apply('p1-driving.patch')
uiOnly=tree(src);apply('preview.patch');assert tree(src)==integrated
apply('preview.patch',True);assert tree(src)==uiOnly
apply('preview.patch');assert tree(src)==integrated
lock='tools/m04-69.mjs'
rawProof=json.loads((src/lock).read_bytes().split(b'const proof=')[1].split(b'\nfunction attachRidge')[0])
assert [k for k,x in rawProof['files'].items()if h(src/k)!=x]==['src/style.css']
assert rawProof['files']['src/style.css']==sha(original['src/style.css'])
apply('drive-pin.patch');assert tree(src)==finalTree
apply('drive-pin.patch',True);assert tree(src)==integrated
apply('drive-pin.patch');assert tree(src)==finalTree
apply('preview.patch',True);drivingLocked=tree(src)
apply('preview.patch');assert tree(src)==finalTree
changed={k:{'before':sha(v),'after':h(src/k)}for k,v in original.items()if h(src/k)!=sha(v)}
assert set(changed)=={'src/core/manage.ts','src/style.css',lock}
assert h(src/coach)==sha(prev[coach])
proof=json.loads((src/'tools/m04-69.mjs').read_bytes().split(b'const proof=')[1].split(b'\nfunction attachRidge')[0])
assert len(proof['files'])==102 and all(h(src/k)==v for k,v in proof['files'].items())
rawProof['files']['src/style.css']=h(src/'src/style.css')
assert rawProof==proof
info=dict(inputs=pins,qaBeforeSourcePin=integrated,uiWithPin=drivingLocked,files=876,seatSource=seat,coach=coach,coachHash=h(src/coach),retainedSeatOnce=True,source=finalTree,base=stock,saveOnly=p1,drivingOnly=uiOnly,patches=patches,changes=changed,reverseBothOrders=True,originalFlags=h(game/'flags.json'),pins=102,nodeFiles=3234)
put(root,'source.json',js(info))
print('Verified 876 inputs, seat already present, independent rollback, pins',finalTree,flush=True)
(src/'node_modules').symlink_to(kit/'node_modules',target_is_directory=True)
dest=root/'production'
run([sys.executable,'-B',str(kit/'tools/build128.py'),str(kit/'Four'),str(game),str(kit/'inputs'),str(public),str(kit/'ref'),str(kit/'webA/runner'),str(dest)],root)
q=json.loads((dest/'proof.json').read_bytes())
assert q['source']==tree(src)==finalTree and q['typecheck'] and not q['flagsAdded']
assert (q['sourceFiles'],q['pins'],q['effective'],q['storage'],q['rejected'],q['entries'],q['identicalAssets'])==(876,102,57,30,6,101,70)
assert h(dest/'observed.json')==observed and h(game/'flags.json')==pins['flags']
web={k:p.read_bytes()for k,p in files(dest/'runner/web').items()}
assert len(web)==101 and stamp(web)==q['manifest'] and art.items()<=web.items()
entry,=[k for k in web if re.match(r'assets/index-.*\.js$',k)]
css,=[k for k in web if re.match(r'assets/index-.*\.css$',k)]
assert css.encode()in web['index.html']and entry.encode()in web['index.html']
assert b'.m02-transport-panel' in web[css]and b'wrap-reverse'in web[css]and b'6em'in web[css]
assert any(b'm02-coach-occupied'in buf for k,buf in web.items()if k.endswith('.js'))
assert h(dry)==pins['dry']
summary={k:q[k]for k in ['manifest','source','entries','identicalAssets','sourceFiles','typecheck','pins','effective','storage','rejected','runtime','flagsAdded']}
summary.update(index=entry,indexSHA=sha(web[entry]),css=css,cssSHA=sha(web[css]),observer=observed)
put(root,'build.json',js(summary))
print('PASS direct production build',q['manifest'],flush=True)
