"""Offline verification of the redacted checkpoint. Run in this directory."""
from pathlib import Path
from statistics import median
import json,hashlib,math,re,sys
assert __debug__
root=Path(__file__).resolve().parent
def scan(k):return json.loads((root/(k+'.json')).read_bytes())
proof=scan('identity')
a=scan('owners')
assert a['web']==proof['web'] and a['size']==[956,474]
assert proof['sources']==854 and proof['webFiles']==101 and proof['runtimeFiles']==17
frames=a['frames']
assert len(frames)==11 and a['steps']==162 and a['intervals']==27
for row in frames:
    assert row['totalNew']==sum(row['alloc'].values())
    assert row['totalSub']==sum(row['sub'].values())
    assert row['forgeCopy']==row['sub'].get('Forge',0)
    assert row['sameDestination']<=row['forgeCopy']
    assert row['sourceAlreadyCopiedInWindow']<=row['forgeCopy']
    assert row['totalSub']-row['forgeCopy']-row['sub'].get('return',0)==35280
    assert sum(sum(v.values()) for v in row['views'].values())==row['totalSub']+row['totalNew']
for key,stat in a['turns'].items():
    values=[r[key] for r in frames[1:]]
    assert (max(values),sum(values),median(values))==(stat['max'],stat['total'],stat['median'])
for label,info in a['ownersIncludingIdle'].items():
    name,kind=label.rsplit('-',1)
    assert info['bytes']==sum(t['alloc' if kind=='new' else 'sub'].get(name,0) for t in frames)
    assert info['bytes']==sum(info['attributes'].values())
assert a['turns']['forgeCopy']['total']==21194496 and a['turns']['totalSub']['total']==26995104
assert frames[5]['alloc']['batch']==6511104
patch=(root/'candidate.patch').read_bytes()
assert set(re.findall(rb'^\+\+\+ b/(.*)$',patch,re.M))=={b'src/world/p0-terrain59.ts',b'src/world/p0-slots134.ts',b'tools/m04-69.mjs'}
early=sys.argv[1:]==['--builds-only']
assert early or len(sys.argv)==1
for mode in (('on','off') if early else ('on','off','reverse')):
    build=scan(mode)
    assert build['mode']==mode and build['patch']==hashlib.sha256(patch).hexdigest()
    assert build['base']==proof['base'] and build['baseRoot']==proof['source']
    assert build['types'] and build['assets']==70 and build['storage']==30 and build['reject']==6 and build['reachable']==29
    assert build['runtime']==proof['runtime'] and build['verify']=='OK 101 '+build['web']
    assert (build['web']==proof['web'])==build['identicalWeb']==(mode!='on')
    if mode!='on':assert build['launcher']==proof['launcher']
    if mode=='reverse':assert build['source']==proof['source'] and build['files']==854
if early:
    print('PASS: original attribution and on/off build evidence. No runtime result inferred.')
    sys.exit(0)
g=scan('guards')
assert g['peak']==52211 and g['partial']>0 and g['final']['warmRows']>0 and g['restore']==1
assert g['thrown']==2 and g['sourceReleased']==0 and g['released']==4 and g['tableReleased']==1
c=scan('timing')
for side in 'AB':
    s=c[side]
    assert s['info']['web']==scan('off' if side=='A' else 'on')['web']
    assert not s['info']['errors'] and not s['info']['glError'] and not s['info']['lost']
    assert s['info']['size']==[478,237] and s['info']['msaa']==4
    assert s['intervals']['steps']==6*s['intervals']['intervals'] and s['intervals']['steps']==round(60*s['intervals']['simSeconds'])
    assert len(s['frames'])==9
    for k,stats in s['turns'].items():
        def value(f):
            if k=='allBufferPlusForgeTexture':return sum(f['bytes'][j] for j in ('new','sub','table'))
            if k in f:return f[k]
            if k in f['ms']:return f['ms'][k]
            return f['bytes'][k]
        xs=sorted(value(f) for f in s['frames'][1:])
        assert len(xs)==stats['n'] and stats['p95']==xs[math.ceil(.95*len(xs))-1]
        assert round(median(xs),6)==stats['median'] and round(sum(xs),6)==stats['total']
    for f in s['frames']:
        assert f['draw']==sum(x[0] for x in f['passes'].values()) and f['tri']==sum(x[1] for x in f['passes'].values())
for x,y in zip(c['A']['frames'],c['B']['frames'],strict=True):
    assert (x['x'],x['yaw'],x['pitch'])==(y['x'],y['yaw'],y['pitch'])
    assert x['bytes']['forge']==32*y['bytes']['slots']
    assert x['bytes']['returnIndex']==y['bytes']['returnIndex']
for k in ('render','callback'):
    assert c['faster'][k]==sum(d[k]<0 for d in c['deltas'])
p=scan('pixels')
assert p['info']['web']==scan('on')['web'] and len(p['views'])>0
for v in p['views']:
    assert sum(t['draw'] for t in v['channels'].values())==v['draw']
    assert sum(t['tri'] for t in v['channels'].values())==v['tri']
    for k in ['main','mirror']:assert v['streams'][k]['words']==v['streams'][k]['count']*16
    for name,t in v['channels'].items():
        for i,j in [(0,1),(0,2),(1,2)]:
            key='ABA'[i]+str(i)+'ABA'[j]+str(j)
            assert (t['hashes'][i]==t['hashes'][j])==(t['comparisons'][key]['count']==0)
for f in root.glob('*.md'):
    for path in re.findall(r'\]\(([^)]+)\)',f.read_text()):
        if not path.startswith('https://'):assert (root/path).is_file(),path
print('PASS: original attribution, pinned builds, guards, timing and image evidence. Hardware NOT RUN.')

