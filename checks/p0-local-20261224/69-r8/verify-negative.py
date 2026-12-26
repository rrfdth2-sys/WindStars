"""Prove rejection using only new, isolated copies of the redacted evidence."""
import subprocess,sys,json,os
from pathlib import Path
assert __debug__ and len(sys.argv)==3, 'python3 verify-negative.py CHECKS65 NEW_SCRATCH'
os.umask(0o077)
h=Path(__file__).resolve().parent
base,out=[Path(k).resolve() for k in sys.argv[1:]]
out.mkdir()
for k in ['verify-web.mjs','web-coach.json','package-proof.json','first-open.json','turn.json','spawn.json','station.json']:
    (out/k).write_bytes((h/k).read_bytes())
def run():
    return subprocess.run(['node',str(out/'verify-web.mjs'),str(base)],stdout=subprocess.PIPE,stderr=subprocess.PIPE)
assert run().returncode==0
def probe(field,path,value):
    p=out/field
    start=p.read_bytes()
    data=json.loads(start)
    v=data
    for key in path[:-1]:v=v[key]
    assert v[path[-1]]!=value
    v[path[-1]]=value
    p.write_text(json.dumps(data))
    r=run()
    assert r.returncode!=0 and b'AssertionError' in r.stderr,(field,path,r.stdout[:250],r.stderr[:250])
    p.write_bytes(start)
    print('REFUSED',field,path)
probe('turn.json',['gl','shaderLogs'],260)
probe('spawn.json',['legacyAbsent'],False)
probe('spawn.json',['rows',5,'active'],7784)
probe('first-open.json',['status'],'COMPLETE')
probe('station.json',['timing','trusted'],False)
probe('station.json',['protectedKeys'],7)
probe('station.json',['rows',3,'blocked'],0)
probe('station.json',['frames',5,4],7784)
probe('station.json',['frames',5,3],0)
assert run().returncode==0
print('PASS 9 isolated negative checks and restored positive')
