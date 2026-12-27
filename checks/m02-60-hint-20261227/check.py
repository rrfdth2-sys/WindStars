"""Portable read-only receipt verification. No private game input required."""
import csv,hashlib,json,math,re,sys
from pathlib import Path
if not __debug__:raise SystemExit('assertions required')
r=Path(__file__).resolve().parent
def get(name):return json.loads((r/(name+'.json')).read_bytes())
def h(p):return hashlib.sha256(p.read_bytes()).hexdigest()
for row in (r/'SHA256SUMS').read_text().splitlines():
    digest,key=row.split('  ')
    assert re.fullmatch(r'[\w.-]+',key) and h(r/key)==digest,key
b,n,i,t,a,v=map(get,['build','native','idle','timing','diagnosis','reversal'])
assert get('upstream')['ref']=='41cd483f1dfd057b5a0c113bfb854352b62e1703'
assert b['baseSource']=='99f6851d1dd8039ec1195d38cc0aa0ee2d74e915ee5400ea1a0ac55aa6d1d78f'
assert b['reference']=='e27ab71f785b38cbc138fef3fb4e3d03bd46a0d6e141a94e6346b6e77aae41db'
assert b['source']=='1039fa1e1825adff7ad44ea817e3c03f993ff712fce70c8131929a51191792cc'
assert b['web']=='64218a2c28f8b38d6701ceeca1da8e215aead23d1f445aff0c6179ca47d1ed64'
assert b['patch']=='f241b72ddcb81ceed4c660e96ddaf594305859a87e974893219bb16b61c4189d'
assert b['tsc'] and b['sourceFiles']==854 and b['unmodified']==852 and b['files']==101
assert [b[k] for k in ['static','runtime','uiBytes','lockEntries','flags','effective']]==[70,17,435,73,38,55]
assert b['observed']['reachable']==29 and list(b['contentDiff'])==['assets/m02-dual-entry.js']
patch=(r/'hint.patch').read_text()
assert h(r/'hint.patch')==b['patch'] and re.findall('^--- a/(.*)$',patch,re.M)==sorted(b['sourceDiff'])==['src/cartography/m02-world-ride.ts','tools/m04-69.mjs']
ride,lock=patch.split('--- a/tools/')
for k,digest in zip('-+',b['sourceDiff'][b['locked'][0]],strict=True):
    assert [q[1:].strip().rstrip(',') for q in lock.splitlines() if q.startswith(k) and not q.startswith(k*3)]==['"src/cartography/m02-world-ride.ts": "'+digest+'"']
assert a['phaseProbe'][0]['stockRays']==a['phaseProbe'][2]['stockRays']==36 and not a['phaseProbe'][1]['stockRays']
def guard(x,k):
    g=x['guard']
    assert g['ticks']==g['solves']==k and g['legacy']==6 and g['finalCount']==9
    assert g['minActive']==106<=g['peakActive']<7784 and not g['revoked83'] and not g['failed85']
    assert g['guard']['bufferCount']==g['guard']['lifts']==2 and g['guard']['vehicles']==5 and not g['guard']['fallbacks']
    assert all(9<=int(z)<=18 for z in g['windows']) and sum(g['windows'].values())==g['streamCalls']
assert len({q['trace'] for q in i.values()})==len({q['byStep']['active'] for q in i.values()})==1
assert i['fix']['byStep']['indexes']==i['108']['byStep']['indexes']
assert i['fix']['byStep']['offers']==i['60']['byStep']['offers']
for ver,x in i.items():
    guard(x,689)
    assert not x['guard']['remote'] and list(x['guard']['windows'])==['9']
    assert [q['indexes'] for q in x['periods']]==([240,49,2,62,120] if ver=='60' else [4,7,2,7,2])
    assert [q['steps'] for q in x['periods']]==[240,101,120,102,120]
    assert [q['offers'] for q in x['periods']]==([0]*5 if ver=='108' else [240,45,0,59,120])
    mid=x['periods'][0]
    assert [mid[k] for k in ('castRay','castRayAndGetNormal','uiIndexes')]==([19440,2640,240] if ver=='60' else [10080,480,0])
    if ver!='60':assert [q['why'] for q in x['periods'][::2]]==[{'periodic':v} for v in (4,2,2)]
    for q in x['periods']:
        assert q['canStand']==q['intersectionsWithShape']==(3*q['offers'] if ver=='60' else 0)
        if ver!='60':assert not q['uiIndexes'] and q['castRay']==42*q['steps']
    runs=t['results'][ver]
    assert runs and all(u['trace']==x['trace'] and u['steps']==u['solves']==689 for u in runs)
    for u in runs:
        assert set(u['samples'])=={q['name'] for q in x['periods']}
        for values in u['samples'].values():
            assert len(values)==6 and all(math.isfinite(z) and z>=0 for z in values)
            assert values[2]<=values[3] and values[4]<=values[5]
