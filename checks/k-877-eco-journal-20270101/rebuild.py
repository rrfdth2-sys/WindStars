"""Compare two completed direct builds. Optional fifth argument checks the retained EXDEV checkpoint only."""
from pathlib import Path
import hashlib,json,subprocess,sys
if not __debug__: raise SystemExit('enable assertions')
here=Path(__file__).resolve().parent
a,x,b,y=[Path(i).resolve()for i in sys.argv[1:5]]
assert len(set([a,b,x,y]))==4 and len(sys.argv)in (5,6)
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def js(p):return json.loads(p.read_bytes())
checks={}
for k in ['build.json','launcher.json','source.json','files.json','production/manifest.json','production/observed.json']:
 assert (a/k).read_bytes()==(b/k).read_bytes(),k
 assert (x/k).read_bytes()==(y/k).read_bytes(),k
 checks[k]=sha(x/k)
for old,new in [(a,x),(b,y)]:
 assert subprocess.check_output([sys.executable,'-B',here/'wiring.py',old,new])==(here/'wiring.json').read_bytes()
app='WindStars-Journal-20270101'
files=js(x/'files.json')
assert len(files)==121
n=0
for k,d in files.items():
 f=x/app/k;g=y/app/k
 assert not f.is_symlink()and not g.is_symlink()and not f.samefile(g)
 assert f.read_bytes()==g.read_bytes()and sha(f)==d
 n+=g.stat().st_size
head=js(here/'launcher.json')
for p in (x,y):
 assert subprocess.check_output(['node','play.mjs','--verify'],cwd=p/app,text=True).strip()=='OK 101 '+head['web']
if len(sys.argv)==6:
 trial=Path(sys.argv[5]).resolve()
 kit=b/'private-input/WindStars-DryBank-Integrated-Offline-20270101/kit/webA/runner'
 assert trial.stat().st_dev!=kit.stat().st_dev==y.stat().st_dev
 for k in ['source.json','production/observed.json']:
  assert sha(trial/k)==checks[k]
 assert (trial/'production/runner').is_dir()and not (trial/'production/proof.json').exists()
 assert not (trial/app).exists()
print(json.dumps(dict(scope='Two complete independent builds only. EXDEV attempt excluded.',source=head['source'],web=head['web'],filesComparedWithoutSharedInodes=len(files),runtimeBytes=n,originalAssets=70,metadata=checks,verifiedBoth=True),indent=1))
