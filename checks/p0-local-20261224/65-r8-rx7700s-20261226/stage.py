"""Allow-list the four bundled command outputs and their numeric receipts; do not copy logs or profiles."""
import json,hashlib,sys,re
from pathlib import Path
assert not sys.flags.optimize
root=Path(sys.argv[1])
assert root.is_dir() and len(root.parts)==1
jobs=['turn62','turn65','dash62','dash65']
sha=lambda b:hashlib.sha256(b).hexdigest()
assert all(j in jobs for j in sys.argv[2:])
def save(name,raw):
    with (root/name).open('xb') as f:f.write(raw)
def safe(raw):
    assert not re.search(rb'(?i)((?<![a-z])[a-z]:[\\/]|/Users/|/home/|/tmp/|localStorage|Bearer |data:image|#version 300|shaderSource|file://|cookie|\.zip|\.glb|\.ktx2|\.save\.)',raw)
    return json.loads(raw)
receipts={}
for job in sys.argv[2:]:
    kind,v=job[:-2],job[-2:]
    [source]=Path('WindStars-R8-65').glob(kind+'-'+v+'-*.json')
    data=source.read_bytes()
    d=safe(data)
    proof=Path(job+'-record.json').read_bytes()
    rec=safe(proof)
    assert rec['status']==0 and rec['result']==sha(data)
    assert d['engine'].startswith('ANGLE (AMD, AMD Radeon RX 7700S') and 'D3D11' in d['engine']
    assert d['entry']=='https://appassets.androidplatform.net/index.html'
    assert d['size']==[1280,720] and d['dpr']==1 and d['terrain'] and d['khr'] and d['warm']==(v=='65')
    assert d['sun']==10.35 and d['weather']==0
    if kind=='turn':
        assert d['quality']==1 and len(d['moves'])==24 and len(d['programs'])==28
        assert all(re.fullmatch('[0-9a-f]{64}',row[0]) for row in d['programs'])
    else:
        assert d['quality']==2 and d['walkBack'] and d['errors']==[]
        assert d['version']==v
        assert all(not isinstance(z,str) or len(z)<30 for r in d['rows'] for z in r.values())
    save(job+'.json',data)
    receipts[job]=rec
    print(job,sha(data),len(data))
save('command-receipts.json',(json.dumps(receipts,indent=1)+'\n').encode())
for name in ['prepare.py','export.py','run-cmd.py','stage.py','verify-steady.py','verify-turn.py','verify-dash.mjs','audit.py']:
    save(name,Path(name).read_bytes().replace(b'\r\n',b'\n'))
