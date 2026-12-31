"""Gather only sanitized callback streams, display text and receipts. No release files or profiles."""
from pathlib import Path
import sys,json,hashlib,gzip,base64,re
assert __debug__
short,projection,b,aCPU,bCPU,first,out=map(lambda s:Path(s).resolve(),sys.argv[1:])
h=lambda b:hashlib.sha256(b).hexdigest()
def load(p):return json.loads(p.read_bytes())
def save(name,value):
 s=json.dumps(value,indent=1,ensure_ascii=False)+'\n'
 assert not re.search(r'/(workspace|home|mnt|tmp)/|://|libfile[_-]|BEGIN (?:RSA |OPENSSH |EC |ENCRYPTED )?PRIVATE KEY',s)
 (out/name).write_text(s)
proof=load(b/'receipt.json')
assert h((first/'manifest.json').read_bytes())==h((b/'web1/manifest.json').read_bytes())=='00f99e1b0ff4f56c28e3e34edc7f667292412d011577a2c57f7dc96ac0acfb06'
runs=[load(p/'proof.json')for p in [first,b/'web1']]
assert all(x['typecheck']and x['source']==proof['source']and x['manifest']==proof['webB'] for x in runs)
assert (first/'observed.json').read_bytes()==(b/'web1/observed.json').read_bytes()
proof['webReceiptFile']=h((first/'manifest.json').read_bytes())
proof['buildWallSeconds']=[x['elapsedS']for x in runs]
proof['dom']={}
for tag,cpu in zip('AB',[aCPU,bCPU]):
 d=load(cpu/'trace-build.json');raw=(cpu/'dom.json').read_bytes()
 proof['dom'][tag]=dict(**d,document=h(raw),nodes=len(json.loads(raw)))
 assert d['raw']==proof['web'+tag]
 assert d['mode']=='stock'and d['flags']==57 and d['fixed']==70 and d['files']==101
 assert len(re.findall(rb'"src": "\./assets/index-[A-Za-z0-9_-]+\.js"',raw))==1
 if tag=='A':old=raw
 else:assert raw.replace(b'./assets/index-qOYvzeOH.js',b'./assets/index-GP0WrtUG.js')==old
 info=load(short/tag/'native.json')
 raw=(short/tag/'raw.jsonl').read_bytes()
 assert info['hash']==h(raw)
 assert not re.search(rb'/(workspace|home|mnt|tmp)/|://|libfile[_-]|BEGIN (?:RSA |OPENSSH |EC |ENCRYPTED )?PRIVATE KEY',raw)
 assert all(t[0] in {'frame','medium','hud','store','event','mark','edge','arrive','dest','rect'}for t in map(json.loads,raw.splitlines()))
 save(tag+'.json',info)
 (out/(tag+'.jsonl.gz.b64')).write_bytes(base64.b64encode(gzip.compress(raw,mtime=0))+b'\n')
save('build.json',proof)
save('projection.json',load(projection/'projection.json'))
