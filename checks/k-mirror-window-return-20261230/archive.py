"""Pack the single local session after exit. No profile, source tree, or game data."""
import sys,os,hashlib,lzma,json,re
from pathlib import Path
assert __debug__
os.umask(0o077)
root=Path(__file__).resolve().parent
run=Path(sys.argv[1]).resolve()
out=Path(sys.argv[2]).resolve()
assert len(sys.argv)==3 and out.is_dir()
session=run/'touch'
sha=lambda b:hashlib.sha256(b).hexdigest()
lease=(run/'once.json').read_bytes()
auth=json.loads(lease)
assert auth['exclusive'] and auth['attempts']==1 and auth['started'] and auth['exit'] is not None
assert auth['input']=='534901f6afc0e6538972a02b05fb947496c3819838c35da4fef7bb969942d10c'
for field,name in [('driver','window.mjs'),('walk','walk.mjs'),('straight','straight.mjs')]:
 assert auth[field]==sha((root/name).read_bytes())
if out!=root:
 assert not any(out.iterdir())
receipt=(session/'receipt.json').read_bytes()
frames=(session/'frames.jsonl').read_bytes()
assert not re.search(rb'(/workspace/|/home/|[a-zA-Z]:\\\\|https?://|file:/{2}|data:image|[Bb]earer |BEGIN .*PRIVATE KEY|libfile_|windstars[.]save|fileName)',lease+receipt+frames)
p=json.loads(receipt)
assert p['fresh'] and p['manifest']==auth['input'] and p['documents']==1
assert p['source']=='dae9a1a4217d626758676f0fdbaa089a42fc6f24338bc62cd63bdfc9b588742e'
assert all(t['trusted'] for t in p['touch'])
index={'scope':'One isolated Chromium session. Only the three named observation streams. No replay or frame interpolation.',
 'sequenceSHA256':sha(frames),'bytes':len(frames),'rows':0,'files':{}}
chunks=frames.splitlines(keepends=True)
assert b''.join(chunks)==frames
def emit(name,raw,**note):
 data=lzma.compress(raw,preset=4)if name.endswith('.xz')else raw
 assert len(data)<110000
 with (out/name).open('xb')as file:
  file.write(data)
 index['files'][name]=dict(bytes=len(raw),sha256=sha(raw),packed=len(data),packedSHA256=sha(data),**note)
emit('once.json',lease)
emit('receipt.json.xz',receipt)
def pieces(batch):
 data=b''.join(batch)
 if len(lzma.compress(data,preset=4))>=68000:
  assert len(batch)>1
  i=len(batch)//2;pieces(batch[:i]);pieces(batch[i:]);return
 name='frames-%02d.jsonl.xz'%(len(index['files'])-1)
 first,last=json.loads(batch[0])['n'],json.loads(batch[-1])['n']
 emit(name,data,rows=len(batch),first=first,last=last)
 index['rows']+=len(batch)
pieces(chunks)
with (out/'records.json').open('x')as f:
 json.dump(index,f,ensure_ascii=False,indent=2)
 f.write('\n')
print('Packed',index['rows'],'frame samples,',len(p['touch']),'touch events,',len(p['views']),'WebGL snapshots')
