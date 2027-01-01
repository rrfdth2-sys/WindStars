"""Reproducible private delta only. Verify the bytes in a separate folder over the verified stock ZIP."""
import sys,hashlib,os,json,io,zipfile,subprocess
from pathlib import Path
if not __debug__:raise SystemExit('enable assertions')
os.umask(0o077)
here=Path(__file__).resolve().parent
load=lambda n:json.loads((here/n).read_bytes())
layer=load('overlay.json');build=load('build.json');source=load('inputs.json')
name='WindStars-DryBank-Desktop-P1-Delta-20270101'
sha=lambda b:hashlib.sha256(b).hexdigest()
def digest(p):
 with p.open('rb')as f:return hashlib.file_digest(f,'sha256').hexdigest()
def write(p,b):
 p.parent.mkdir(mode=0o700,parents=True,exist_ok=True)
 with p.open('xb')as f:f.write(b)
def doc(p,data):write(p,(json.dumps(data,ensure_ascii=False,indent=1,sort_keys=True)+'\n').encode())
def delta(directory):
 listing={}
 for n,v in layer['added'].items():
  assert Path(n).name==n and (directory/n).is_file()and not (directory/n).is_symlink()
  b=(directory/n).read_bytes()
  assert sha(b)==v and len(b)==layer['storedBytes'][n]
  listing['Add/'+n]=b
 assert len(listing)==4
 listing['START.zh-CN.txt']=('\ufeff'+(here/'START.zh-CN.txt').read_text().replace('\n','\r\n')).encode()
 listing['SHA256SUMS']=''.join(sha(v)+'  '+k+'\n'for k,v in sorted(listing.items())).encode()
 mem=io.BytesIO()
 with zipfile.ZipFile(mem,'w')as archive:
  for k,v in sorted(listing.items()):
   row=zipfile.ZipInfo(name+'/'+k,(2027,1,1,0,0,0));row.create_system=0;row.external_attr=32
   archive.writestr(row,v,compress_type=zipfile.ZIP_DEFLATED,compresslevel=9)
 return mem.getvalue(),listing
def make(w,output):
 b,items=delta(w/'desktop-only')
 assert len(b)<80000 and len(items)==6
 f=output/(name+'.zip')
 assert not f.exists()
 write(f,b)
 with zipfile.ZipFile(f)as archive:
  assert not archive.testzip()
  assert {k[len(name)+1:]:archive.read(k)for k in archive.namelist()}==items
 assert digest(f)==sha(b) and not any(k.startswith('user.library')for k in os.listxattr(f))
 record=dict(name=f.name,sha256=sha(b),bytes=len(b),manifest=sha(items['SHA256SUMS']),entries={k:sha(v)for k,v in items.items()})
 doc(output/'release.json',record)
 print(f.name,len(b),sha(b))
def verify(dry,package,copy,temp):
 assert not temp.exists() and copy.resolve()!=package.resolve() and not os.path.samefile(package,copy)
 info=load('release.json')
 assert package.name==info['name']==copy.name and digest(package)==digest(copy)==info['sha256']
 assert copy.read_bytes()==package.read_bytes() and copy.stat().st_size==info['bytes']
 assert digest(dry)==source['players']['DryBank']['archive']
 with zipfile.ZipFile(dry)as z:
  root,={n.split('/')[0]for n in z.namelist()}
  original={n[len(root)+1:]:z.read(n)for n in z.namelist()if n.startswith((root+'/web/',root+'/runtime/'))or n in [root+'/Play-High.cmd',root+'/play.mjs']}
  assert len(original)==120
  for n,b in original.items():write(temp/n,b)
 with zipfile.ZipFile(copy)as z:
  assert not z.testzip() and len(z.namelist())==len(info['entries'])==6
  assert set(z.namelist())=={name+'/'+k for k in info['entries']}
  files={k:z.read(name+'/'+k)for k in info['entries']}
  assert {k:sha(b)for k,b in files.items()}==info['entries']
  for n,v in layer['added'].items():
   assert n not in original and sha(files['Add/'+n])==v
   write(temp/n,files['Add/'+n])
 new,table=delta(temp)
 assert new==copy.read_bytes()and table==files
 env=dict(PATH=os.environ['PATH'],HOME=str(temp),TMPDIR=str(temp),LANG='C.UTF-8')
 for n,expect in layer['verified'].items():
  assert subprocess.check_output(['node',n,'--verify'],cwd=temp,env=env,text=True).strip()==expect
 # Read every asset independently from the clean launcher and compare its bytes to the pinned production ledger.
 check="""import {desktopAssets} from './desktop.mjs';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
const {files,patched}=desktopAssets();
console.log(JSON.stringify(files.map(f=>{const b=patched.get(f.name)??readFileSync('web/'+f.name);return {name:f.name,bytes:b.length,sha256:createHash('sha256').update(b).digest('hex')}})));"""
 raw=subprocess.check_output(['node','--input-type=module','-e',check],cwd=temp,env=env).strip()
 assert sha(raw)==build['manifest']
 rows=json.loads(raw);assert len(rows)==101
 art=[x for x in rows if not x['name'].startswith('assets/')and x['name']!='index.html']
 assert len(art)==70 and sha(json.dumps(art,ensure_ascii=False,separators=(',',':')).encode())==source['art']
 assert all((temp/n).read_bytes()==b for n,b in original.items())
 assert not (temp/'Profile').exists()
 for n in layer['added']:(temp/n).unlink()
 assert {k.relative_to(temp).as_posix():k.read_bytes()for k in temp.rglob('*') if k.is_file()}==original
 assert subprocess.check_output(['node','play.mjs','--verify'],cwd=temp,env=env,text=True).strip()==layer['verified']['play.mjs']
 receipt=dict(independentFile=True,files=len(files),sha256=sha(new),bytes=len(new),rebuiltFromFourAdditions=True,
  exactWeb=sha(raw),checked=len(rows),assets=len(art),bothLaunchers=True,cleanRollbackStockFiles=len(original),noBrowser=True)
 doc(temp.parent/'independent.json',receipt)
 print(json.dumps(receipt))
if __name__=='__main__':
 action=sys.argv[1];args=[Path(s).resolve()for s in sys.argv[2:]]
 if action=='pack':make(*args)
 elif action=='readback':verify(*args)
 else:raise SystemExit('pack WORK DEST | readback STOCK_ZIP DELTA_ZIP DOWNLOADED_ZIP NEW_DIR')
