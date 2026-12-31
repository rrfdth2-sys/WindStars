"""Seal a prefix of the isolated CPU run. Only the four hand-authored telemetry streams are eligible."""
from pathlib import Path
import json,hashlib,lzma,sys,re
if not __debug__:raise RuntimeError("Assertions required")
root=Path(__file__).resolve().parent
src=Path(sys.argv[1])
label=sys.argv[2]
previous=sys.argv[3]
where=sys.argv[4]
assert re.fullmatch(r'[a-z-]+',label)
dst=root/label
sha=lambda b:hashlib.sha256(b).hexdigest()
def load(path):return json.loads(path.read_bytes())
def stream(key):
 p=src/(key+'.jsonl')
 if not p.exists():return []
 return [b for b in p.read_bytes().splitlines(keepends=True) if b.endswith(b'\n')]
assert (src/'identity.json').read_bytes()==(root/'identity.json').read_bytes()
previous=load(root/previous/'part.json') if previous!='-' else {}
start=previous.get('last',0)+1
events=stream('events')
ev=[json.loads(b) for b in events]
chosen=[q for q in ev if (q['event']=='done' and q['label']==where) or (q['event']=='prefix' and where=='prefix-'+str(q['n']))]
chosen=[q for q in chosen if q['n']>=start][:1]
assert chosen,where
last=chosen[-1]['n']
assert last>=start
data=stream('steps')
assert len(data)>last or (ev[-1]['label']=='finish:end' and len(data)==last)
assert sha(b''.join(data[:last]))==chosen[-1]['hash']
if start>1:assert sha(b''.join(data[:start-1]))==previous['chain']
assert (src/'actions.jsonl').read_bytes().startswith((root/'commands.jsonl').read_bytes())
part={'first':start,'last':last,'entry':where,'chain':chosen[-1]['hash'],'before':previous.get('chain',sha(b'')),'raw':{},'chunks':{}}
dst.mkdir(exist_ok=True)
def pack(name,rows):
 if not rows:return
 part['raw'][name]={'sha256':sha(b''.join(rows)),'lines':len(rows)}
 chunks=[]
 i=0
 while i<len(rows):
  take=min(2200 if name=='frames' else len(rows),len(rows)-i)
  while True:
   body=b''.join(rows[i:i+take])
   assert not re.search(rb'[/]workspace[/]|libfile_|-----BEGIN |github_pat_|ghp_|profile/|localStorage|sessionStorage|"(?:password|savedata|storage|cookies)"',body,re.I)
   compressed=lzma.compress(body,preset=5)
   if len(compressed)<=72000:break
   take=int(take*64000/len(compressed));assert take
  assert lzma.decompress(compressed)==body
  fn=name+'-%03d.jsonl.xz'%(len(chunks)+1)
  dest=dst/fn
  if dest.exists():assert dest.read_bytes()==compressed
  else:dest.write_bytes(compressed)
  chunks.append({'file':fn,'sha256':sha(compressed),'count':take,'bytes':len(compressed)})
  i+=take
 part['chunks'][name]=chunks
pack('frames',data[start-1:last])
pack('events',[b for q,b in zip(ev,events)if start<=q['n']<=last])
for fn,source in [('orders','keys'),('touch','stick')]:
 pack(fn,[b for b in stream(source)if start<=json.loads(b)[0]<=last])
invalid=set(p.name for p in dst.glob('*.xz'))-{x['file']for ch in part['chunks'].values() for x in ch}
assert not invalid,invalid
meta=dst/'part.json'
if meta.exists():assert load(meta)==part
else:meta.write_text(json.dumps(part,indent=2,ensure_ascii=False)+'\n')
print(label,start,last,part['chain'],sum(map(len,part['chunks'].values())))
