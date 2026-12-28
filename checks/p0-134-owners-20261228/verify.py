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
# Recalculate the continuous window and the main-thread accounting from
# redacted per-frame records. Do not infer speed from eight upload deltas.
from datetime import datetime
receipts=scan('sessions')
sessions=receipts['sessions']
prior=None
for key in ('clockB','clockA','pictures'):
    r=sessions[key]
    assert not r['exit'] and not r['otherProfilesAtStart'] and not r['remainingProfiles']
    assert r['rightDragMoves']==(2 if key=='pictures' else 8)
    start,end=map(datetime.fromisoformat,(r['start'],r['end']))
    assert start<end and (prior is None or prior<=start)
    prior=end
    init=r['init']
    assert init==sessions['clockA']['init'] and init['dpr']==1 and init['offline'] and init['fresh']
    assert init['vehicles']==5 and init['lifts']==init['switches']==2 and init['buffers']==[True,True]
    assert init['prevented'] and not init['routable'] and init['bone']==65 and init['clips']==28
assert g['first']['prepared']==g['first']['count']*64<52211*64==g['final']['prepared']
assert g['selected']*16==g['compared'] and g['stockReleased']==4 and g['unsupported']==4 and g['forcedOriginal']==7
for side in 'AB':
    info=c[side]['info']
    assert info['launcher']==scan('on' if side=='B' else 'off')['launcher']
    assert info['depth']==24 and 'SwiftShader' in info['gpu']
    assert info['settings']==c['A']['info']['settings'] and info['settings'][:5]==[2,True,True,9.1,0]
    raft=c[side]['intervals']
    series=receipts[side]
    frames=c[side]['frames']
    assert [f['x'] for f in frames]==[0,49,147,245,294,245,147,49,0]
    assert [x['serial'] for x in frames]==sorted(set(x['serial'] for x in frames))
    first=frames[0]['serial'];last=frames[-1]['serial']
    assert last<=sessions['clock'+side]['endFrame']
    rows=series['continuous']
    assert series['columns']==['serial','steps','rafMs','solverCalls','draw','tri']
    assert [r[0] for r in rows]==list(range(first+1,last+1))
    assert all(r[1]==r[3] and r[2]>0 for r in rows)
    assert raft['steps']==sum(r[1] for r in rows)
    wall=sum(r[2] for r in rows)/1000
    assert round(wall,6)==raft['wallSeconds'] and round(raft['steps']/60/wall,7)==raft['simulatedPerWallSecond']
    raf=sorted(round(r[2],3) for r in rows)
    assert raft['rafMs']==dict(n=len(raf),median=round(median(raf),6),p95=raf[math.ceil(.95*len(raf))-1],total=round(sum(raf),6))
    for f,d in zip(frames,series['samples'],strict=True):
        assert d['serial']==f['serial'] and f['steps']==d['fixed']==d['solverCalls']
        assert d['ownerSteps']-series['samples'][0]['ownerSteps']==sum(r[1] for r in rows if r[0]<=d['serial'])
        if d['serial']!=first:
            row=rows[d['serial']-first-1]
            assert row[1]==f['steps'] and row[4:]==[f['draw'],f['tri']]
        cpu,elapsed=d['cpuUs'],d['wallUs']
        assert sorted(cpu)==cpu and sorted(elapsed)==elapsed and cpu[0]>=0 and elapsed[0]>=0
        assert f['ms']==dict(render=(cpu[3]-cpu[0])/1000,callback=cpu[4]/1000,
                             mirror=(cpu[1]-cpu[0])/1000,main=(cpu[2]-cpu[1])/1000,wall=elapsed[4]/1000)
        b=f['bytes']
        assert b['sub']==b['forge']+b['slots']+b['returnIndex']+35280
        if side=='B':assert b['slots']==b['slotWrites'] and not b['forge']
        else:assert b['slots']==b['table']==0
    for field,total in series['allIntervalsBytesAndCalls'].items():
        rest=series['unsampledBytesAndCalls'][field]
        assert total==rest+sum(f['bytes'][field] for f in frames[1:]) and rest>=0
    offset=0
    ranges=series['tableRangesTexels']
    for start,n in ranges:
        assert offset==start and n>0 and start//2048==(start+n-1)//2048
        offset+=n
    e=c[side]['end'];w=c[side]['warm']
    assert offset*16==e['table'] and len(ranges)==e['tableCalls']
    assert sum(n for _,n in ranges[:w['tableCalls']])*16==w['table']
    if side=='B':
        for snap in (w,e):
            ctrl=snap['control']
            assert ctrl['active'] and ctrl['prepared']==snap['table']==ctrl['count']*64
            assert ctrl['count']<=52211 and ctrl['rows']<=ctrl['totalRows']==438
            assert ctrl['capacity']==2048*102*16 and snap['forgeInitial']==0
    else:assert not offset and not e['slotInitial']
assert c['A']['warm']['forgeInitial']==32*c['B']['warm']['slotInitial']
assert c['deltas']==[{k:round(b['ms'][k]-a['ms'][k],3) for k in ('callback','render')}
                     for a,b in zip(c['A']['frames'][1:],c['B']['frames'][1:],strict=True)]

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
assert p['info']['settings']==c['A']['info']['settings'] and p['info']['depth']==24 and p['info']['msaa']==4
assert [v['label'] for v in p['views']]==['spawn','yaw','east']
for v in p['views']:
    assert v['graph']['other']==0 and v['graph']['changed']==v['graph']['sky']
    assert v['graph']['nodes']>0 and v['graph']['visibility']==1 and v['steps']==6
    assert v['channels']['main']['pixels']==v['channels']['grade']['pixels']==478*237
    assert v['channels']['mirror']['pixels']==768*480 and v['channels']['shadow']['pixels']==1536*1536
    assert sum(s['count'] for s in v['streams'].values())>0
    x={'spawn':0,'yaw':49,'east':245}[v['label']]
    frame=next(f for f in c['A']['frames'] if f['x']==x)
    assert v['camera']==[frame['yaw'],frame['pitch']]
    assert (v['privatePNG'][0]==v['privatePNG'][1])==(v['channels']['grade']['comparisons']['A0B1']['count']==0)
    for t in v['channels'].values():
        for d in t['comparisons'].values():
            assert 0<=d['over1']<=d['count']<=t['pixels'] and d['count']<=d['components']<=4*d['count']
            assert 0<=d['max']<=255 and d['components']<=d['sum']<=d['max']*d['components']
            assert (d['count']==0)==(d['max']==0)
        assert 0<=t['envelope']['pixels']<=min(t['comparisons'][j]['count'] for j in ('A0B1','B1A2'))
for name in ('timing','pixels','sessions'):
    assert not re.search(r'"(?:at|origin|pid|path|view|viewMirror|screens|profile|directory|coordinates|storageState)"\s*:',(root/(name+'.json')).read_text())
from subprocess import check_output
assert check_output([sys.executable,'-B',str(root/'report.py'),str(root)])==(root/'TIMING.zh-CN.md').read_bytes()
for f in root.glob('*.md'):
    columns=0
    for line in f.read_text().splitlines():
        if not line.startswith('|'):
            columns=0
            continue
        columns=columns or line.count('|')
        assert line.count('|')==columns,(f.name,line)
    for path in re.findall(r'\]\(([^)]+)\)',f.read_text()):
        if not path.startswith('https://'):assert (root/path).is_file(),path
print('PASS: original attribution, pinned builds, guards, timing and image evidence. Hardware NOT RUN.')

