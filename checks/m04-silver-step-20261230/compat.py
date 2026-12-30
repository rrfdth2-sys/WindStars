"""Compare independent immutable inputs. No app writes or other build hooks."""
from pathlib import Path
import hashlib, json, subprocess, sys, os
if not __debug__:raise RuntimeError("Assertions required")
os.umask(0o077)
m,o,rd,md,bd,pd,out=map(lambda p:Path(p).resolve(),sys.argv[1:])
read=lambda p:json.loads(p.read_bytes())
pin=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
code=m/'coach'
def rows(src):
 return {f.relative_to(src).as_posix():f for parent in src.iterdir() if parent.name!='node_modules' for f in
          ([parent] if parent.is_file() else parent.rglob('*')) if f.is_file()}
def digest(items):
 h=hashlib.sha256()
 for k,f in sorted(items.items()):h.update(k.encode()+b'\0'+f.read_bytes()+b'\0')
 return h.hexdigest()
def guard(items):
 tool=items['tools/m04-69.mjs'].read_bytes()
 proof=json.loads(tool.split(b'const proof=')[1].split(b'\nfunction attachRidge')[0])
 assert all(pin(items[k])==sha for k,sha in proof['files'].items())
 return len(proof['files'])
original=rows(code)
assert digest(original)=='5e555ce4340155d08b940ce6112091f95efc8b890721011e19605da052fc4d49'
assert guard(original)==87
assert not out.exists()
out.mkdir()
patches=[rd/'roost.patch',bd/'bower.patch',pd/'perch.patch']
pins=list(map(pin,patches))
assert pins==['8285cc4126e53eca02c0a0766a174d4a2ed5f48011e55c54a666a45b3f64f425',
 'fdea4f43f1c0d40f805cf1110b16f81f8acb92e1ec2bde99131dcaabbc06e4e3',
 '01fec6cb0aaee40a45a1c31ffdc95d0ae354218e4573fb7536109655e3c23731']
assert pin(m/'delivery/WindStars-127K-Mirror-Perf-1.apk')=='6a990be8405edff03d64217997953863407b9178d3220b8c54fb6941e0e1f723'
web=['9c8b28240bb5d6fd607b879f7bce1aa63c57dcf2f8ad8165c42999d607e255ff','c90398396cc702ec975c0527931674b28113baca15b254b4bf2b4b9f980cdd55']
for runner,expected in zip([m/'web1/runner',o/'runner'],web):
 assert subprocess.check_output(['node','play.mjs','--verify'],cwd=runner,text=True).strip()=='OK 101 '+expected
assert read(md/'audit.json')==read(o/'audit.json')
old=read(md/'run.json');bs=read(bd/'after.json');ps=read(pd/'web.json')
assert old['path'][-1][0]==62 and old['path'][-1][4]
assert bs['states'][-1]['frame']==636 and '已收录' in bs['states'][-1]['route']
assert read(pd/'status.json')['exitCode']==124 and ps['path'][-1][0]==204
base=['src/preview/m04-tour/tea.ts','tools/m04-69.mjs']
hist={}
def overlay(k,stages):
 root=out/k
 for n in base:
  dst=root/n;dst.parent.mkdir(parents=True,exist_ok=True);dst.write_bytes(original[n].read_bytes())
 def apply(i,check=False,reverse=False,ok=True):
  r=subprocess.run(['git','apply','--no-index','--whitespace=error',*(['--check'] if check else []),
   *(['--reverse'] if reverse else []),patches[i]],cwd=root,capture_output=True)
  assert (r.returncode==0)==ok
  return r.stderr.decode()
 if stages==[1,2]:apply(2,True,ok=False)
 for idx in stages:apply(idx,True);apply(idx)
 items=original|rows(root)
 assert len(items)==864 and guard(items)==90
 block=apply(1 if stages==[0] else 0,True,ok=False)
 assert all(p in block for p in base)
 hist[k]=dict(digest=digest(items),files=len(items),pins=guard(items),diff=sorted(rows(root)),otherDirectApply=False,
              conflicts=base,reverseExact=True,patches=[patches[i].name for i in stages])
 for idx in reversed(stages):apply(idx,True,True);apply(idx,reverse=True)
 assert digest(original|rows(root))==digest(original)
 for idx in stages:apply(idx)
 assert digest(original|rows(root))==hist[k]['digest']
for key,indices in [('roost',[0]),('bower',[1]),('perch',[1,2])]:overlay(key,indices)
assert hist['roost']['digest']==read(md/'audit.json')['overlay']
assert digest(rows(code))==digest(original)
report=dict(source=digest(original),sourcePins=87,web=web,patches=dict(zip([p.name for p in patches],pins)),
 separate=hist,noMixedBuild=True,perchRequiresBower=True,priorOnly={
 'c647825':dict(record=pin(md/'run.json'),foot=old['path'][-1],productionLoop='HOLD'),
 'c29dc7d1':dict(record=pin(bd/'after.json'),frame=636,route=bs['states'][-1]['route'],lowAngle='HOLD'),
 '19246ae':dict(record=pin(pd/'web.json'),foot=ps['path'][-1],exit=124,perchVisibility='HOLD')})
(out/'compat.json').write_text(json.dumps(report,indent=1,ensure_ascii=False)+'\n')
print([(name,h['pins'],h['reverseExact'],h['otherDirectApply']) for name,h in hist.items()])
