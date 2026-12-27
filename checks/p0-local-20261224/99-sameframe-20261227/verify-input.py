"""Verify that the two tested launchers, their 98 receipts and the pre-existing
owner observer are identified by content. Do not copy web or source files."""
import json,sys,hashlib,subprocess
from pathlib import Path
if not __debug__:raise SystemExit('run without -O')
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
here=Path(__file__).resolve().parent
old,root,work=map(lambda q:Path(q).resolve(),sys.argv[1:4])
def load(p):return json.loads(p.read_bytes())
pin=load(here/'identity.json')
assert (here/'identity.json').read_bytes()==(old/'on.json').read_bytes()==(work/'on/result.json').read_bytes()
assert sha(old/'tower98.patch')==pin['patch'] and sha(old/'fixture.mjs')=='1af6ec165006e8f854b028079fa8508cfeccc8c2b3348ca234c65c0eb840a195'
assert sha(old/'shared.mjs')=='1d02e561b37adf60ebb9acf8ab2ed9390259a095deb19d0019921c020e0312f4'
assert load(work/'after/result.json')==load(old/'inputs.json')
out={'archive98':'891ca5fe0847d16efd8147cabe43cb54978698c9','pinMatch':True,'afterMatch':True,'verified':{}}
terrain={}
for k,runner in [('A',root/'original/runner'),('B',work/'on/runner')]:
 launcher=runner/'play.mjs'
 assert sha(launcher)==pin['launcher69' if k=='A' else 'launcher']
 cli=subprocess.check_output(['node',str(launcher),'--verify']).decode().strip()
 assert cli=='OK 100 '+pin['original' if k=='A' else 'web']
 path,=list((runner/'web/assets').glob('m02-render-owner-audit*.js'))
 a=path.read_text();i=a.index('ACTUAL MAIN CAMERA FRAME')
 start=a.rindex('.render=function',0,i)+8
 end=a.index(',Object.defineProperty',i)
 assert end-start==617 and 'requestRenderOwnerAudit' in a
 terrainPath,=list((runner/'web/assets').glob('p0-terrain59-*.js'))
 text=terrainPath.read_text();i=text.index('function ',text.index('52211'))
 j=text.index('return ',text.index('.pool.visible=!1',i))
 body=terrain[k]=text[i:j];assert len(body)==1260
 bodyID=hashlib.sha256(json.dumps(body).encode()).hexdigest()
 out['verified'][k]={'terrain':bodyID,'cli':cli,'launcher':sha(launcher),'existingOwnerObserver':sha(path),'wrapperChars':end-start}
assert out['verified']['A']['existingOwnerObserver']==out['verified']['B']['existingOwnerObserver']
# Source 69 and its tests build different minified local binding names.
# Pin the literal change, declaration and sole use. No other normalization.
from re import findall
assert [(i,x,y) for i,(x,y) in enumerate(zip(terrain['A'],terrain['B'])) if x!=y]==[(669,'U','j'),(891,'U','j')]
for k,key in [('A','U'),('B','j')]:
 assert findall(r'\b[Uj]\b',terrain[k])==[key,key]
 assert 'const '+key+'=b&&d&&m.near' in terrain[k] and 'w.hidden=!!'+key+'&&d.hidden' in terrain[k]
out['terrainOnlyDifference']={'length':1260,'offsets':[669,891],'identifier':['U','j'],'declarationAndUse':True}
print(json.dumps(out,indent=2))
