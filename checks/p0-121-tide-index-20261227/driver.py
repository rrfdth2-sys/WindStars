"""Generate a separate observer without changing the 63 installation."""
import sys,shutil,hashlib
from pathlib import Path
from raw import sha, pin
h,s,src,d=map(Path,sys.argv[1:5]);mode=sys.argv[5]
assert mode in ['trace','count','boundary']
check=pin(h,s)
here=Path(__file__).resolve().parent
assert sha((src/'yard.mjs').read_bytes())=='bc733b5d4f5f1815a9eabd6b978c3d9902614ae26536f6acf599dece77e22706'
assert sha((src/'host.ts').read_bytes())=='ec3698a99b01d1c6524917e3342c70f653506d7b13c0cc9814f253b4599770ef'
assert sha((src/'input.json').read_bytes())=='490c5db22ec7ac2588ca9def9423b325d71fcd6d05c278e2fe74b3f579d719a6'
code=(src/'yard.mjs').read_text()
def once(a,b):
 global code
 assert code.count(a)==1,a
 code=code.replace(a,b)
def get(p):return (here/p).read_text()
once('const v = await createServer({','const trace121='+str(mode!='count').lower()+';\nconst v = await createServer({')
once("      name: 'pinned-r8-world',", "      name: 'pinned-r8-world',\n"+get('hooks.js'))
once('  phys = new Physics();','  const blank121=new globalThis.__r121.ColliderSet();const earlier121=blank121.raw.coSetTranslation;blank121.free();phys = new Physics();')
once('  const tick = (n = 1, poseEvery = 1) => {',"  let snap121,scope121='setup';\n  const tick = (n = 1, poseEvery = 1) => {")
once('      const cpu0=process.threadCpuUsage(),time0=performance.now();', "      scope121='simulate';\n      const cpu0=process.threadCpuUsage(),time0=performance.now();")
once('      rail.updateUI();observe();', "      scope121='ui';rail.updateUI();scope121='observe';observe();scope121='pose';")
once('      const a = status();\n      if (a) {','      snap121();\n      const a = status();\n      if (a) {')
once('const p=game.p,platform=feet(p);','const p=game.p,platform=report.ticks<=24?feet(p):null;')
code=code[:code.index("  tick(48,6);capture('ready');")]+get('start.js')+get('end.js')+'\n}\n\n'+code[code.rindex('} catch (e) {'):]
if mode=='boundary':
 from barriers import adapt
 code=adapt(code)
d.mkdir()
for name in ['input.json','host.ts']:shutil.copyfile(src/name,d/name)
(d/'yard.mjs').write_text(code)
print(mode,sha(code.encode()),check['source'],flush=True)
