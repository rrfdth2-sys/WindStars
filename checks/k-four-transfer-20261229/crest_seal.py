"""Seal two isolated native runs. Only telemetry, input events and public test notes."""
import sys,hashlib,json,gzip,re,shutil
from pathlib import Path
if not __debug__:raise ValueError("assertions required")
base,patch,out=map(lambda x:Path(x).resolve(),sys.argv[1:])
src=Path(__file__).resolve().parent
out.mkdir(exist_ok=True)
sha=lambda b:hashlib.sha256(b).hexdigest()
def safe(b):
 assert not re.search(rb'(/work[s]pace/|/hom[e]/|libf[i]le_[a-zA-Z0-9]|githu[b]_pat_|----[-]BEGIN [A-Z]|Beare[r] [A-Za-z0-9]|passwor[d]=|"payload"\s*:|"saveSchemaVersion"\s*:|"worldId"\s*:)',b)
 return b
def dump(file,data):
 (out/file).write_bytes(safe((json.dumps(data,indent=2,ensure_ascii=False)+'\n').encode()))
def lines(p):
 return [json.loads(x) for x in safe(p.read_bytes()).splitlines()]
inv=dict(separate=True,notSameBuildEndToEnd=True,initialSave=False,game='63de75b59f15aaf1cebbc80daa60313360e010ab',
         adapter='18fb2ae629ff6ad5d2290439dd1d649812dd09e1',driver=sha((src/'crest.py').read_bytes()))
inv['patch']=sha((patch/'crest.patch').read_bytes())
(out/'crest.patch').write_bytes(safe((patch/'crest.patch').read_bytes()))
for tag,root in [('original',base),('patched',patch)]:
 runner=root/'run'
 log=(root.parent/(root.name+'.log')).read_text()
 assert 'Verified Four, 857 source files, 57 flags, original 101 Web files' in log
 assert log.count('LOCAL CREST MODULE')==int(tag=='patched')
 assert (runner/'actions.jsonl').read_bytes()==(base/'run/actions.jsonl').read_bytes()
 assert (root/'native.mjs').read_bytes()==(base/'native.mjs').read_bytes()
 assert (root/'bindings.ts').read_bytes()==(base/'bindings.ts').read_bytes()
 name='crest-'+tag
 record=safe((runner/'steps.jsonl').read_bytes())
 complete=json.loads((runner/'complete.local.json').read_bytes())
 assert complete['live'] and complete['solves']==complete['n'] and complete['trace']==sha(record) and 'END '+str(complete['n'])+' '+complete['trace'] in log
 assert complete['fresh'] and complete['controls']==sha((runner/'bindings.ts').read_bytes())
 val=sha((root/'input/src/game.ts').read_bytes())
 assert tag+' source '+val in log
 chunks=record.splitlines(keepends=True)
 assert len(chunks)==complete['n']
 members=[]
 for i in range(0,len(chunks),2300):
  f=name+'-%02d.jsonl.gz'%(i//2300+1)
  z=gzip.compress(b''.join(chunks[i:i+2300]),compresslevel=9,mtime=0)
  assert len(z)<501000
  (out/f).write_bytes(z)
  members.append(f)
 moves=safe((runner/'stick.jsonl').read_bytes())
 (out/(name+'-stick.jsonl.gz')).write_bytes(gzip.compress(moves,compresslevel=9,mtime=0))
 inv[tag]=dict(sourceCode=val,manifest=101,originalInputTree=complete['source'],controlSource=sha((root/'native.mjs').read_bytes()),
    complete=complete,steps=members,events=lines(runner/'events.jsonl'),keyboard=lines(runner/'keys.jsonl'),stickDigest=sha(moves))
(out/'crest-plan.jsonl').write_bytes(safe((base/'run/actions.jsonl').read_bytes()))
dump('crest-inputs.json',inv)
for tool in ['crest.py','crest_seal.py','crest_check.py']:
 if src!=out:shutil.copyfile(src/tool,out/tool)
