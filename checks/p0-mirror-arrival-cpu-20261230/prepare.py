"""Pin the previous unmodified host and splice adjacent timestamp reads at source statement boundaries."""
from pathlib import Path
import hashlib,sys,subprocess,shutil,re,json
assert __debug__
here=Path(__file__).resolve().parent
fixture,root,out=[Path(p).resolve() for p in sys.argv[1:4]]
direction=sys.argv[4]
assert direction in ('detail','check') and not out.exists()
def sha(b):return hashlib.sha256(b).hexdigest()
def piece(s,a,b):
 i=s.index(a);return s[i:s.index(b,i+len(a))]
def one(s,a,b):
 assert s.count(a)==1,a[:70]
 return s.replace(a,b)
meter='src/cartography/m02-full-world-perf.local.ts'
pins={'src/main.ts':'ef7cc22ccd2dd6a3885212f5bb96ba856edc47e78fba57d2c23f6963b4dda517',
 meter:'2dac4a856a44f67cb4cdaa7e7e5064cc85ff709351bd11e50a961fb112f0122e',
 'src/eco.ts':'1d28d433fb2a6cb27328d5bee877c16f45e47a5f626b7cdd6fb379b482ab0c62',
 'src/nature.ts':'5ce21918696aca8422e0d498dc2676e6870dda8907fb4727cb5fea0c511c7e86',
 'src/perf-travel.ts':'e119de0a71b59954c24ea056f5b153d1cfcc078de9c63e2867c567fefbba873c'}
assert all(sha((root/k).read_bytes())==v for k,v in pins.items())
src=(root/'src/main.ts').read_text()
assert (fixture/meter).read_bytes()==(root/meter).read_bytes()
driver=(fixture/'driver.ts').read_text()
assert sha(driver.encode())=='dbccc3ebaee3a7e5abec07c6be5ebd96baa64f9a3f05b277e873e19ac0e00da5'
assert sha((fixture/'bindings.ts').read_bytes())=='e0c75c4e2073d37857e3726fc6420da639f329f105ce23016ec4cfde49b44900'
assert '"mode": "A"'in driver and 'tripRecorder'not in driver
out.mkdir(mode=0o700)
(out/'node_modules').symlink_to(root/'node_modules',target_is_directory=True)
(out/meter).parent.mkdir(parents=True)
for k in (meter,'bindings.ts','clock.node','prefix'):shutil.copyfile(fixture/k,out/k)
# The two marks at line 136 distinguish meter.begin and meter.simBegin.
# At line 150 record simEnd before the existing host CPU sample.
cuts=[
 (119,'start'),(135,'loop setup'),(136.1,'meter.begin'),(136.2,'meter.simBegin'),
 (149,'simulation'),(150,'meter.simEnd'),(151,'existing host clock'),
 (155,'area and weather'),(157,'hero interpolation'),(158,'phys.draw'),(159,'follow'),
 (160,'phys.surface'),(172,'contact'),(177,'clouds'),(181,'details'),(186,'layer and range'),
 (187,'lod'),(188,'rail.restoreHero'),(198,'hero.update'),(202,'charge state'),
 (203,'game.fx.traceBlade'),(204,'rail.draw'),(205,'rail.updateUI'),(206,'game.fx.draw'),
 (207,'zone.tick'),(208,'court'),(209,'landmarks.animate'),(218,'sky.update'),(219,'world.cavern'),
 (220,'cascades.update'),(221,'game.wake.draw'),(222,'optics.update'),(223,'sky.setImmersion'),
 (224,'school.draw'),(225,'eco'),(226,'grass'),(227,'meter.renderBegin'),(228,'meter.end')]
if direction=='check':
 cuts=[c for c in cuts if c[0]<=150 or c[0]>=224]
 cuts=[(v,'other post-sim through school.draw' if v==224 else k) for v,k in cuts]
indices={v:i for i,(v,k)in enumerate(cuts)}
lines=driver.splitlines(keepends=True)
assert lines[118].lstrip().startswith('function render(now: number) {') and 'frameMeter!.end(now)'in lines[227]
original=''.join(lines[118:229])
for line in (158,159,160,187,188,189,203,204,205,206,207,208,209,210,219,220,221,222,223,224,225,226):
 assert lines[line-1] in src
assert 'const eco = undergrowth(scene)'in src and 'const grass = meadow(scene)'in src
for v,i in indices.items():
 if v==136.1:
  lines[135]=one(lines[135],'frameMeter!.begin(now);','frameMeter!.begin(now);cut('+str(i)+');')
 else:
  j=int(v)-1
  lines[j]=lines[j].rstrip('\n')+'cut('+str(i)+');\n'
timed=''.join(lines[118:229])
assert re.sub(r'cut\(\d+\);','',timed)==original and timed.count('cut(')==len(cuts)
assert timed.count('simulate(step);')==1 and 'renderer.render('not in timed
cfg=dict(direction=direction,labels=[k for _,k in cuts],driverLines=[n for n,k in cuts],pins=pins,
  originalRender=sha(original.encode()),timedRender=sha(timed.encode()),strippedIdentical=True,
  preparedDriver=sha(driver.encode()),bindings=sha((out/'bindings.ts').read_bytes()))
(out/'config.json').write_text(json.dumps(cfg,indent=2)+'\n')
init=(here/'clocks.ts.in').read_text()
init=one(init,'/* CLOCK_ORDER */','tw[j]=wall();tc[j]=cpu()'if direction=='detail'else'tc[j]=cpu();tw[j]=wall()')
init=one(init,'/* LABELS */',json.dumps(cfg['labels']))
s=driver.split(' const openMap=()=>{')[0]
s=one(s,original,init+'\n'+timed)
s+=piece(driver,' const timed=(stamp)=>{',' const signature=()=>')
select=piece(driver,'   const tabs=el("layerNav")','   selected.click()')
s+=one((here/'short.ts.in').read_text(),'/* SELECT */',select)
assert 'tick(i%2'not in s and 'new WorldCore'not in s
(out/'short.ts').write_text(s)
subprocess.run(['node','-e',"""
const ts=require('typescript'),fs=require('fs')
const r=ts.transpileModule(fs.readFileSync('short.ts','utf8'),{reportDiagnostics:true,compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}})
if(r.diagnostics.length)throw Error(JSON.stringify(r.diagnostics).slice(0,450))
fs.writeFileSync('short.mjs',fs.readFileSync('prefix','utf8')+'\\n'+r.outputText)
"""],cwd=out,check=True)
subprocess.run(['node','--check',out/'short.mjs'],check=True)
print('checked',direction,len(cuts),'timestamps and exact restoration',cfg['originalRender'])
