"""Read-only check of the new short native runs and their separately archived controls."""
from pathlib import Path
from hashlib import sha256
import gzip
import json
import math

if not __debug__:
    raise RuntimeError('Run without -O')
ROOT=Path(__file__).resolve().parents[2]
T=ROOT/'tests/c03-quad'
F=ROOT/'forge/c03-quad'
P=ROOT/'checks/c03-quad-20261229'
OLD=P.parent/'c03-combo-20261229'
AIM=P.parent/'c03-longframe-20261229'
def h(b): return sha256(b).hexdigest()
def read(p): return json.loads(p.read_bytes())
def unpack(p,name):return json.loads(gzip.decompress((p/(name+'.json.gz')).read_bytes()))
s=read(P/'source.json')
r=read(P/'runs.json')
v=s['versions']
b=read(P/'build.json')
assert s['parent']==v['0']['source']=='701134f53f37cf41fa780dfdae29f68c993b82c45a9e05a4eceec47e783717ae'
assert s['source']==v['15']['source']==b['source']=='b57c64a137554967d80c07ec2a419f680fefb4af2967026cba1e0c0c3245e334'
assert (s['files'],s['pins'],s['unchanged'],s['directedEdges'],s['stageVerified'])==(857,83,854,64,True)
assert len({q['source'] for q in v.values()})==16
assert set(s['changed'])=={'src/main.ts','src/game.ts','tools/m04-69.mjs'}
assert s['gameDLines']==[773,818,830] and r['gameChangesRelativeToCombo']==[811,856,868]
prior=read(OLD/'source.json')
for k,a in prior['versions'].items():
    assert a['source']==v[k]['source'] and a['game']==v[k]['game'] and a['proof']==v[k]['proof']
assert v['8']['source']==read(AIM/'source.json')['source']
assert read(AIM/'entry-diff.json')==read(P/'entry-diff.json')
assert all(entry['main']==v['8' if int(k)&8 else '0']['main'] for k,entry in v.items())
assert h((F/'quad.patch').read_bytes())==s['patch']=='1a9a9ffd90d748c8a6db68852aafbade774307bcb52f401fbcf1f9d6918d16a3'
for name,flag in [('cue',1),('corner2',2),('wall-jump',4),('tap-aim',8)]:
    file='drop-'+name+'.patch'
    raw=(F/file).read_bytes()
    assert h(raw)==s['patches'][file]
    assert v[str(15^flag)]['game'].encode() in raw
    assert v['15']['game'].encode() in raw
    assert (b'+++ b/src/main.ts' in raw)==(flag==8)
assert b['verified']=='OK 101 01f37f28c3a75cd0cd1179f24f0bf39033cd682602745a1e5342adce8bacf1ce'
assert b['typecheck'] and (b['storage'],b['rejected'],b['chunks'],b['reachable'])==(30,6,29,29)
assert b['static']==70 and b['webByteDelta']==1730 and len(b['mounts'])==7 and set(b['mounts'].values())=={1}
for k in ['staticDigest','runtime','model','observed']:
    assert b[k]==read(AIM/'receipt.json')[k]
for name,expected in r['tests'].items():
    path=(T.parent/'c03-longframe' if name=='replay.py' else T)/name
    assert h(path.read_bytes())==expected
records={}
for key,size in [('right',102),('left',114),('old-cancel',196),('cancel',196),('match',315)]:
    meta=r['current'][key]
    raw=gzip.decompress((P/(key+'.json.gz')).read_bytes())
    assert h(raw)==meta['raw']
    d=records[key]=json.loads(raw)
    assert len(d['events'])==meta['events'] and len(d['rows'])==meta['steps']==size
    version='7' if key=='old-cancel' else '15'
    if key=='match':
        assert d['source']==s['source'] and d['bindings']==meta['bindings']
        continue
    c=d['config']
    assert c['adapted']==meta['bindings'] and c['hostUsed']==meta['host']
    assert c['source']==v[version]['source'] and c['main']==v[version]['main'] and c['game']==v[version]['game']
    assert c['block']=='c140dc80df6cbcd83a4411decf8f45b9d78f7246dcb82ce5b169a6a3cbb86f48'
    assert c['cases']==r['tests']['cases.inc']
    assert d['initial']==19630
    assert all(q['n']==i==q['solver'] and q['buffers']==[True,True] for i,q in enumerate(d['rows'],1))
    assert d['frames'][-1]['fixed']==size
    assert all(f['dt']==min(f['ms']/1000,0.1) and f['n']-f['from']<=6 for f in d['frames'])
