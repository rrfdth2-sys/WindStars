"""Archive only the two CPU observation streams. Keep the initial fixture stop separate from the completed replay."""
import sys,json,hashlib,lzma
from pathlib import Path
if not __debug__:raise SystemExit('enable assertions')
here=Path(__file__).resolve().parent
sha=lambda b:hashlib.sha256(b).hexdigest()
def put(k,b):
 with (here/k).open('xb')as f:f.write(b)
table={}
for i,key in enumerate(['host-stop','replay']):
 raw=(Path(sys.argv[i+1])/'cpu.jsonl').read_bytes()
 rows=list(map(json.loads,raw.splitlines()))
 assert rows[0]['empty'] and rows[0]['pin']['trace']==json.loads((here/'stream.json').read_bytes())['streamSHA256']
 assert rows[-1]['event']==['failure','end'][i]
 assert rows[-1]['n']==[444,600][i]
 assert all(r['event']in ['init','callback','solve','failure','end']for r in rows)
 assert not any(k in raw for k in (b'file:',b'://',b'payload',b'libfile_',b'Profile',b'@',b'sqlite'))
 packed=lzma.compress(raw,preset=6)
 put(key+'.jsonl.xz',packed)
 table[key]=dict(raw=sha(raw),rawBytes=len(raw),rows=len(rows),archive=sha(packed),bytes=len(packed))
put('native-streams.json',(json.dumps(table,indent=1)+'\n').encode())
print(table)
