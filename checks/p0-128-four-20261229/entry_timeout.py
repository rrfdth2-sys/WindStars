"""Only the wait limit on the entry screenshot changes. State, events, clock and capture remain identical."""
import hashlib,sys
from pathlib import Path
assert __debug__
def sha(b):return hashlib.sha256(b).hexdigest()
def extended(src):
 assert sha(src)=='06d3b6436fda462e5407e4dd7f455dd5a5a5fc191333f50bd04edc74a3315938'
 key=b"mode+'-entry.png'),timeout:90000"
 assert src.count(key)==1
 result=src.replace(key,key.replace(b'90000',b'300000'))
 assert sha(result)=='a47b34598d56c138f7eafce611f8a22bc81db4d1ee5e145a22ead41ff6fdcbf2'
 return result
if __name__=='__main__':
 folder=Path(sys.argv[1])
 new=extended((folder/'entryLocal.cjs').read_bytes())
 with (folder/'entryRetry.cjs').open('xb')as out:out.write(new)
