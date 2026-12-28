"""Apply the isolated preview patch, reverse it, reapply and verify the complete tree."""
from pathlib import Path
import hashlib,json,os,shutil,subprocess,sys
from native import digest
assert __debug__
here=Path(__file__).resolve().parent
base='3a8ccc194980a9706a8b7b443d3d3ccf09ccb30b82b38595d233e1b09fc1e7c9'
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
def prepare(k,d):
 os.umask(0o077)
 assert not d.exists() and digest(k/'coach')==base
 cfg=json.loads((k/'result.json').read_bytes())
 assert cfg['source']==base and len(cfg['observed']['effective'])==57
 d.mkdir()
 root=d/'coach'
 shutil.copytree(k/'coach',root,symlinks=True)
 shutil.copyfile(k/'flags.json',d/'flags.json')
 patch=here/'return.patch'
 def change(reverse=False):
  cmd=['git','apply','--no-index','--whitespace=error-all']+(['--reverse'] if reverse else [])
  subprocess.run(cmd+['--check',patch],check=True,cwd=root)
  subprocess.run(cmd+[patch],check=True,cwd=root)
  assert subprocess.run(cmd+['--check',patch],stderr=subprocess.DEVNULL,cwd=root).returncode
  return digest(root)
 first=change()
 assert change(True)==base and change()==first
 files={str(x.relative_to(root)): [sha(k/'coach'/x.relative_to(root)),sha(x)] for top in root.iterdir() if top.name!='node_modules' for x in ([top] if top.is_file() else top.rglob('*')) if x.is_file() and x.read_bytes()!=(k/'coach'/x.relative_to(root)).read_bytes()}
 assert sorted(files)==['src/preview/m04-tour/guide.ts','tools/m04-69.mjs']
 pin=json.loads((root/'tools/m04-69.mjs').read_text().split('const proof=',1)[1].split('\nfunction attachRidge',1)[0])['files']
 assert len(pin)==78 and all(sha(root/key)==value for key,value in pin.items())
 cfg.update(baseSource=base,source=first,sourceDiff=files)
 (d/'result.json').write_text(json.dumps(cfg,indent=1)+'\n')
 result=dict(base=base,candidate=first,files=854,pins=len(pin),flags=57,changed=files,patch=sha(patch),rollback=base,reapplyIdentical=True,rejectedDuplicate=True)
 (d/'stage.json').write_text(json.dumps(result,indent=1,sort_keys=True)+'\n')
 print(json.dumps(result))
if __name__=='__main__':prepare(*(Path(x).resolve() for x in sys.argv[1:]))

