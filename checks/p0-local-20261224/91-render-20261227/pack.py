"""Lossless local numeric telemetry only. Keep personal data, Web resources and pixel buffers out of git."""
import json,hashlib,base64,zlib,sys
from pathlib import Path
if not __debug__:raise SystemExit('assertions required')
here=Path(__file__).resolve().parent
def pack(path,out):
 raw=path.read_bytes()
 obj=json.loads(raw) if path.suffix=='.json' else [json.loads(r) for r in raw.splitlines()]
 assert all(k not in raw for k in [b'file://',b'/workspace/',b'/home/',b'/tmp/',b'WindStars-R8-69-Source849',b'localStorage'])
 v={'file':path.name,'bytes':len(raw),'sha256':hashlib.sha256(raw).hexdigest(),'zlibBase64':base64.b64encode(zlib.compress(raw,9)).decode()}
 p=here/(out+'.json')
 p.write_text(json.dumps(v,separators=(',',':'))+'\n')
 assert unpack(p)==obj
 print(out,len(raw),'->',p.stat().st_size)
def unpack(p):
 v=json.loads(p.read_bytes())
 raw=zlib.decompress(base64.b64decode(v['zlibBase64'],validate=True))
 assert len(raw)==v['bytes'] and hashlib.sha256(raw).hexdigest()==v['sha256']
 if v['file'].endswith('.jsonl'):return [json.loads(r) for r in raw.splitlines()]
 return json.loads(raw)
if __name__=='__main__':
 local=Path(sys.argv[1])
 pack(local/'survey/survey.json','survey.raw')
 pack(local/'pair/A.jsonl','partial-A.raw')
 if (local/'paired').is_dir():
  for side in 'AB':
   f=local/'paired'/(side+'.jsonl')
   if f.exists():pack(f,side+'.raw')
