"""Export only numeric/operational samples. No profiles, asset bytes or save files."""
import sys,re,json,lzma,hashlib,itertools,collections
from pathlib import Path
assert __debug__
src,stage=Path(sys.argv[1]).resolve(),sys.argv[2]
out=Path(__file__).resolve().parent
assert stage in ('call','released','board','complete')
def sha(b):return hashlib.sha256(b).hexdigest()
def rows(file):
 with file.open('rb') as f:
  for data in f:
   if not data.endswith(b'\n'):break
   yield data
def safe(b):
 assert not re.search(rb'(?i)(/workspac[e]/|/hom[e]/|/tm[p]/|[A-Za-z]:\\|libfile_|https?://|github_pat_|bearer |password|token"|secret"|cookie"|localStorage|sessionStorage|-----BEGIN|windstars-save|saveSchemaVersion|base64,)',b)
def add(name,b,zip=False):
 safe(b);dest=out/name
 if dest.exists():
  prior=lzma.decompress(dest.read_bytes()) if zip else dest.read_bytes()
  if prior==b:return
  assert b.startswith(prior),name
 dest.write_bytes(lzma.compress(b,preset=4)if zip else b)
def emit(name,v):add(name,(json.dumps(v,ensure_ascii=False,indent=2)+'\n').encode())
events=list(rows(src/'events.jsonl'))
ev=[json.loads(b)for b in events]
if stage=='call':
 end=next(i for i,e in enumerate(ev) if e['event']=='prefix'and e['n']==2400)
elif stage=='released':
 end=next(i for i,e in enumerate(ev) if e['event']=='prefix'and e['n']==6000)
elif stage=='board':
 end=next(i for i,e in enumerate(ev) if e['event']=='done'and e['label']=='wait:5')
else:
 end=len(ev)-1
 assert ev[-1]['event']=='done' and ev[-1]['label']=='finish:end'
limit=ev[end]['n']
h=hashlib.sha256();group=[];i=0
for i,b in enumerate(itertools.islice(rows(src/'steps.jsonl'),limit),1):
 assert json.loads(b)['n']==i
 h.update(b);group.append(b)
 if i%1000==0 or i==limit:
  add('steps-%03d.jsonl.xz'%((i-1)//1000+1),b''.join(group),True);group=[]
assert i==limit and h.hexdigest()==ev[end]['hash']
assert (src/'actions.jsonl').read_bytes()==(out/'inputs.jsonl').read_bytes()
add('events.jsonl',b''.join(events[:end+1]))
add('stick.jsonl',b''.join(b for b in rows(src/'stick.jsonl') if json.loads(b)[0]<limit))
if stage=='complete':
 add('keys.jsonl',(src/'keys.jsonl').read_bytes())
 total=json.loads((src/'complete.local.json').read_bytes())
 assert total['n']==total['solves']==limit and total['trace']==h.hexdigest()and total['fresh'] and total['live']
 emit('complete.json',{k:total[k]for k in 'spawn fresh colliders source controls trace batches live n solves peer keys body notes saves buffers'.split()})
for f in ('initial.json','platform-summary.json'):
 add(f,(src/f).read_bytes())
earlier=src.parent/'run'
short=list(rows(earlier/'steps.jsonl'))
assert len(short)==88 and all(not json.loads(b)['calling']for b in short)
add('edge-approach.jsonl.xz',b''.join(short),True)
add('edge-events.jsonl',(earlier/'events.jsonl').read_bytes())
add('edge-stick.jsonl',(earlier/'stick.jsonl').read_bytes())
print('sealed',stage,limit,h.hexdigest())
