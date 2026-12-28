"""Apply to a new private copy of the tea walk candidate, reverse and reapply."""
from pathlib import Path
from probe import prior as base,rootsha as digest
import hashlib,json,os,sys,shutil,subprocess
assert __debug__
here=Path(__file__).resolve().parent
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
def run(b,w):
 os.umask(0o077)
 assert not w.exists() and digest(b/'coach')==base
 prior=json.loads((b/'result.json').read_bytes())
 assert prior['source']==base and len(prior['observed']['effective'])==57
 assert sha(b/'flags.json')=='c91cf318d2ae614a6bf620bfca201057ee93250dcb0185fa5fefad8587f31be1'
 w.mkdir();r=w/'coach';shutil.copytree(b/'coach',r,symlinks=True)
 shutil.copyfile(b/'flags.json',w/'flags.json')
 patch=here/'prism.patch'
 def apply(reverse=False):
  cmd=['git','apply','--no-index','--whitespace=error-all']+(['--reverse'] if reverse else [])
  subprocess.run(cmd+['--check',patch],check=True,cwd=r)
  subprocess.run(cmd+[patch],check=True,cwd=r)
  assert subprocess.run(cmd+['--check',patch],cwd=r,stderr=subprocess.DEVNULL).returncode!=0
  return digest(r)
 first=apply()
 assert apply(True)==base and apply()==first and digest(b/'coach')==base
 def files(path):
  return {str(x.relative_to(path)):sha(x) for t in path.iterdir() if t.name!='node_modules' for x in ([t] if t.is_file() else t.rglob('*')) if x.is_file()}
 before=files(b/'coach');after=files(r)
 delta={k:[before.get(k),after.get(k)] for k in sorted(before.keys()|after.keys()) if before.get(k)!=after.get(k)}
 assert (len(before),len(after))==(856,857)
 assert sorted(delta)==['src/preview/m04-d/ridge.ts','src/preview/m04-tour/prism.ts','src/preview/m04-tour/tea.ts','tools/m04-69.mjs']
 def pins(root):return json.loads((root/'tools/m04-69.mjs').read_text().split('const proof=',1)[1].split('\nfunction attachRidge',1)[0])['files']
 a=pins(b/'coach');x=pins(r)
 assert len(a)==81 and len(x)==82 and {k:v for k,v in a.items() if k not in delta}.items()<=x.items() and all(sha(r/k)==v for k,v in x.items())
 prior.update(baseSource=base,source=first,sourceDiff=delta,sourceFiles=len(after))
 (w/'result.json').write_text(json.dumps(prior,indent=1)+'\n')
 record=dict(parent=base,candidate=first,files=len(after),changed=delta,patch=sha(patch),flags=sha(w/'flags.json'),effective=57,pins=len(x),previousPinsRetained=sum(x.get(k)==v for k,v in a.items()),rollback=base,duplicateRefused=True,reapplyIdentical=True)
 (w/'stage.json').write_text(json.dumps(record,indent=1,sort_keys=True)+'\n')
 print(first)
if __name__=='__main__':run(*(Path(x).resolve() for x in sys.argv[1:]))

