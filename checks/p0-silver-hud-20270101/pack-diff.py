"""Create one source patch with the only changed integrity pin. Test both directions in a fresh two-file fixture."""
from pathlib import Path
import sys,hashlib,difflib,subprocess,json
src,new,old,guide,out=[Path(a).resolve()for a in sys.argv[1:]]
here=Path(__file__).resolve().parent
def h(p):return hashlib.sha256(p.read_bytes()).hexdigest()
data=json.loads((here/'source.json').read_text())
out.mkdir()
diff=[]
for name,(a,b) in data['changed'].items():
 assert h(src/name)==a and h(new/name)==b
 f=out/name;f.parent.mkdir(parents=True,exist_ok=True);f.write_bytes((src/name).read_bytes())
 diff+=list(difflib.unified_diff(f.read_text().splitlines(True),(new/name).read_text().splitlines(True),'a/'+name,'b/'+name,n=2))
path=here/'silver-hud.patch';path.write_text(''.join(diff))
def apply(*args):subprocess.run(['git','apply','--no-index','--whitespace=error',*args,str(path)],check=True,cwd=out)
for flags,k in [((),1),(('--reverse',),0)]:
 apply('--check',*flags);apply(*flags)
 for name,pair in data['changed'].items():assert h(out/name)==pair[k]
boards=json.loads(guide.read_text())
checks={f:[h(old/f),h(src/f)]for f in ('src/exploration/wayfinding.ts','src/cartography/wayfinding.ts','src/cartography/world.json','src/world/caverns.ts','src/cartography/galleries.ts','src/cartography/layout.ts','src/land.ts')}
print(json.dumps(dict(patch=h(path),size=path.stat().st_size,apply=True,reverse=True,oldGuideReport=h(guide),referenceBuild=boards['source'],referenceBoard=boards['boards'][0],referenceAndCurrent=checks),indent=1,ensure_ascii=False))
