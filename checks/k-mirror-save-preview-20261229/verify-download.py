"""Check a downloaded archive against the smoke-tested ZIP and its embedded manifest."""
import hashlib,json,sys,zipfile,stat
from pathlib import Path,PureWindowsPath
if not __debug__:raise RuntimeError('assertions required')
p=Path(sys.argv[1])
r=json.loads(Path(__file__).with_name('receipt.json').read_bytes())
def sha(b):return hashlib.sha256(b).hexdigest()
assert p.is_file()and not p.is_symlink()and p.stat().st_size==r['bytes']
digest=sha(p.read_bytes())
assert digest==r['sha256']=='ed2b86095ea021384b1e75c39026a236bfa10046b04ba3f6b9865bde0ef1455b'
with zipfile.ZipFile(p)as z:
 assert len(z.namelist())==len({n.casefold()for n in z.namelist()})==r['zipFiles']==128
 prefix=r['edition']+'/'
 for i in z.infolist():
  assert stat.S_ISREG(i.external_attr>>16)and not(i.flag_bits&1)
  assert i.filename.startswith(prefix)and '\\'not in i.filename and ':'not in i.filename
  for piece in i.filename.split('/'):
   assert piece and piece==piece.rstrip(' .')and not PureWindowsPath(piece).is_reserved()
 assert z.testzip()is None
 index=z.read(prefix+'SHA256SUMS')
 assert sha(index)==r['zipChecksumFile']
 sums={n:h for h,n in (q.split('  ',1)for q in index.decode().splitlines())}
 assert len(sums)==r['checksums']==127 and set(z.namelist())=={prefix+k for k in [*sums,'SHA256SUMS']}
 for k,h in sums.items():assert sha(z.read(prefix+k))==h
 assert sums['play.mjs']==r['launcher']and sums['Play-High.cmd']==r['command']and sums['web.manifest.json']==r['webSHA256']
 assert z.read(prefix+'Play-High.cmd').decode().splitlines()[-1]==r['highCommand']
 for n,h in r['guideSHA256'].items():assert sums[n]==h
 print(json.dumps(dict(archiveSHA256=digest,bytes=p.stat().st_size,entries=len(z.infolist()),CRC=True,
  checkedEntries=len(sums),smokeArchiveIdentical=True,entry=r['highCommand'],web=sums['web.manifest.json']),indent=2))
