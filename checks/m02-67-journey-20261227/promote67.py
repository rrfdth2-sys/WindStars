"""Install an independently verified extension only after checking every earlier step and original raw part."""
from pathlib import Path
import sys,os,shutil,hashlib,json,gzip
from export67 import read,sha
assert __debug__
here=Path(__file__).resolve().parent
def ledger(d):return json.loads(gzip.decompress((d/'ledger.json.gz').read_bytes()))
def promote(src,target):
 old=target/'raw';new=src/'raw';prior=read(old/'run.json');m=read(new/'run.json');a=read(src/'audit.json')
 assert a['ticks']==m['captured'] and a['raw']==m['rawSha256']and a['project']==m['projectionsSha256']
 assert m['session']==prior['session'] and m['captured']>=prior['captured']
 assert (old/'pins.json').read_bytes()==(new/'pins.json').read_bytes()
 assert ledger(new)[:len(ledger(old))]==ledger(old)
 # A suspended run can end with a partial projection block. Compare the complete byte prefix,
 # including the partial block. Raw parts are closed by the in-process checkpoint.
 n=prior['captured'];h=hashlib.sha256()
 for name,num,length,packed,flat in m['chunks']:
  if not n:break
  data=gzip.decompress((new/name).read_bytes());assert sha(data)==flat
  h.update(b''.join(data.splitlines(keepends=True)[:n]));n=max(0,n-num)
 assert not n and h.hexdigest()==prior['projectionsSha256']
 extension={k:prior[k]for k in ('captured','rawSha256','projectionsSha256','kind')}
 extension.update(sameSession=True,originalParts=len(ledger(old)),session=m['session']['id'])
 marker=target/f"prefix-{prior['captured']:05}.json"
 if not marker.exists():marker.write_text(json.dumps(extension,indent=2)+'\n')
 for f in new.iterdir():
  assert f.is_file()
  dst=old/f.name
  if dst.exists()and dst.read_bytes()==f.read_bytes():continue
  if dst.exists()and dst.name.startswith('steps-'):raise AssertionError('immutable step block changed: '+dst.name)
  shutil.copyfile(f,dst)
 assert {p.name for p in new.iterdir()}=={p.name for p in old.iterdir()}
 shutil.copyfile(src/'audit.json',target/'audit.json')
 print('Verified and extended',extension['session'],prior['captured'],m['captured'])
if __name__=='__main__':promote(Path(sys.argv[1]),here)
