"""Rebuild the add-on from the two original launchers. No access to a profile is needed."""
import hashlib,io,json,os,sys,subprocess,tempfile,zipfile,re
from pathlib import Path
if not __debug__:raise SystemExit('enable assertions')
os.umask(0o077)
here=Path(__file__).resolve().parent
old,seat,dry,browser,work=map(lambda s:Path(s).resolve(),sys.argv[1:])
sha=lambda b:hashlib.sha256(b).hexdigest()
def h(p):
 with p.open('rb')as f:return hashlib.file_digest(f,'sha256').hexdigest()
assert not work.exists()
def tree(data):return sha(b''.join(n.encode()+b'\0'+v+b'\0' for n,v in sorted(data.items())))
def sub(s,b,a,n=1):
 assert s.count(b)==n,(b,s.count(b))
 return s.replace(b,a)
def dump(o):return (json.dumps(o,ensure_ascii=False,sort_keys=True,indent=1)+'\n').encode()
def inputs(z):
 root,={k.split('/')[0]for k in z.namelist()}
 return lambda n:z.read(root+'/'+n)
driver=(here/'channel.mjs').read_bytes()
idA='3a2fafd34ad403a461a095772144d1142f2a98225306765c323f5598e2dbc024'
idB='34267cc88a3c14bd32276e876be7d350b503556814c215638df50d0540e6d145'
oldWeb='029368e6c0c4ef63d3b366165e71f172850523d2460c030b5e493103d23f4917'
dryWeb='574e2a40605c3647f4a923c9104b78c85f83a2d3c0a764126ae6c4fca6fe28ee'
assert h(seat)=='1d6fde17a1ba0fdc0a0bb7ec488e6a45bec30a99295a799feef1d3eef8443334'
assert h(dry)=='45ecc5a4fc16d823e3a4f71c67a9f10356fd06cd56e97d6656484553a489b7ef'
assert h(old/'node_modules/esbuild/lib/main.js')=='0d1241812c443111d39475dfc66836003e9ef8b87e54d990dd67df29d20010e1'
assert h(old/'node_modules/@esbuild/linux-x64/bin/esbuild')=='bab29b2ca7a9e89b67cf720b77b2d743f9f31f5cf0d5bd74ee8c8de30ced7014'
z0,z1=map(zipfile.ZipFile,[seat,dry])
r0,r1=map(inputs,[z0,z1])
kit=zipfile.ZipFile(io.BytesIO(r1('Recovery/DryBank-Inputs.zip')))
a={f.relative_to(old).as_posix():f.read_bytes()for f in old.rglob('*') if f.is_file() and 'node_modules'not in f.parts}
b={n[16:]:kit.read(n)for n in kit.namelist()if n.startswith('candidate/coach/')}
assert len(a)==870 and tree(a)==idA and len(b)==876 and tree(b)==idB
assert a['src/main.ts']==b['src/main.ts']
modules=['files','manage','save','m02-save-scope','u01-v2-copy','protocol','remote']
files={k:'src/core/'+k+'.ts' for k in modules}
assert all(a[n]==b[n]for n in files.values())
assert all(t in a['src/core/files.ts'].decode()for t in ['X-WindStars-Save','/__windstars_installed_build.json','!click?.isTrusted','navigator.userActivation?.isActive','desktopReceipt(desktop)','if (android && !exportChannel','WindStars-save.json','WindStars-previous.json'])
assert 'confirm(' in b['src/core/manage.ts'].decode() and 'book.restore(data)' in b['src/core/manage.ts'].decode()
assert 'windstars.mirror-perf.127k.' in a['src/main.ts'].decode()
art='b2997732e85a4262860b20f54244222073d1f97d52fcbb3eb4178c9ba604e091'
rows={}
def bundle(archive,reader,code,web,side,original,name,brand,app):
 profile='R8-63-K-SaveQA-20270101-'+side
 pin=sha(reader('play.mjs'))
 assert pin==original
 stock=reader('play.mjs').decode()
 assert web in stock and 'X-WindStars-Save' not in stock and "serviceWorkers:'block',offline:true" in stock
 assert name in stock and "  return join(parent,'WindStars'," in stock
 s=sub(stock,name,profile)
 s=sub(s,brand,'Save QA '+side,3)
 s=sub(s,'// No listener, public server, game script injection or imported saves.',"""// Isolated QA profile. Passive click checks only. No public listener or automatic import.
import {installSavePort} from './save-port.mjs';""")
 s=sub(s,"serviceWorkers:'block',offline:true,","serviceWorkers:'block',offline:true,acceptDownloads:true,")
 s=sub(s,'    const fail=message=>','    const savePort=installSavePort(page,test?.directory??homedir());\n    const fail=message=>')
 s=sub(s,"        if(url.pathname==='/favicon.ico'", """        const receipt=await savePort(req);
        if(receipt)return route.fulfill(receipt);
        if(url.pathname==='/favicon.ico'""")
 s=sub(s,'export function validate(){',"""export function validate(){
  assert.equal(hash(read(join(root,'play.mjs'))),'"""+pin+"""','当前目录不是对应的原包');
  assert.equal(hash(read(join(root,'save-port.mjs'))),'"""+sha(driver)+"""','本地导出组件不匹配');""")
 assert name not in s and web in s and 'ws-frame-receipt'not in s
 extras={'Play-SaveQA.cmd':b'@echo off\r\ncd /d "%~dp0" || exit /b 1\r\nnode save-qa.mjs --high\r\nif errorlevel 1 pause\r\n','save-port.mjs':driver,'save-qa.mjs':s.encode()}
 root=archive.namelist()[0].split('/')[0]
 subset=[n[len(root)+1:]for n in archive.namelist() if n.startswith((root+'/web/',root+'/runtime/'))or n in [root+'/play.mjs',root+'/Play-High.cmd']]
 assert len(subset)==120 and not set(subset)&set(extras)
 for n in subset:
  path=app/n;path.parent.mkdir(exist_ok=True,parents=True);path.write_bytes(reader(n))
 for n,v in extras.items():(app/n).write_bytes(v)
 for k,n in files.items():
  path=app/n;path.parent.mkdir(exist_ok=True,parents=True);path.write_bytes(code[n])
 public=[dict(name=n[4:],bytes=len(reader(n)),sha256=sha(reader(n)))for n in sorted(subset)if n.startswith('web/')and not n.startswith('web/assets/')and n!='web/index.html']
 assert len(public)==70 and sha(json.dumps(public,ensure_ascii=False,separators=(',',':')).encode())==art
 for cmd in ['play.mjs','save-qa.mjs']:
  assert subprocess.check_output(['node',cmd,'--verify'],cwd=app,text=True,env=env).strip()=='OK 101 '+web
 rows[side]=dict(archive=h(seat if side=='Seat'else dry),source=tree(code),web=web,stock=pin,standaloneProfile=profile,unchangedStockFiles=120,verifyBoth=True,overlay={k:sha(v)for k,v in extras.items()})
 return {side+'/'+k:v for k,v in extras.items()}
