"""Pinned compiled-entry check. Only QA doubles and in-memory streams, no device or real profile."""
import sys,subprocess,hashlib,json,os
from pathlib import Path
if not __debug__:raise SystemExit('enable checks')
base,rig,sdk,ecj,out=map(lambda x:Path(x).resolve(),sys.argv[1:])
here=Path(__file__).resolve().parent
assert not out.exists() and not out.is_relative_to(base)
sha=lambda b:hashlib.sha256(b).hexdigest()
h=lambda p:sha(p.read_bytes())
def run(*args,status=0):
 x=subprocess.run(args,cwd=out,capture_output=True,env=dict(PATH=os.environ['PATH'],HOME=str(out),TMPDIR=str(out),LANG='C.UTF-8'),timeout=40)
 if x.returncode!=status:
  print(str(x.stderr[-300:]),file=sys.stderr);raise RuntimeError(('unexpected exit',x.returncode,status))
 return x.stdout
def put(k,v):
 with (out/k).open('xb')as f:f.write(v if isinstance(v,bytes)else v.encode())
def info(k):return json.loads((out/k).read_bytes())
def edit(txt,changes):
 for a,b in changes:
  assert txt.count(a)==1,a
  txt=txt.replace(a,b)
 return txt
sources={'compiled.mjs':'2224062cc5b489b4122ca36b1ff9748bcde2343d2d8f5fc3feb6b3e68fbc4ced','wire.mjs':'5eebcdec1decd83036bbb9e9682a65d16ac4a0d2bb00ac3fc5ba1afefdb20588','ui.mjs':'628c8c89a9d2b07aa09455993408a7bcf41a5c14988e03b15664ed0aca9df710','ui.json':'9aa731e9b12748e19b3b029434dd403629f8e719b8609e5c2a9b0c31c19dd28f','PortRig.java':'d178f87b2e6e9a345e3a80c870d871965fc9f110a843f0d1fbd2ef8b2eac3898','Reject.java':'2625965f6abed068da86f605aa54758926a9a2013a728bac001ad1cb195ae488'}
assert all(h(rig/k)==v for k,v in sources.items())
assert h(sdk)=='4566663c3876e022b4fa4ced8c8697c4ab1688267f090114fd92d027b32e619b'
assert h(ecj)=='01f5a92ac19bb2b3bf85e295a68f2c73c264369109158b566ce9b490af982948'
assert (base/'android.json').read_bytes()==(here/'android.json').read_bytes()
m=json.loads((base/'android.json').read_text())
host=base/'AndroidProject';web=host/'app/src/main/assets';java=host/'app/src/main/java/art/windstars/realm'
def verify():
 assert {p.relative_to(host).as_posix():h(p)for p in host.rglob('*') if p.is_file()}==json.loads((here/'project-files.json').read_text())
verify()
out.mkdir();classes=out/'classes';classes.mkdir()
def compile8(*args):run('java','-Xmx160m','-jar',ecj,'-1.8','-proc:none','-encoding','UTF-8','-d',classes,*args)
compile8('-bootclasspath',sdk,java/'Game.java',java/'FrameTransfer.java')
original={p.relative_to(classes).as_posix():h(p)for p in classes.rglob('*.class')}
assert len(original)==16
prev='c0fb5bfd4628709bbc3461ce0abe12157bc0927561c21bfab7c96801d4a0831d'
previousBuild='DryBank-877-Journal-Straight'
# Adapt only the fixture offsets, identifiers and expected identities. Use the short travel fixture.
probe=edit((rig/'compiled.mjs').read_text(),[
 ('assets/index-DIXeZPBr.js',m['entry']),('221648900c099d87f2d744e1ef2709c19f53f819657a0df1edf014e115e31e7a',m['entrySHA']),
 ('function Kf()','function ap()'),('const y5=x0','const x5=L0'),('728787','733137'),('743645','747919'),('731388','735738'),('731402','735752'),
 ('const j2=Kf();','const q2=ap();'),('j2 as androidTrace876,Zf as attachFrameRecorder','q2 as androidTrace876,rp as attachFrameRecorder'),
 ('D877-A06',m['recorder']),(prev,m['source']),('[[false,100],[true,4]]','[[true,4]]')])
assert probe.count(previousBuild)==2
put('compiled.mjs',probe.replace(previousBuild,m['build']))
for k in ('ui.mjs','ui.json','PortRig.java'):put(k,(rig/k).read_bytes())
for k in ('reader/read-trace.mjs','reader/check-report.mjs','observer/android-port.mjs'):put(Path(k).name,(base/'android-kit'/k).read_bytes())
put('Reject.java',edit((rig/'Reject.java').read_text(),[
 ('"D877-A06","D876-A04"','"D878-A06","D877-A06"'),
 (prev+'","e1974c08bdba785d4a2599d4f8e4ab5016b7f95a7024aced96cec6887e9bc947',m['source']+'","'+prev),
 (previousBuild+'","DryBank-876-P1-Terrain',m['build']+'","'+previousBuild)]))
compile8('-classpath',classes,out/'PortRig.java',out/'Reject.java')
assert all(h(classes/k)==v for k,v in original.items())
put('wire.mjs',edit((rig/'wire.mjs').read_text(),[("['synthetic-manual','synthetic-landing']","['synthetic-landing']"),("D877-A06",m['recorder'])]))
raw=run('node','compiled.mjs',web,out,out);put('compiled.json',raw);r=json.loads(raw)
assert r['input']==m['entrySHA']and r['matchingCases']==len(info('ui.json')['tests'])==28 and r['noticesEqual']
sample,=r['samples']
assert sample['kind']=='synthetic-landing' and sample['frames']==4
test=out/'synthetic-landing.json';assert h(test)==sample['sha256']
run('node','wire.mjs',classes,out,out/'wire.json')
transfer,=info('wire.json')['results']
assert transfer['javaByteEqual']and transfer['sha']==h(test)and transfer['bytes']==test.stat().st_size
assert transfer['replies']==['next','picker','written']and len(transfer['commands'])==2
assert transfer['streamFailuresChecked']==['null','write','flush','close']
reject=json.loads(run('java','-Xmx96m','-cp',classes,'art.windstars.realm.Reject',test))
assert len(reject)==6 and all(reject.values())
read=json.loads(run('node','read-trace.mjs',test,status=2))
assert read['gameplayIntervals']is None and 'test-fixture'in read['issues']
old=rig/'fixtures/synthetic-landing.json';assert h(old)=='47c5186506527ac561a59dc1d289bcf4beba973911b521a947ee271974aab162'
run('node','check-report.mjs',old,status=1)
run('node','read-trace.mjs',old,status=1)
verify()
print(json.dumps(dict(scope='compiled 878 recorder in mock DOM + Node port + Java transfer in memory. No real touch, Android or device metrics',source=m['source'],input=m['entrySHA'],
 fixtures=sources,classes=original,api35=h(sdk),compiler=h(ecj),tests=info('ui.json')['tests'],syntheticSample=sample,
 legacyA06ReaderRefused=True,invalidHeader=reject,readerExit=2,issues=read['issues'],gameplayIntervals=None,
 whenIdle=dict(running=False,waiting=False,gpu=False,targetReads=0,userAgentReads=0),separatePorts=True,retainedRawAgent=False,
 nativePicker='NOT RUN',gradle=False,package=False,device='NOT RUN'),indent=1,ensure_ascii=False))
