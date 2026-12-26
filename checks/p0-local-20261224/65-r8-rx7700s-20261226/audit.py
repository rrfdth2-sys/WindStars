"""Check the provenance and order of the raw measurements from the packaged entry points."""
from pathlib import Path
import hashlib,json,subprocess,sys
from datetime import datetime
assert not sys.flags.optimize
root=Path(__file__).resolve().parent
sha=lambda f:hashlib.sha256((root/f).read_bytes()).hexdigest()
load=lambda f:json.loads((root/f).read_bytes())
parse=lambda s:datetime.fromisoformat(s.replace('Z','+00:00'))
pins={'turn':'d200346fb32e410411dd3136021efb313f94c48504ca79a943dbc56ed91add1a','dash':'5bba53a82cc165903b7d7b13cb0aba40bb826ef37f23187b7d36da1c87f23cfa'}
receipts=load('command-receipts.json')
assert list(receipts)==['turn62','turn65','dash62','dash65']
times=[]
for job,rec in receipts.items():
    assert rec['status']==0 and rec['command']==pins[job[:-2]]
    assert rec['result']==sha(job+'.json')
    before,after=rec['before'],rec['after']
    times.append((parse(before['utc']),parse(after['utc']),job))
    busy=100*(1-(after['idle']-before['idle'])/(after['total']-before['total']))
    print(job,before['utc'],after['utc'],round(busy,2),'%',before['freeMiB'],after['freeMiB'])
for k,d in load('checks.json').items():
    times.append((parse(d['start']),parse(d['end']),k))
times.sort()
assert all(a<b for a,b,_ in times) and all(b<=c for (_,b,_),(c,_,_) in zip(times,times[1:]))
print('Non-overlapping sessions',[k for _,_,k in times])
for file in ['verify-steady.py','verify-turn.py','verify-dash.mjs']:
    cmd=['node'] if file.endswith('.mjs') else [sys.executable,'-B']
    subprocess.run(cmd+[str(root/file)],check=True,cwd=root)
print('PASS numeric checks only. Release HOLD.')
