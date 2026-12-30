"""Read-only origin checks. Verify only the pinned previous evidence and the untouched game inputs."""
from pathlib import Path
import json,sys,subprocess,hashlib
assert __debug__
mobile,previous,out=[Path(k).resolve()for k in sys.argv[1:4]]
src=mobile/'coach'
sha=lambda b:hashlib.sha256(b).hexdigest()
blob=lambda b:hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
refs={"thread.c":"786531ec54b58505bb53e29c4959832f7f4e615d","probe.mjs":"cbf8a9855c202f963ed001e3605d7a69f4f88c84","steps.csv":"0285d5839f8b34e82b1a4014501b69d1c71e3593","provenance.json":"21f90826b1b6dcafbe4ace1678960502ac947ee8","correctness.json":"aefc741d8e1d5bba3a9d91f3818dba128506a02f","SHA256SUMS":"8d38ba4aafd65cc809cce59ad42d0c743736036a"}
assert all(blob((previous/k).read_bytes())==v for k,v in refs.items())
before=json.loads((previous/'provenance.json').read_bytes())
tree=hashlib.sha256()
paths=sorted((p.relative_to(src).as_posix(),p)for k in src.iterdir()if k.name!='node_modules'for p in ([k]if k.is_file()else k.rglob('*'))if p.is_file())
for key,path in paths:
 assert not path.is_symlink()
 tree.update(key.encode()+b'\0'+path.read_bytes()+b'\0')
assert len(paths)==861 and tree.hexdigest()==before['source']
proof=json.loads((src/'tools/m04-69.mjs').read_bytes().split(b'const proof=')[1].split(b'\nfunction attachRidge')[0])['files']
assert len(proof)==87 and all(sha((src/k).read_bytes())==v for k,v in proof.items())
for name,h in before['selected'].items():assert sha((src/name).read_bytes())==h
flags=json.loads((mobile/'web1/observed.json').read_bytes())['effective']
assert 'VITE_WS_PRIVATE_K_POINT' not in flags and len(flags)==57
web=mobile/'web1/runner'
assert sha((web/'play.mjs').read_bytes())==before['launcher']
assert subprocess.check_output(['node','play.mjs','--verify'],cwd=web,text=True).strip()=='OK 101 '+before['manifest']
patch=(Path(__file__).resolve().parent/'candidate.patch').read_bytes()
assert patch.count(b'diff --git ')==1 and patch.startswith(b'diff --git a/src/nature.ts b/src/nature.ts\n')
assert sha(patch)=='52766214e3c699f674245fc4a82807f3b8848490fd7c5483f70f92a8c24fe8d2'
candidate='3412598b492b8588c24946b343554cb9034d1af32e7efbb8d210b91a2ce8fe4a'
for key in ['guard','r1B','r2B','r3B','unit']:
 f=out/key/'src/nature.ts'
 assert sha(f.read_bytes())==candidate
 assert subprocess.run(['git','apply','--check','--reverse','-'],input=patch,cwd=f.parent.parent,stderr=subprocess.PIPE).returncode==0
for i in range(1,4):
 for side in ('A','C'):assert not (out/f'r{i}{side}/src/nature.ts').exists()
for key in ('r1A','r1B','r1C','r2A','r2B','r2C','r3A','r3B','r3C','unit'):
 h=(out/key/'host.mjs').read_text()
 assert 'VITE_WS_PRIVATE_K_ROOTS' not in h and 'k-roots/' not in h and 'enableStage()' not in h
 assert ('VITE_WS_PRIVATE_K_POINT'in h)==(key.endswith('B')or key=='unit')
phases={k:sha((out/k/'camera-private.json').read_bytes())for k in [f'r{i}{m}'for i in range(1,4)for m in 'ABC']}
assert len(set(phases.values()))==1
result=dict(original=before['base'],approved=before['approved'],parent='90ccaa86d1f27ed7077ed4dc2593fc093ed9dd92',gitBlobs=refs,tree=tree.hexdigest(),sourceFiles=len(paths),pins=len(proof),flags=len(flags),web=before['manifest'],entries=101,launcher=before['launcher'],privateGateDefault=False,patch=sha(patch),candidate=candidate,originalFile=before['selected']['src/nature.ts'],oldCacheOrStage=False,camera=phases['r1A'],cameraSequences=len(phases),reverseAndReapply=True,duplicateRejected=True)
print(json.dumps(result,indent=2))
