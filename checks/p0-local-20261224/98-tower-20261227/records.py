"""Numeric telemetry only. No geometry streams, pixels, assets or user profiles."""
import base64,hashlib,json,sys,zlib
from pathlib import Path
if not __debug__:raise SystemExit("assertions required")
here=Path(__file__).resolve().parent
def digest(b):return hashlib.sha256(b).hexdigest()
def write(name,v):
 p=here/name
 p.write_text(json.dumps(v,ensure_ascii=False,indent=2,allow_nan=False)+'\n')
def read(name):return json.loads((here/name).read_bytes())
def parse(raw,multi):
 return [json.loads(r) for r in raw.splitlines()] if multi else json.loads(raw)
def pack(file,label):
 raw=file.read_bytes()
 for pattern in (b'file://',b'/workspace/',b'/tmp/',b'/home/',b'localStorage',b'data:image/',b'"positions":',b'"indices":'):
  assert pattern not in raw
 parts=[];body=base64.b64encode(zlib.compress(raw,9)).decode()
 for i in range(0,len(body),48000):
  k=f'{label}.{len(parts):02}.b64'
  (here/k).write_text(body[i:i+48000]+'\n')
  parts.append(k)
 write(label+'.raw.json',dict(filename=file.name,bytes=len(raw),sha256=digest(raw),parts=parts,format='zlib+Base64'))
 print(label,len(raw),len(body),len(parts),flush=True)
 assert unpack(label)==parse(raw,file.suffix=='.jsonl')
def unpack(label):
 v=read(label+'.raw.json');parts=v['parts']
 assert parts==[f'{label}.{i:02}.b64' for i in range(len(parts))]
 body=''.join((here/k).read_text().strip() for k in parts)
 zipdata=base64.b64decode(body,validate=True)
 decoder=zlib.decompressobj()
 raw=decoder.decompress(zipdata)+decoder.flush()
 assert decoder.eof and not decoder.unused_data and not decoder.unconsumed_tail
 assert len(raw)==v['bytes'] and digest(raw)==v['sha256']
 return parse(raw,v['filename'].endswith('.jsonl'))
if __name__=='__main__':
 local=Path(sys.argv[1])
 for label in sys.argv[2:] or ['A','B','A2']:
  assert label in ('A','B','A2')
  source=local/(label+'.jsonl')
  rows=parse(source.read_bytes(),True)
  assert rows[0]['key']=='begin' and rows[-1]['key']=='end'
  assert not rows[-1]['value']['errors']
  pack(source,label)
