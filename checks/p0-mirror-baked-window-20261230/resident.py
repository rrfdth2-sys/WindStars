"""Read page residency of the private, one-window files only. No reads of their payloads, no eviction."""
import sys,json,ctypes as ct,mmap,os
from pathlib import Path
root=Path(sys.argv[1])/'area'
paths=[root/'index.json']+[root/(str(i)+'.wsgb')for i in range(49)]
assert sum(p.stat().st_size for p in paths)==30391784+4194 and all(not p.is_symlink() for p in paths)
page=mmap.PAGESIZE
out={'files':len(paths),'page':page,'pages':sum((p.stat().st_size+page-1)//page for p in paths),'resident':None}
try:
 f=ct.CDLL(None,use_errno=True).mincore
 f.argtypes=[ct.c_void_p,ct.c_size_t,ct.POINTER(ct.c_ubyte)];f.restype=ct.c_int
 resident=0
 for path in paths:
  with path.open('rb')as fp,mmap.mmap(fp.fileno(),0,access=mmap.ACCESS_COPY)as buf:
   n=(len(buf)+page-1)//page
   addr=ct.addressof(ct.c_char.from_buffer(buf));vec=(ct.c_ubyte*n)()
   if f(addr,len(buf),vec)!=0:raise OSError(ct.get_errno(),'unavailable')
   resident+=sum(v&1 for v in vec)
 out['resident']=resident
except (AttributeError,OSError,PermissionError,BufferError)as ex:out['unknown']=type(ex).__name__
print(json.dumps(out))