assert [s[1].split('.')[-1] for s in i['60']['stacks']]==['callPanel','callPanel','readyToCall']
f,z,l,d=[n[key] for key in ('full','brake','leave','denials')]
for q,k in [(f,2219),(z,621),(l,871),(d,233)]:guard(q,k)
for q in (f,z):
    assert q['firstOffer']==230 and q['startStep']==286 and q['firstMotion']==294
    assert q['counts'][0]['event']=='ready' and q['counts'][0]['stand']==q['counts'][0]['remote']==0
    assert q['clicks'][0]['remote']==21 and q['clicks'][0]['release']==1 and q['clicks'][0]['scan']==336
    assert q['counts'][-1]['rideStand']==q['counts'][-1]['rideTicks']==q['steps']
    assert not any(x['insideUI'] for x in q['counts'])
    assert all(x['stand']==x['shape']==2 and x['remote']>=20 and x['lockRays']==72 for x in q['clicks'])
assert f['refused']==['off-platform','wet-before-click','occupied-destination','obstacle-beyond-lookahead','missing-boundary-support','duplicate-before-first-step','already-here','boarding','occupied']
assert f['guard']['streamCalls']==7791 and max(map(int,f['guard']['windows']))==18
assert f['steps']==1833 and len(f['refused'])==9 and f['guard']['remote']==3719
assert f['maxStep']<.051667 and f['guard']['peakActive']==339 and f['maxShell']<.000005
assert [x['n'] for x in f['events']]==[6,286,2119,2163,2203,2219]
assert [x['board'] for x in f['snapshots'][-2:]]==['0','1']
assert [x['n'] for x in z['events']]==[6,286,420,448,587,621] and z['obstacleAt']-z['stop']>5.27
assert next(x for x in z['snapshots'] if x['step']=='588')['reason']=='OBSTACLE'
assert l['returned240']==[4,240,4] and l['outside72']==[1,1,1] and [l['braking'],l['halt']]==[245,284]
assert l['confirmed']['arm']=='brake' and l['confirmed']['s']==l['haltAt']
assert d['trainsUnchanged'] and d['restored'] and d['noAutoRestart'] and d['edgeClick']['distance']>1.36
assert len(d['events'])==7 and all(not e['calling'] for e in d['events']) and d['counts']['blocked']==1
assert [u['display'] for u in d['events']]==['prompt']+['hidden']*4+['disabled']*2
assert d['events'][0]['blocked']==d['events'][0]['stand']==d['events'][0]['shape']==1
assert not d['edgeClick']['remote'] and not any(u['remote'] for u in d['events'][:-1])
assert d['events'][-1]['stand']==2 and d['events'][-1]['remote']==21
x=v['reverse'];s=v['silver']
assert x['exactReverse'] and x['unmodified']==854 and x['sameRuntime']==120 and x['current120']==b['baseline120']
assert x['source']==b['baseSource'] and x['web']==b['reference'] and x['rejected']==['missing-style','old-entry']
assert s['sameAs']==[103,108,60] and s['quality']==2 and s['grounded']==s['walking']==804 and not s['fallbacks']
assert s['ticks']==s['solves']==1680 and s['activeRange']==[106,106] and s['motionLive']==782 and s['cabinLive']==92
w,c=get('web'),get('closed')
assert w['status']==c['status']=='PASS' and w['web']==b['web'] and w['source']==b['source']
assert w['checkpoint']==f['checkpoint']==z['checkpoint'] and w['fresh'] and w['environment']['offline'] and not w['errors']
assert w['legacyPreserved']==c['originals']==6 and c['crc32cChecked']==4 and not c['legacyOverwrites'] and not c['deletions']
assert w['touches']==[[144,'pointerdown','call',True,'touch'],[144,'pointerup','call',True,'touch'],[150,'click','call',True,'touch']]
assert w['waiting']['delta']==2 and w['prefix63']['frames']==63 and w['prefix63']['steps']==w['prefix63']['solves']==378
assert h(r/'web.tsv')==w['trace']
web=list(csv.DictReader((r/'web.tsv').read_text().splitlines(),delimiter='\t'))
assert len(web)==w['frames']==68 and w['steps']==w['solves']==408
for j,u in enumerate(web,3):
    step=6*j+12
    assert int(u['frame'])==j and int(u['step'])==step and u['fixed']==u['solves']=='6'
    assert int(u['tick'])==max(0,step-150) and u['flags']==('100011' if step<=150 else '000011')
    assert u['phase']=='walk' and 106<=int(u['active'])<7784
assert int(web[17]['indexes'])-int(web[0]['indexes'])==2
assert sum(float(u['v'])>0 for u in web)==w['short']['moving']==46
assert w['short']['compared']==47 and w['short']['peakError']<.000009
print('PASS native, idle, live interlock checks, movement, touch, storage, 83/85 and reversal. No release.')
if len(sys.argv)>1:
    root=Path(sys.argv[1])
    parts=[(root/f'motion-{i}.tsv').read_bytes().splitlines(keepends=True) for i in (1,2,3)]
    train=parts[0]+parts[1][1:]+parts[2][1:]
    assert hashlib.sha256(b''.join(train)).hexdigest()==f['trace']
    assert h(root/'transfer.tsv')==f['poses'] and h(root/'brake.tsv')==z['trace']
    for rec in web:
        j=int(rec['tick'])
        if not j:continue
        row=train[j].decode().split('\t')
        assert int(row[0])==286+j and [float(row[k]) for k in (1,2,3,4)]==[float(rec[k]) for k in ('s','v','travel','legs')]
        assert math.dist([float(row[k]) for k in (5,6,7)],[float(rec[k]) for k in 'xyz'])<.000009
    print('PASS 59 motion, braking, transfers and all 47 post-click vehicle samples.')

