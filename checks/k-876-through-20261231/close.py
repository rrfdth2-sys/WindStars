"""Cross-check closed-session outputs with all original chunks. This writes no saved state."""
from pathlib import Path
import hashlib,json,lzma,sys,subprocess
if not __debug__:raise RuntimeError('Assertions required')
root=Path(__file__).resolve().parent
run=Path(sys.argv[1])
base=Path(sys.argv[2])/'brook'
app=Path(sys.argv[3])
def read(p):return json.loads(p.read_bytes())
def sha(b):return hashlib.sha256(b).hexdigest()
def source():
 tree=base/'coach';r=hashlib.sha256()
 names=sorted((p.relative_to(tree).as_posix(),p)for k in tree.iterdir()if k.name!='node_modules' for p in ([k]if k.is_file()else k.rglob('*'))if p.is_file())
 assert len(names)==876 and not any(p.is_symlink()for _,p in names)
 for name,p in names:r.update(name.encode()+b'\0'+p.read_bytes()+b'\0')
 return r.hexdigest()
identity=read(root/'identity.json')
closed=read(run/'complete.local.json')
assert read(run/'identity.json')==identity
assert 'Source and Web rechecked after session 0' in run.with_suffix('.log').read_text()
assert closed['source']==identity['source']==source()
assert closed['controls']==identity['bindings']==sha((run/'bindings.ts').read_bytes())
assert sha((app/'play.mjs').read_bytes())==identity['launcher']
assert subprocess.check_output(['node','play.mjs','--verify'],cwd=app,text=True).strip()=='OK 101 '+identity['web']
assert closed['live'] and closed['fresh'] and all(closed['buffers'])
parts=['ashore','south','raised','pickup','deck','down','low','dew']
p=read(root/'dew/audit.json')
assert parts==[s[0]for s in p['parts']]
assert closed['n']==closed['solves']==p['solves'] and closed['trace']==p['chain'] and closed['peer'][:16]==p['peer'] and closed['body']==p['body']
receipt={key:closed[key] for key in ['spawn','fresh','source','controls','trace','batches','live','n','solves','peer','keys','body','notes','saves','buffers']}
receipt['mode']='CPU only, empty in-memory game, no real save writes'
receipt['closedCleanly']=True
receipt['sourceAfter']=identity['source']
receipt['webAfter']=identity['web']
receipt['sha256']={}
for src,pack in [('steps','frames'),('events','events'),('keys','orders'),('stick','touch')]:
 h=hashlib.sha256();count=0
 for part in parts:
  d=root/part
  for block in read(d/'part.json')['chunks'].get(pack,[]):
   body=lzma.decompress((d/block['file']).read_bytes());h.update(body);count+=body.count(b'\n')
 assert h.hexdigest()==sha((run/(src+'.jsonl')).read_bytes()),src
 receipt['sha256'][src]={'lines':count,'raw':h.hexdigest()}
assert receipt['sha256']['steps']['raw']==p['chain']
assert receipt['sha256']['events']['lines']==p['events']
assert receipt['sha256']['keys']['lines']==p['keys']
assert receipt['sha256']['stick']['lines']==p['stickEvents']
orders=(root/'commands.jsonl').read_bytes()
if (root/'continue.jsonl').exists():orders+=(root/'continue.jsonl').read_bytes()
assert orders==(run/'actions.jsonl').read_bytes()
assert closed['batches']==orders.count(b'\n')
receipt['sha256']['commands']=sha(orders)
print(json.dumps(receipt,ensure_ascii=False,indent=2))
