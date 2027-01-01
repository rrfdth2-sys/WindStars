"""Pin new-run inputs using the prior published checks, without opening any existing profile."""
from pathlib import Path
import hashlib,json,sys
if not __debug__:raise SystemExit('enable assertions')
here=Path(__file__).resolve().parent
prior=Path(sys.argv[1]).resolve()
def digest(b):return hashlib.sha256(b).hexdigest()
def sha(path):return digest(path.read_bytes())
manifest=sha(prior/'SHA256SUMS')
assert manifest=='5dcd3826185a3900dc132a6dfcae2ff5b50c84cb2a81f3c4506b19290e008581'
for row in (prior/'SHA256SUMS').read_text().splitlines():
 h,p=row.split('  ')
 assert Path(p).name==p and sha(prior/p)==h
old=json.loads((prior/'origin.json').read_bytes())
o={k:old[k]for k in ('info','versions','oldVersion','previousStrict')}
land=json.loads((here/'survey.json').read_bytes())
for name,h in land['inputSHA'].items():
 if name in o['info']['inspect']:assert h==o['info']['inspect'][name]
 if name in old['sources']:assert h==old['sources'][name]
historic=json.loads((prior/'r571.json').read_bytes())
lineage=json.loads((prior/'lineage.json').read_bytes())
assert historic['run']=='k571flight'and historic['fallbackFrames']==23
assert lineage['web']==o['info']['web']and lineage['matchingHunks']==15
assert 'VITE_WS_PRIVATE_P0_FORGE_58' in lineage['enabled']
o.update(previous='8616b24596c7259ce79ee9f453144b86dcb2e37c',manifest=manifest,
 meadow=[0,115],heading=0,targetMetres=25.2,requiresFresh=True,old=historic,
 lineageFile=sha(prior/'lineage.json'),surveySHA=sha(here/'survey.json'),bodyRadius=.3,
 previousFlightUsedAsNewResult=False,previousExactXYZAvailable=False)
print(json.dumps(o,ensure_ascii=False,indent=1))
