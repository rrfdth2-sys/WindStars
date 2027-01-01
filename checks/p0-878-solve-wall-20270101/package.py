"""Only the W02S launcher, insertion data, checksums and quick reference. No player bytes or telemetry."""
from pathlib import Path
import hashlib,json,sys,subprocess,zipfile,os
if not __debug__:raise RuntimeError('enable assertions')
base=Path(__file__).resolve().parent
app,old,folder,out=map(lambda p:Path(p).resolve(),sys.argv[1:])
H=lambda b:hashlib.sha256(b).hexdigest()
sha=lambda p:H(p.read_bytes())
meta=json.loads((base/'identity.json').read_bytes())
before=sha(app/'SHA256SUMS')
assert before=='36572f7ea2191a7ceefe057e51280372660ea6fe3f6bf33a26f5020205198b5a'
assert folder.name=='WindStars-South-Foothill-Solve-W02S'
assert sha(folder/'web.delta')==meta['delta'] and sha(folder/'trace.mjs')==meta['launcher']
items={n:(folder/n).read_bytes()for n in ('Play-Solve.cmd','identity.json','trace.mjs','web.delta')}
items['START.zh-CN.txt']=b'\xef\xbb\xbf'+(base/'START.zh-CN.txt').read_text().replace('\n','\r\n').encode()
items['SHA256SUMS']=''.join(H(items[n])+'  '+n+'\n' for n in sorted(items)).encode()
out.mkdir(mode=0o700,parents=True)
archive=out/(folder.name+'-Private-20270101.zip')
with zipfile.ZipFile(archive,'x')as z:
 for n in sorted(items):
  f=zipfile.ZipInfo(folder.name+'/'+n,(2027,1,1,0,0,0));f.create_system=3;f.external_attr=0o100644<<16
  z.writestr(f,items[n],compress_type=zipfile.ZIP_DEFLATED,compresslevel=9)
dst=out/'independent'/folder.name
dst.mkdir(parents=True)
with zipfile.ZipFile(archive)as z:
 assert z.testzip()is None and len(z.namelist())==6
 for n,b in items.items():
  content=z.read(folder.name+'/'+n);assert content==b
  with (dst/n).open('xb')as f:f.write(content)
def run(side,*args):
 return subprocess.run(['node',str(side/'trace.mjs'),*map(str,args)],cwd=out,text=True,env=dict(HOME=str(out),PATH=os.environ['PATH'],LANG='C.UTF-8'),capture_output=True,timeout=20)
def check(side):
 x=run(side,'--verify',app);assert x.returncode==0,x.stderr[-250:]
 sig=json.loads(x.stdout)
 assert sig['ok'] and sig['player']==meta['raw'] and sig['source']==meta['source'] and sig['web']==meta['output'] and sig['profile']==meta['profile']
 return sig
sig=check(dst)
refused={}
def reject(case,q):
 assert q.returncode!=0 and '正在加载本地世界'not in q.stdout
 refused[case]=q.returncode
reject('wrong-folder-877',run(dst,'--verify',old.parent/'WindStars-Journal-Straight-20270101'))
reject('forbidden-argument',run(dst,'--other'))
reject('launcher-override',run(dst,'--high',app))
reject('unpaired-default-no-launch',run(dst))
for n in ['Play-Solve.cmd','web.delta','identity.json','trace.mjs']:
 d=out/('corrupt-'+n);d.mkdir()
 for key,b in items.items():
  with (d/key).open('xb')as f:f.write(b+(b' 'if key==n else b''))
 reject(n,run(d,'--verify',app))
assert sha(app/'SHA256SUMS')==before
assert subprocess.check_output(['node','play.mjs','--verify'],cwd=app,text=True).strip()=='OK 101 '+meta['raw']
print(json.dumps(dict(name=archive.name,bytes=archive.stat().st_size,sha256=sha(archive),files={n:H(b)for n,b in items.items()},
 readback=sig,refused=refused,original=before,restoredByRemovingSide=True,device='NOT RUN'),indent=1))