work.mkdir()
with tempfile.TemporaryDirectory(prefix='ws-dom-')as td:
 env={'PATH':os.environ['PATH'],'HOME':td,'TMPDIR':td,'LANG':'C.UTF-8','GOMAXPROCS':'1','NODE_ENV':'production'}
 tmp=Path(td)
 product=bundle(z0,r0,a,oldWeb,'Seat','a368ee16b4a75e511a948d7084efe49a5e6072cd146342893955da7eb598241f','R8-63-127K-Mirror-Seat-20261231','Mirror K 454818c Private 20261231',tmp/'Seat')
 product.update(bundle(z1,r1,b,dryWeb,'DryBank','24ac29280b68077f01d4e621daecaa17e1d00527f40514b65349ecbab313cb50','R8-63-127K-CloudBrook-Dive-QA-Only','Mirror K Cloud Brook Private 20261231',tmp/'DryBank'))
 assert rows['Seat']['standaloneProfile']!=rows['DryBank']['standaloneProfile']
 product['START.zh-CN.txt']=('\ufeff'+(here/'START.zh-CN.txt').read_text().replace('\n','\r\n')).encode()
 product['SHA256SUMS']=''.join(sha(v)+'  '+k+'\n'for k,v in sorted(product.items())).encode()
 pins=dict(launch=rows,art=art,sharedModules={k:sha(a[n])for k,n in files.items()},sameMain=sha(a['src/main.ts']))
 (work/'identity.json').write_bytes(dump(pins))
 print('BOTH STOCK + QA --verify passed, 101 Web and 70 originals each',flush=True)
 subprocess.run(['node',here/'probe.mjs',tmp,old/'node_modules/esbuild/lib/main.js',browser,work/'probe.json'],cwd=tmp,check=True,timeout=85,env=env)
 assert json.loads((work/'probe.json').read_bytes())['result']=='PASS DOM ONLY'
 dest=work/'WindStars-Desktop-Save-QA-Delta-20270101.zip'
 with zipfile.ZipFile(dest,'x',compression=zipfile.ZIP_DEFLATED)as out:
  for n,v in sorted(product.items()):
   z=zipfile.ZipInfo('WindStars-Desktop-Save-QA/'+n,(2027,1,1,0,0,0));z.create_system=0;z.external_attr=32
   out.writestr(z,v,compress_type=zipfile.ZIP_DEFLATED,compresslevel=9)
 with zipfile.ZipFile(dest)as d:
  assert not d.testzip() and len(d.namelist())==8
  assert all(d.read('WindStars-Desktop-Save-QA/'+n)==v for n,v in product.items())
 pins['delta']=dict(entries=len(product),name=dest.name,sha256=h(dest),bytes=dest.stat().st_size,manifest=sha(product['SHA256SUMS']))
 (work/'identity.json').write_bytes(dump(pins))
 print(pins['delta'])
