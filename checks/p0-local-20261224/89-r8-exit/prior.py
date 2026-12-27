"""Recheck archived 85 acceptance and 86 rejected lifecycle diagnostics, never benchmark them."""
from pathlib import Path
import base64,csv,hashlib,json,subprocess,sys,zlib
if not __debug__:raise SystemExit('assertions required')
D=Path(__file__).resolve().parent
p=D.parent/'85-r8'
for script in ['audit.py','web-audit.py','crosscheck.py']:
    subprocess.run([sys.executable,'-B',script],cwd=p,check=True)
def h(b):return hashlib.sha256(b).hexdigest()
for label in ('A','B3'):
    raw=zlib.decompress(base64.b64decode((p/(label+'-trip.csv.zlib.b64')).read_bytes()))
    rows=list(csv.DictReader(raw.decode().splitlines()))
    assert len(rows)==4181 and rows[-4]['door']=='1'
    final=rows[-3:];assert all(r['door']=='0' and r['parts']=='21793' and r['cap']=='1' and r['leaves']=='0' for r in final)
    assert all(r['active']==('106' if label=='B3' else '7784') for r in final)
    print('P0-85',label,'closed tail',len(final),'steps',final[-1]['active'],'active')
if len(sys.argv)==2:
    p=Path(sys.argv[1])
    data=(p/'rejected.json').read_bytes();frames=(p/'rejected-frames.csv').read_bytes()
    assert h(data)=='bd3527b261a1c7e5006f99c8f4533d97fb77c7b7cf97265f6b21b22630c3223e'
    x=json.loads(data)
    assert h(frames)==x['framesCsvSHA256']=='3f26b148c4fc6438655859a7ba6e5110291f9b0fed7d641f23b4616a3a6e62b3'
    assert x['invalid']==[dict(id='A2',target='aisle',residualMm=331,limitExclusiveMm=135)]
    for label in ['B1','B2']:
        a=x['rows'][label];w=a['windows']['postClose'];lo,hi=w['absolute']
        assert not a['accepted'] and a['finalButtons']==['deploy'] and a['fallbackReasons']==['new-attachment']
        assert a['finalDeck'] and a['finalGround'] and a['finalCapsule'] and a['blocked']==2 and not a['finalPlate'] and not a['finalLock']
        r=[s for s in csv.DictReader(frames.decode().splitlines()) if s['arm']==label and lo<=int(s['step'])<=hi]
        assert lo==a['closedAt']+1 and hi-lo+1==84 and sum(int(s['steps']) for s in r)==84
        assert sum(int(s['trees']) for s in r)==85
        assert all(s['active']=='7784' and s['colliders']=='21793' and s['steps']==s['solverCalls'] and s['safe']=='1' for s in r)
        print('P0-86 rejected',label,lo,hi,'84 solves, 85 builds, 7784 active, deploy only')

