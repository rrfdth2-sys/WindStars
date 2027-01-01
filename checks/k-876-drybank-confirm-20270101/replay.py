"""Create a corrected two-process tester in a fresh folder. No game or profile changes.
The recorded launch scripts and the first assertion failure remain byte-exact in this report.
"""
import sys,os,hashlib,subprocess,json
from pathlib import Path
if not __debug__:raise RuntimeError('enable assertions')
os.umask(0o077)
here=Path(__file__).resolve().parent
out=Path(sys.argv[1]).resolve()
if out.exists():raise SystemExit('select a new directory')
def read(name,digest):
 data=(here/name).read_bytes()
 assert hashlib.sha256(data).hexdigest()==digest
 return data.decode()
a=read('run.mjs','c055523a5f05ffc7cdd1ed5b07afb364d0a3a43876fb0e4b986104cf5a7c61c6')
b=read('transfer.mjs','332876bc7a6f6b1cb0d715ddf44e13b6cd7c63e61bd0ca0dbd8f88be71047302')
ra=read('run.py','3c9787d651301cf7e209aec13c6459ab077ba652625f34fee3605aeca1ffa48a')
rb=read('transfer.py','d6441db1aa23233c7cf0e559333fd689e55d5a6251f18789c923984b3e7d8dae')
# Stop normally after the old menu export and check the local frame against the natural starting pose.
a=a[:a.index(' assert(dist(source.p,out.main.p)<.12)')]+b[b.index(" assert(source.main.region===old.main.region"):b.index(" boot=1;doc=1;side='Seat'")]+"""
 await close()
 assert.deepEqual(loadFile(f),out)
 log('export-verified',{file:out.file,localError})
"""+a[a.index('\n}\ntry{\n log(\'driver\''):]
# No import code is needed in the first driver.
a=a[:a.index('const choose=async')]+a[a.index('async function execute()'):]
old="assert events[-1]['tag']=='closed' and events[-1]['closed'] and events[-1]['disconnected'] and not events[-1]['errors']"
new="""last=events[-2]
assert last['tag']=='closed' and last['closed'] and last['disconnected'] and not last['errors']
assert old['exit']==0 and events[-1]['tag']=='export-verified' and events[-1]['localError']<.12"""
hold="assert [r['location']for r in events if r['tag']=='hold']==['run.mjs:273:2']"
assert rb.count(old)==rb.count(hold)==1
rb=rb.replace(old,new).replace(hold,"assert all(r['tag']!='hold'for r in events)")
assert b.count("const fin=trail.at(-1)")==1
b=b.replace("const fin=trail.at(-1)","const fin=trail.at(-2)")
# At the optional town visit require exactly the separately verified wayfinding
# preference as the only extra key. All earlier steps still require zero extras.
pattern="keys.filter(k=>!k.startsWith('windstars.mirror-perf.127k.')).length"
test='assert(!s.pre2&&s.outside===0)'
assert b.count(pattern)==b.count(test)==1
b=b.replace(pattern,"keys.filter(k=>!Object.values(roles).includes(k)&&k!=='windstars.u01-g-copy-v2.wayfinding.1').length")
b=b.replace(test,"assert(!s.pre2&&s.outside===0&&s.more===(unlocked===2?1:0))")
assert 'dist(source.p,out.main.p)' not in a and 'localError' in a
out.mkdir(mode=0o700)
for name,source in [('run.mjs',a),('run.py',ra),('transfer.mjs',b),('transfer.py',rb),('identity.json',(here/'identity.json').read_text())]:
 f=out/name;f.write_text(source)
 if name.endswith('.mjs'):subprocess.run(['node','--check',f],check=True)
 if name.endswith('.py'):compile(source,name,'exec')
 print(hashlib.sha256(f.read_bytes()).hexdigest(),name)
