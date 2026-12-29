"""Optional fourth style, never called by the ABC build. Same filesystem, new output only."""
import json,os,subprocess,sys,hashlib
from pathlib import Path
if not __debug__:raise RuntimeError('Assertions required')
out,dst=map(lambda p:Path(p).resolve(),sys.argv[1:])
app=out/'runner'
assert not dst.is_relative_to(out)
path=Path(__file__).with_name('idle-gap.css')
digest=lambda b:hashlib.sha256(b).hexdigest()
source=path.read_bytes()
check="""
const fs=require('node:fs'),assert=require('node:assert/strict')
const css=fs.readFileSync(process.argv[1],'utf8')
const t=require('esbuild').transformSync(css,{loader:'css',minify:true,target:'es2022'})
assert(!t.warnings.length)
const root=require('postcss').parse(t.code)
assert(root.nodes.length===1 && root.first.name==='media' && root.first.nodes.length===1)
const r=root.first.first
assert.equal(r.nodes.length,1);assert.equal(r.first.prop,'top')
assert.equal(r.first.value,'calc(min(18vh,7rem) + 55px)')
for(const t of ['#ws-full-perf-run:not([hidden])+#ws-full-perf-summary[hidden]',
 '#m02-rail-controls','#m02-unified-yard-controls','dialog[open]','>#toast:not(:has(>*))'])assert(r.selector.includes(t))
"""
subprocess.run(['node','-e',check,path],cwd=out/'coach',check=True)
def manifest(root):
 rows=[]
 for f in sorted((root/'web').rglob('*')):
  if f.is_file():
   rows.append(dict(name=str(f.relative_to(root/'web')),bytes=f.stat().st_size,sha256=digest(f.read_bytes())))
 assert len(rows)==101
 return digest(json.dumps(rows,ensure_ascii=False,separators=(',',':')).encode())
def verify(root):
 value=subprocess.check_output(['node','play.mjs','--verify'],cwd=root,text=True).strip()
 assert value=='OK 101 '+manifest(root)
 return value
key=manifest(app)
assert key=='de588435c3fb7df6c1aba94cc5b4010307407f9082affb439e2bd97371fcbf76'
dst.mkdir(mode=0o700)
for part in ['web','runtime']:
 for f in (app/part).rglob('*'):
  if not f.is_file():continue
  g=dst/f.relative_to(app)
  g.parent.mkdir(exist_ok=True,parents=True)
  assert not f.is_symlink()
  if f==app/'web/index.html':
   b=f.read_bytes()
   assert b.count(b'</head>')==1 and source not in b
   insertion=b'<style>'+source+b'</style>\n  '
   g.write_bytes(b.replace(b'</head>',insertion+b'</head>'))
   assert g.read_bytes().replace(insertion,b'')==b
  else:os.link(f,g)
launch=(app/'play.mjs').read_text()
old='R8-63-127K-Four-Triad-Private'
assert launch.count(key)==launch.count(old)==1
(dst/'play.mjs').write_text(launch.replace(key,manifest(dst)).replace(old,'R8-63-127K-Four-Gap-Private'))
checks=[verify(app),verify(dst),verify(app)]
assert manifest(app)==key and key!=manifest(dst)
data=json.loads((out/'rectangles.json').read_text())
assert data['candidateWeb']==key
samples={}
for m in data['lake']:
 # Old walking recorder rectangles only. Use its observed top and height, not the lake text position.
 w,h=m['viewport']
 if w<640 or h<360 or h>832 or w<=h:continue
 _,y,_,height=m['button']
 assert abs(y-min(.18*h,112))<.02 and height==46
 samples[str(w)+'x'+str(h)]=dict(priorButtonBottom=round(y+height,3),projectedOrdinaryTop=round(y+55,3),projectedGap=55-height)
assert len(samples)==3
r=dict(scope='Separate optional style. Projected CSS positions, no browser or gameplay. Excluded from ABC.',
       sha256=digest(source),bytesAdded=len(insertion),changedWebFiles=['index.html'],verify=checks,
       reference=data['plainWalkingBoundary'],predictions=samples,reverseHTMLExact=True,browser='NOT RUN')
(dst/'optional.json').write_text(json.dumps(r,ensure_ascii=False,indent=2)+'\n')
print(json.dumps(r,ensure_ascii=False))
