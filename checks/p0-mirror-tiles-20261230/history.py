"""Reduce only unmodified historical frames. Transfer links use (tile key, mesh identity)."""
import json,sys,hashlib
from pathlib import Path
assert __debug__
raw=Path(sys.argv[1]).read_bytes()
h=hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()
assert h=='cd821c2d35f0cfe8a7166bff8b4e8e0f3f898f0c'
q=json.loads(raw)
assert q['side']=='A' and q['software']=='SwiftShader' and q['settings'][0]==2
rec=[]
for r in q['frames']:
 if not r['enter']:continue
 keys={(k,mid)for k,mid,*_ in r['enter']}
 u=[b for b in r['uploaded']if tuple(b[:2])in keys]
 assert len(keys)==len(r['leave'])==7 and r['ecoSame']
 rec.append(dict(serial=r['serial'],gesture='walk'if r['walk']else str(r['px']),created=len(keys),released=len(r['leave']),cpuCreateMs=r['acquireCPU'],cpuReleaseMs=r['dropCPU'],gapMs=r['residual'],wallCreateMs=r['acquireWall'],wallSharePct=round(r['acquireWall']/r['residual']*100,2),buffers=len(u),linkedBytes=sum(b[3]for b in u)))
assert [r['linkedBytes']for r in rec]==[1236648,0]*3+[2622480]
print(json.dumps(dict(parent='e1592128d9bd891ff47b8ad5bf6f0bf437b20e93',file='checks/p0-137-meadow-20261228/trackA.json',blob=h,frames=rec),indent=2))
