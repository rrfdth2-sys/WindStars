"""Archive typed numerical receipts only. No pixels, per-draw payloads, scene or browser files."""
from pathlib import Path
import base64,hashlib,json,zlib,re,sys
if not __debug__:raise SystemExit("run without -O")
here=Path(__file__).resolve().parent
def digest(x):return hashlib.sha256(x).hexdigest()
def read(k):return json.loads((here/k).read_bytes())
def lines(b):return [json.loads(x) for x in b.splitlines()]
def save(k,d,check=False):
 b=(json.dumps(d,ensure_ascii=False,indent=2,allow_nan=False)+'\n').encode()
 if check:assert b==(here/k).read_bytes(),k
 else:(here/k).write_bytes(b)
def select(r,name):return [x['value'] for x in r if x['key']==name]
def guarded(b):
 for x in (b'/home/',b'/tmp/',b'/workspace/',b'file://',b'data:image/',b'"positions":',b'"indices":',b'"transient":',b'"look":[',b'"images":'):
  assert x not in b,x
 return b
def archive(path):
 assert re.fullmatch('(same|control|repeat|reverse)[.]jsonl',path.name)
 data=guarded(path.read_bytes());tag=path.parent.name+'-'+path.stem
 obj=lines(data);assert obj[0]['key']=='begin'
 assert all(x['key'] in ('begin','end','settings','frame','timing','independent') for x in obj)
 parts=[];enc=base64.b64encode(zlib.compress(data,9)).decode('ascii')
 for i in range(0,len(enc),44000):
  name=f'{tag}.{len(parts):02}.b64';parts.append(name)
  (here/name).write_text(enc[i:i+44000]+'\n')
 item=dict(label=tag,bytes=len(data),sha256=digest(data),parts=parts,frames=len(select(obj,'frame')),closed=bool(select(obj,'end')))
 assert decode(item)==obj
 return item
def decode(item):
 tag=item['label']
 assert re.fullmatch('(first|second|third)-(same|control|repeat|reverse)',tag)
 assert item['parts']==[f'{tag}.{i:02}.b64' for i in range(len(item['parts']))]
 enc=''.join((here/k).read_text().strip() for k in item['parts'])
 raw=base64.b64decode(enc,validate=True)
 dec=zlib.decompressobj();b=guarded(dec.decompress(raw)+dec.flush())
 assert dec.eof and not dec.unused_data and not dec.unconsumed_tail
 assert len(b)==item['bytes'] and digest(b)==item['sha256']
 obj=lines(b);assert len(select(obj,'frame'))==item['frames'] and bool(select(obj,'end'))==item['closed']
 return obj
if __name__=='__main__':
 p=Path(sys.argv[1])
 entries=lines(guarded((p/'entries.jsonl').read_bytes()))
 assert 1<=len(entries)<=3
 report=dict(format='zlib+Base64 JSONL',entries=entries,guard={},sessions=[])
 for run in ['first','second','third']:
  guard=p/(run+'-guard.jsonl')
  if not guard.exists():continue
  record=lines(guarded(guard.read_bytes()));report['guard'][run]=record
  for f in sorted((p/run).glob('*.jsonl')):report['sessions'].append(archive(f))
 assert len(report['sessions'])<=len(entries)
 save('raw.json',report)
 print([(x['label'],x['frames'],x['bytes'],x['closed']) for x in report['sessions']])
