"""Copy only redacted tables. No project inputs, world vertices or personal saves."""
from pathlib import Path
import json,lzma,base64,re,sys
assert __debug__
src,run,dest=map(Path,sys.argv[1:])
def put(k,b):
 with (dest/k).open('xb')as f:f.write(b)
extra=['aligned.csv','inside.csv','roles.csv']
raw={k:(src/k).read_text()for k in extra}
payload=json.dumps(raw,separators=(',',':')).encode()
blob=base64.encodebytes(lzma.compress(payload,preset=4))
assert json.loads(lzma.decompress(base64.b64decode(blob)))==raw
assert len(blob)<41000
put('tables.xz.b64',blob)
for k in ['owners.csv','uses.csv','support.json','coverage.csv','adjacency.csv','identity.json','pair-leaders.csv','pair-union.csv','counts.csv','screen.json','lineage.json']:
 put(k,(src/k).read_bytes())
for k in ['route.json','census.log']:
 b=(run/k).read_bytes()
 assert b.endswith(b'\n') and b'file:/' not in b and not re.search(rb'(?<![A-Za-z0-9_-])/(?:[A-Za-z0-9_.-]+/)+',b)
 put(k,b)
print('extra tables',len(payload),'->',len(blob))
