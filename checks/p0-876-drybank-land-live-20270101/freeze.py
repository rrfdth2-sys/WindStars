"""Freeze exactly one completed session. No rerun and no browser required."""
import base64,gzip,hashlib,json,os,re,sys
from pathlib import Path
if not __debug__:raise RuntimeError('assertions required')
os.umask(0o077)
archive=Path(__file__).resolve().parent
orig=archive.parent/'p0-876-drybank-land-web-20270101'
session=Path(sys.argv[1])
sha=lambda b:hashlib.sha256(b).hexdigest()
lease=json.loads((session/'lease.json').read_bytes())
assert lease['attempts']==1 and lease['ran'] and lease['exclusive'] and lease['released']
assert lease['driver']==sha((orig/'game.mjs').read_bytes()) and lease['integrity']==sha((orig/'integrity.json').read_bytes())
text={k:(session/k).read_bytes().decode()for k in ('meta.json','web.jsonl','driver.log')}
meta=json.loads(text['meta.json'])
assert sha(text['web.jsonl'].encode())==meta['rawHash']
for item in meta.get('shots',[]):
    assert item['name']=='ravine'
    data=(session/'ravine.png').read_bytes()
    assert sha(data)==item['hash'] and len(data)==item['bytes']
for line in text.values():
    assert not re.search(r'/(workspace|home|mnt|tmp)/|file:///|libfile[_-]|PRIVATE KEY|gh[pous]_',line)
payload=json.dumps(text,ensure_ascii=False,separators=(',',':')).encode()
digest={k:[len(v.encode()),sha(v.encode())]for k,v in text.items()}
data=base64.encodebytes(gzip.compress(payload,compresslevel=9,mtime=0))
assert len(data)<41000
for name,s in [('lease.json',(session/'lease.json').read_bytes()),('session.gz.b64',data),
    ('raw.json',(json.dumps(digest,indent=1)+'\n').encode())]:
    with (archive/name).open('xb')as f:f.write(s)
print(digest,len(data))