for key,name,ms,anim in [('right','TapAim-stall',350,'dodge'),('left','TapAim-q-stall',600,'lunge')]:
    d=records[key]
    control=unpack(AIM,name)
    for k in ('events','frames','stages','rows'):
        assert d[k]==control[k][:len(d[k])]
    long=[f for f in d['frames'] if f['ms']>100]
    assert [(f['ms'],f['from'],f['n']) for f in long]==[(ms,60,66)]
    assert {e['n'] for e in d['events']}=={60}
    assert d['rows'][60]['anim']==anim
    print(key,ms,'ms',d['stages'][0]['delta'])
right=records['right']
assert right['rows'][-1]['facing']==0
assert unpack(AIM,'D-split')['rows'][101]['facing']!=0
assert records['left']['rows'][60]['facing']==math.pi/2
old,new=records['old-cancel'],records['cancel']
for key in ('events','frames','stages','rows'):
    assert old[key]==new[key]
at={q['n']:q for q in new['rows']}
assert at[72]['hold']>0 and at[73]['hold']==-1 and at[73]['anim']=='idle' and at[73]['hint']=='已取消'
assert all(not at[k]['queue'] and at[k]['attackOwner'] is None for k in range(73,85))
assert [e['n'] for e in new['events'] if e['args'][3]=='down']==[60,84,97,134,156]
assert at[85]['anim']==at[101]['anim']=='slash1' and at[102]['anim']=='dodge'
assert at[135]['anim']==at[160]['anim']=='lunge' and at[161]['anim']=='dodge'
assert at[196]['anim']=='idle'
print('Normal cancellation matched at 73, 102, 161')
a=records['match']
ref=unpack(OLD,'match')
for k in ('start','events','rows','shapes','beforeArm','steps'):
    assert a[k]==ref[k],k
assert all(q['t']==i and q['closed'] and not q['climb'] and not q['glide'] for i,q in enumerate(a['rows'],1))
assert a['rows'][253]['wall'] and a['rows'][254]['anim']=='sprint' and a['rows'][300]['anim']=='jump'
print('Original slope matched, 315 steps')
# Re-read the prior controls without rerunning their long routes. Check that
# no recorded event exercises the new touch-only Q / dodge capture.
for k,meta in r['archivedOnly'].items():
    assert h((OLD/(k+'.json.gz')).read_bytes())==meta['archive']
    previous=unpack(OLD,k)
    events=previous.get('events',previous.get('inputs'))
    assert sorted({e['control'] for e in events})==meta['controls'] and len(events)==meta['events']
    assert set(meta['controls']).isdisjoint({'Q','dodge'})
    rows=previous['rows']
    if k=='cadence':
        assert [(b['tick'],b['enemy']) for a,b in zip(rows,rows[1:]) if b['enemy']!=a['enemy']]==[(667,76),(687,52),(712,23),(748,-11)]
    if k=='head': assert [q['t'] for q in rows if q['climb']]==[239,248]
    if k=='jump406': assert rows[405]['wall'] and rows[406]['anim']=='jump'
    if k=='jump443': assert not rows[442]['wall'] and rows[443]['glide']
assert sum(len(x['rows']) for x in records.values())==923
assert sum(len(x['events']) for x in records.values())==52
print('New native runs only: 923 steps, 52 events. Archived hits and walls are not new gameplay runs.')
print((P/'render-status.log').read_text().strip())
print('Manual, Windows, Android NOT RUN. HOLD.')
