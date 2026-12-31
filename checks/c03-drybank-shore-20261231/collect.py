"""Read only the isolated synthetic run. Never include a game, archive, save or absolute path."""
import sys,pathlib,json,hashlib,base64,gzip,subprocess,os,re,zipfile,io
assert __debug__
os.umask(0o077)
P=pathlib.Path
a,cpu,base,kit,archive,host,env,work,dst=(P(x).resolve()for x in sys.argv[1:])
assert not any(dst.is_relative_to(k) for k in (a,cpu,base,kit,work))
dst.mkdir(exist_ok=True)
def h(b):return hashlib.sha256(b).hexdigest()
def sha(p):return h(p.read_bytes())
def load(p):return json.loads(p.read_bytes())
def inventory(p):
 return {z.relative_to(p).as_posix():z.read_bytes() for t in p.iterdir()if t.name!='node_modules'for z in ([t]if t.is_file()else t.rglob('*'))if z.is_file()}
def signature(v):
 d=hashlib.sha256()
 for k,b in sorted(v.items()):d.update(k.encode()+b'\0'+b+b'\0')
 return d.hexdigest()
def manifest(v):
 return h(json.dumps([dict(name=k,bytes=len(b),sha256=h(b))for k,b in sorted(v.items())],separators=(',',':'),ensure_ascii=False).encode())
def clean(b):
 for pat in [b'/work'+b'space/',b'/home/',b'lib' + b'file_',b'/.code'+b'x/',b'file://',b'PRIVATE KEY',b'data:text',b'github_pat_',b'localStorage.setItem']:
  assert pat not in b,pat
def put(name,v):
 b=(json.dumps(v,ensure_ascii=False,indent=1)+'\n').encode()
 clean(b)
 assert len(b)<75000
 (dst/name).write_bytes(b)
src=inventory(a/'coach');app=a/'CloudBrook-Private'
stock=load(cpu/'trace-build.json')
assert stock['mode']=='stock' and stock['flags']==57 and stock['fixed']==70
assert len(src)==876 and signature(src)==stock['source']=='34267cc88a3c14bd32276e876be7d350b503556814c215638df50d0540e6d145'
web=inventory(app/'web');obs=inventory(cpu/'web')
assert len(web)==len(obs)==stock['files']==101
assert manifest(web)==stock['raw']=='574e2a40605c3647f4a923c9104b78c85f83a2d3c0a764126ae6c4fca6fe28ee'
assert manifest(obs)==stock['observed']=='42fb21e8c92f15e023248c3151ecbd667f4f5478672e839b62752490dc49158b'
assert subprocess.check_output(['node','play.mjs','--verify'],cwd=app,text=True).strip()=='OK 101 '+stock['raw']
assert sha(archive)=='45ecc5a4fc16d823e3a4f71c67a9f10356fd06cd56e97d6656484553a489b7ef'
with zipfile.ZipFile(archive)as outer:
 inner=zipfile.ZipFile(io.BytesIO(outer.read(next(k for k in outer.namelist()if k.endswith('/Recovery/DryBank-Inputs.zip')))))
 bind=h(inner.read('template/bindings.ts'))
 template=h(re.sub(br'^  const base=\{"disk".+$',b'  const base=INPUTS;',inner.read('template/host.mjs'),flags=re.M))
 assert template=='7d1d9f827266cfafdca13219cc53336d45eb8caabd4f062f89363b2dfed88524'and bind=='6947439fd1b1f4ea1d7ec42f60653956204ce943ef9751c9a719b1dffe0cc469'
assert sha(kit/'bundle.json')=='9f52f0d2337e5ae5964b4e8d75533c1f8a7f1e8c351f82379d77c3d1c1132d9a'
pins=load(kit/'bundle.json')['files']
n=0
for key,expected in pins.items():
 if key.startswith(('node_modules/','ref/','inputs/')):
  root=base if key.startswith('node_modules/')else kit
  assert sha(root/key)==expected,key
  n+=1
assert len(pins)==5984 and n==3238 and sum(k.startswith('node_modules/') for k in pins)==3234
assert sha(host)=='9b99afb0c4a09b1abc14757fb4b9e80f599880b06eedcf38343cf4adccb48923'
assert sha(env)=='c9c969f15770e06e2796fc2e3625630e3409960736014bae02dce0bb5d932086'
assert h(web['liora.glb'])==h(obs['liora.glb'])=='cc2b0e4f5699d6973fbde738722dda8aba452e8c2ccc44f9082b25e010363826'
assert sha(cpu/'observed.json')==stock['proof']==sha(a/'web1/observed.json')
flags=load(cpu/'observed.json')['effective']
assert len(flags)==57
focus={k:flags['VITE_WS_PRIVATE_P0_'+k]for k in ('RAIL_127','TIDE_127K','MOTION_83')}
assert set(focus.values())=={'1'}
refs=['src/'+f for f in ('main.ts','game.ts','land.ts','physics.ts','core/save.ts','cartography/water/network.json','cartography/water/map.ts','animation/water.ts','exploration/wayfinding.ts')]
put('basis.json',dict(archive=sha(archive),archiveBytes=archive.stat().st_size,node=subprocess.check_output(['node','-v'],text=True).strip(),sourceFiles=len(src),pinsChecked=n,bundle=sha(kit/'bundle.json'),cpu=stock,avatar=h(web['liora.glb']),focus=focus,unchangedWeb=sum(web[k]==obs.get(k) for k in web),launcher=sha(app/'play.mjs'),adapter=dict(canonical=template,bindings=bind),host=sha(host),env=sha(env),dom=sha(cpu/'dom.json'),reference={k:h(src[k])for k in refs}))
index={}
def pack(k,f):
 b=f.read_bytes();clean(b)
 if k.endswith('.jsonl'):
  for row in b.splitlines():json.loads(row)
 else:json.loads(b)
 encoded=base64.b64encode(gzip.compress(b,mtime=0))+b'\n'
 assert len(encoded)<75000
 (dst/(k+'.gz.b64')).write_bytes(encoded)
 index[k]=dict(bytes=len(b),sha256=h(b))
for tag in ['walk','lake3']:
 t=work/tag
 pack(tag+'.jsonl',t/'raw.jsonl')
 put(tag+'.json',load(t/'native.json'))
check=work/'dry-check'
for name in ['water.json','height-check.json','steps.jsonl']:
 pack(name,check/name)
more={}
for name in ['deep.json','identity.json','start.json','end.json','post.json','gestures.jsonl','changes.jsonl','visits.jsonl']:
 b=(check/name).read_bytes()
 clean(b)
 more[name]=list(map(json.loads,b.splitlines()))if name.endswith('jsonl')else json.loads(b)
put('danger.json',more)
put('index.json',index)
put('lease.json',load(work/'web/lease.json'))
print('Evidence only',n,'pins',list(index))
