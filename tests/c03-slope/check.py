"""Offline checks of recorded C03 inputs and solver outputs. No private game tree required."""
from hashlib import sha256
from math import cos, dist, isclose
from pathlib import Path
import gzip
import json

if not __debug__:
    raise RuntimeError("Run without -O")

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'checks/c03-slope-20261229'
OLD = ROOT / 'checks/c03-input-20261229'
PATCH = ROOT / 'forge/c03-slope/passing-corner.patch'
D = '701134f53f37cf41fa780dfdae29f68c993b82c45a9e05a4eceec47e783717ae'
CORNER = '36ce0cb1a9a6ea88a592958205613dfa39874a4654f85344a9d25dd96a0911b9'
FINAL = 'bcb0f6b1e72a7a9d3af204960bf4294fa4bcf7e66ae24fdfb7355a0d731c2a43'
WEB_LOG = '91368b336efd3c10adc6f6996612ad16327af1ed52cfc2143488592b4d22d17d'
KEYS = ('step', 'control', 'id', 'type', 'x', 'y')
SIZES = {'match': 378, 'noJump': 397, 'jump-258': 312, 'jump-259': 312,
         'head': 355, 'slant': 385, 'free': 405}


def digest(b):
    return sha256(b).hexdigest()


def read(path):
    return json.loads(path.read_bytes())


def verify_source():
    s, b = read(OUT / 'source.json'), read(OUT / 'build.json')
    assert s['source'] == b['source'] == FINAL and s['parent'] == s['reverse'] == D
    assert (s['files'], s['unchanged'], s['pins']) == (857, 855, 83)
    assert set(s['changed']) == {'src/game.ts', 'tools/m04-69.mjs'}
    assert s['rejectedDoubleApply'] and s['updatedPin'] == 'src/game.ts'
    assert s['untouched'] == read(OLD / 'source.json')['untouched']
    patch = PATCH.read_bytes()
    assert len(patch) == s['bytes'] == 2633
    assert digest(patch) == s['patch'] == '87ffbb2710a6b099b50d14871b448f1e2fc63d34e647839f45cbd4c253d365cb'
    assert [line[6:] for line in patch.decode().splitlines() if line.startswith('+++ b/')] == list(s['changed'])
    stock = read(OLD / 'web-D.json')['source']
    assert stock['commit']=='63de75b59f15aaf1cebbc80daa60313360e010ab'
    assert b['model']==stock['model'] and b['runtime']==stock['runtime']
    assert b['typecheck'] and b['webFiles'] == 101 and b['static'] == 70
    assert b['verified'] == 'OK 101 ' + b['web']
    assert b['web'] == '291cf4de586a46360a7257055c8a28bfb1ec1c5bdb20369c37f86e0b6e83de41'
    assert b['webByteDelta'] == b['bytes'] - 28257902 == 859
    assert (b['chunks'],b['reachable'],b['storage'],b['rejected']) == (29,29,30,6)
    assert b['effective'] == 57 and b['flags'] == 40
    for k in ('staticDigest','runtime','model','observed'):
        assert b[k] == read(OLD / 'build.json')[k]
    print('Corner2 patch, source inventory and offline build receipts verified.')


def load_trials(variant):
    b = gzip.decompress((OUT / (variant+'.jsonl.gz')).read_bytes())
    assert digest(b) == {
        'D':'026d4ddcd19c79cb9365f5eaf6cd7959dedf2e3a6b49ecc84f2f1987bf631b09',
        'Corner2':'53109cc4a103737a05c0a1d0b9638de4990b29cac7b978097bc539ba30ba58ff',
        'Corner':'9d5c8db7aea8722b7e8d32d9e37d009fcffb2daed548205751df4bc60a562291'
    }[variant]
    trials = {r['name']:r for r in map(json.loads,b.splitlines())}
    expected = dict(SIZES)
    if variant=='Corner2':
        expected.update(pan83=312,pan87=312)
    assert set(trials)==set(expected)
    for k, n in expected.items():
        r = trials[k]
        assert r['steps'] == len(r['rows']) == n
        assert r['variant'] == variant and r['web'] == WEB_LOG
        assert r['source'] == {'D':D,'Corner':CORNER,'Corner2':FINAL}[variant]
        assert r['fresh'] and r['start'][::2] == [0,115] and r['beforeArm'] == 19630
        assert r['bindings']=='f7f958776e8f042a7dede96c17bae515aaaab3c6566cb340825b6fcf8a59b239'
        assert r['driver']=='b7a43ec8d83f418e69ef36d75b4ddd3c8ee394af6dc89ec97b6005f8d715aa97'
        for t, row in enumerate(r['rows'],1):
            assert t == row['t'] and row['closed'] and row['hp'] == 100
            assert not (row['support'] or row['fly'] or row['swim'])
    return trials


def project(events, keys=KEYS):
    return [tuple(e[k] for k in keys) for e in events]


def verify_web(trial):
    blob = gzip.decompress((OLD / 'web-D.json.gz').read_bytes())
    assert digest(blob)==WEB_LOG
    web = json.loads(blob)
    assert web['identity']['commit']=='63de75b59f15aaf1cebbc80daa60313360e010ab'
    assert web['fresh'] and not web['errors'] and not web['failure']
    events = [e for e in web['events'] if e['step']<=372]
    assert len(events)==16 and all(e['source']=='touch' and e['trusted'] for e in events)
    assert project(events)==project(trial['events'])
    frames = [r for r in web['rows'] if r['step']<=378]
    assert len(frames)==54 and all(f['quality']==2 for f in frames)
    for f in frames:
        native = trial['rows'][f['step']-1]
        for k in ('p','anim','age','action','grounded','hp'):
            assert native[k]==f[k], (f['step'],k)
    print('D replay matches 16 touch events and all 54 Web observations through solver step 378.')


def verify_motion(d,c):
    for key in SIZES:
        r, s = d[key], c[key]
        assert project(r['events'], KEYS+('queue',)) == project(s['events'], KEYS+('queue',))
        assert r['shapes'] == s['shapes']
        if key in ('head','slant','free'):
            assert r['rows']==s['rows'] and r['events']==s['events']
        else:
            assert r['rows'][:254]==s['rows'][:254]
    a,b = d['match']['rows'],c['match']['rows']
    contact = a[253]
    assert contact['grounded'] and contact['wall'] and len(contact['contacts'])==1
    assert contact['front']==[None]*3 and contact['base']['normal'][1] > cos(.88)
    h = contact['contacts'][0]
    shape = d['match']['shapes'][h['c']]
    assert shape['kind']=='Cuboid' and shape['fixed'] and not shape['sensor'] and not shape['excluded']
    assert h['relY']>.32 and abs(h['normal'][1])<.56
    assert isclose(contact['heading'],-.425) and contact['v'][1]==0
    assert a[254]['climb'] and a[254]['v'][1]==3.28 and a[255]['anim']=='air'
    assert not b[254]['climb'] and b[254]['anim']=='sprint'
    assert all(a[t-1]['wall'] and b[t-1]['wall'] for t in (254,255,256))
    assert isclose(a[253]['focus'],.09)
    assert isclose(a[258]['focus'],.09-5/60) and isclose(a[259]['focus'],.09-6/60)
    assert all(isclose(r['focus'],.09) for r in b[253:300])
    assert a[299]['anim']=='fall' and a[300]['anim']=='glide'
    assert b[299]['grounded'] and b[300]['anim']=='jump'
    assert b[349]['anim']==b[-1]['anim']=='fall'
    assert not any(r['glide'] for r in b[300:])
    assert c['noJump']['rows'][-1]['anim']=='idle'
    assert 2.41<a[299]['base']['distance']-.18<2.43 and .06<b[299]['base']['distance']-.18<.063
    assert all(f['grounded'] for f in b[221:300])
    assert [f['t'] for f in d['noJump']['rows'][221:] if f['air']]==list(range(255,341))
    assert d['noJump']['rows'][340]['anim']=='hard'
    assert all(f['grounded'] and not f['climb'] for f in c['noJump']['rows'][221:])
    for trial in (d,c):
        assert not any(e['control']=='jump' for e in trial['noJump']['events'])
        assert trial['noJump']['rows'][:300]==trial['match']['rows'][:300]
        assert [r['t'] for r in trial['head']['rows'] if r['climb']]==[239,248]
        assert [r['t'] for r in trial['slant']['rows'] if r['climb']]==[245,254,263]
        assert [trial['free']['rows'][n-1]['anim'] for n in (255,265,308,345,394)]==['sprint','jump','glide','fall','hard']
    for t, expected in ((258,'jump'),(259,'glide')):
        original, candidate = d['jump-'+str(t)], c['jump-'+str(t)]
        assert [e['step'] for e in original['events'] if e['control']=='jump']==[t]
        assert original['rows'][:t]==a[:t] and candidate['rows'][:t]==b[:t]
        assert original['rows'][t]['anim']==expected
        assert (a[t-1]['focus']-1/60>0)==(expected=='jump')
        assert candidate['rows'][t]['anim']=='jump'
    first = gzip.decompress((OUT / 'slant-rejected.json.gz').read_bytes())
    assert digest(first)=='113229456867316ac7328f51a7a163e1b3ee86450d6029422a75fabfacb90adc'
    reject = json.loads(first)
    assert reject['name']=='slant' and reject['variant']=='Glance'
    assert project(reject['events'])==project(d['slant']['events'])
    assert [r['t'] for r in reject['rows'] if r['climb']]==[258]
    print(sum(SIZES.values()),'paired solver steps. Head-on climb, oblique climb and deliberate glide unchanged.')


def verify_geometry(d):
    for k, expected in [('match', .1053), ('slant', .9822), ('head', 2.0474)]:
        row = next(r for r in d[k]['rows'] if r['wall'])
        contact = next(h for h in row['contacts'] if abs(h['normal'][1])<.56 and h['relY']>.32)
        box = d[k]['shapes'][contact['c']]
        assert box['kind']=='Cuboid' and box['fixed'] and not box['sensor']
        assert isclose(contact['normal'][0],1,abs_tol=.0001)
        distance = contact['witness'][2] - (box['at'][2] - box['half'][2])
        assert isclose(distance,expected,abs_tol=.0001)
        assert (distance < .30)==(k=='match')
        assert (row['front'][1] is None)==(k=='match')
    print('The glancing contact is 0.105 m from the box edge. Both intentional climbs have a continuing face.')


def verify_nearby(d, c, final):
    b = gzip.decompress((OUT / 'pan.jsonl.gz').read_bytes())
    assert digest(b)=='764cb50f3fc27ef2900739656eb927488e6132f4bb20bdc0e93263bc18d87f38'
    trials = {(r['name'],r['variant']):r for r in map(json.loads,b.splitlines())}
    for k in ('pan83','pan87'):
        old = trials[k,'D']
        first = trials[k,'Corner']
        v2 = final[k]
        assert old['source']==D and first['source']==CORNER and v2['source']==FINAL
        assert old['shapes']==first['shapes']==v2['shapes']
        assert project(old['events'])==project(first['events'])==project(v2['events'])
        expected = [dict(e) for e in d['match']['events'] if e['step']<312]
        for e in expected:
            if e['control']=='world' and e['type']=='pointermove':
                e['x']=538-int(k[3:])
        assert project(expected)==project(old['events'])
        assert all(len(sample['rows'])==312 for sample in (old,first,v2))
        assert old['rows'][300]['anim']=='glide'
        assert all(r['grounded'] and not r['climb'] for r in v2['rows'][221:300])
        assert v2['rows'][300]['anim']=='jump' and not v2['rows'][300]['glide']
        if k=='pan87':
            assert first['rows']==v2['rows']
            continue
        assert first['rows'][255]['climb'] and first['rows'][300]['anim']=='glide'
        assert first['rows'][:255]==v2['rows'][:255]
        one,two=first['rows'][254]['contacts']
        assert one['c']==two['c']
        assert isclose(dist(one['witness'],two['witness']),.000036,abs_tol=.000001)
        assert dist(one['witness'],two['witness'])<.012
        assert [e['c'] for e in d['head']['rows'][237]['contacts']]==[1,0]
    for name in SIZES:
        assert final[name]['events']==c[name]['events'] and final[name]['rows']==c[name]['rows']
        assert final[name]['shapes']==c[name]['shapes']
    print(sum(SIZES.values()) + 2*312, 'total paired solver steps.')
    print('83, 85 and 87 px all jump on step 301. All seven earlier candidate trajectories reproduced.')


def compare_builds(stock_dir, test_dir):
    """Read only web/, runtime/ and play.mjs from two optional private review directories."""
    import re
    from struct import unpack_from

    def tree(root):
        assert root.is_dir() and not root.is_symlink()
        files = {}
        for path in sorted(root.rglob('*')):
            assert not path.is_symlink()
            if path.is_file():
                files[path.relative_to(root).as_posix()] = path
        return files

    def fingerprint(files):
        entries = [{'name':k, 'bytes':p.stat().st_size, 'sha256':digest(p.read_bytes())}
                   for k,p in sorted(files.items())]
        return digest(json.dumps(entries, ensure_ascii=False, separators=(',',':')).encode())

    stock = read(OLD / 'web-D.json')['source']
    test = read(OUT / 'build.json')
    wa, wb = tree(stock_dir / 'web'), tree(test_dir / 'web')
    ra, rb = tree(stock_dir / 'runtime'), tree(test_dir / 'runtime')
    assert len(wa)==len(wb)==101 and len(ra)==len(rb)==17
    assert fingerprint(wa)==stock['web'] and fingerprint(wb)==test['web']
    assert fingerprint(ra)==stock['runtime']==fingerprint(rb)==test['runtime']
    assert ra.keys()==rb.keys() and all(ra[k].read_bytes()==rb[k].read_bytes() for k in ra)
    la, lb = [(d / 'play.mjs').read_bytes() for d in (stock_dir,test_dir)]
    assert digest(la)==stock['launcher'] and digest(lb)==test['launcher']
    isolated = la.replace(stock['web'].encode(),test['web'].encode())
    assert isolated.replace(b"Four-World-Private'",b"Four-World-Private-C03Corner2'")==lb

    def aliases(files):
        return {re.sub(r'-[\w-]{8}\.js$', '.js', name):name for name in files}

    left, right = aliases(wa), aliases(wb)
    assert len(left)==len(right)==101 and left.keys()==right.keys()
    renames = [(Path(left[k]).name.encode(), Path(right[k]).name.encode())
               for k in left if left[k]!=right[k]]
    exact, links, edits = 0, 0, []
    for k in sorted(left):
        before, after = wa[left[k]].read_bytes(), wb[right[k]].read_bytes()
        if left[k]==right[k] and before==after:
            exact += 1
            continue
        for old,new in renames:
            before = before.replace(old,new)
        if before==after:
            links += 1
        else:
            edits.append([k,len(after)-len(before)])
    assert (exact,links,len(renames),edits)==(86,14,14,[['assets/index.js',859]])
    model = wb['liora.glb'].read_bytes()
    assert model==wa['liora.glb'].read_bytes() and digest(model)==stock['model']==test['model']
    magic,version,size,n,section = unpack_from('<4sIII4s',model)
    assert (magic,version,size,section)==(b'glTF',2,len(model),b'JSON')
    gltf = json.loads(model[20:20+n])
    prims = [p for mesh in gltf['meshes'] for p in mesh['primitives']]
    assert len(prims)==len(gltf['materials'])==len(gltf['skins'])==1
    assert prims[0].get('mode',4)==4
    count = lambda ix: gltf['accessors'][ix]['count']
    assert count(prims[0]['attributes']['POSITION'])==91612 and count(prims[0]['indices'])==3*169202
    assert len(gltf['skins'][0]['joints'])==65 and len(gltf['animations'])==28
    print('Private builds match recorded manifests. 86 identical, 14 filename-only, entry +859 bytes.')
    print('Launcher changes limited to expected digest and isolated profile. Model and 17 runtime files identical.')


def verify_restore():
    from hashlib import sha1
    b = PATCH.read_bytes()
    r = read(OUT / 'restore.json')
    assert r['ref']=='f429e8c104d22a8511e0442d8d8bf0d267750c1f'
    assert r['blob']==sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
    assert r['patch']==digest(b) and r['forward']==FINAL
    assert r['parent']==r['reverse']==D and r['restoredFiles']==857 and r['duplicateRejected']
    print('Remote patch digest and reversal receipt match all 857 source entries.')


def verify_station():
    """Check the whitelisted motion trace and shared-prefix receipts, not the private game."""
    q = read(OUT / 'station.json')
    assert q['original']==D and q['previous']==CORNER and q['candidate']==FINAL
    assert q['fresh'] and q['spawn'][::2]==[0,115] and q['colliders']==19630
    assert q['controls']=='42e79c3ed5007e8c8ae8a88f96299d83f1afe310aa3cf4ccce28bad3001f9dd6'
    assert q['hostD']=='7386dff08ce1465813623c8e22da3d4571174fefc6ebefe30fae23a4aaf848a5'
    assert q['hostCorner2']=='1146b4b0a4e6aa5301158f959d568c04853cb77515f47d221443d9d58dca1d19'
    assert q['inputScript']=='c44ace2b21fff15508b28212231f6c532bbbf0f8b42e05c6d95448bce99be109'
    assert q['matchingInputs']=={
        'keys':[22,'82ca9738cbb819af962b235accab0f5233a7a1dd6736a10f1b69f872326cfe6c'],
        'stick':[2802,'973872250a820432a43e4af10638f344a7f6b44ca98a74eb77e6ba6bcb9ec87d']}
    assert q['matchingEvents']==42 and q['compared']==13417
    assert q['Dtrace']=='95a52410c6b4f31509ed2b95f0846fb097634adad7dd62776962a90db92f54da'
    assert q['rawPrefixD']==q['rawPrefixCorner2']=='86b0ee0d7040de67ecdbff82980642cb8b1011fa3713470f4a80f4eb138a499e'
    assert q['candidateTrace']==q['previousTrace']=='a629ae611d836dfd1cc6565bbe15443c65084d17bfa0e63b17dcbafc27df3238'
    actions = [(e['n'],e['label']) for e in q['events'] if e['event']=='action']
    assert actions==[(3096,'call'),(13379,'board'),(13417,'exit')]
    assert not any(e['event']=='not-ready' for e in q['events'])
    done = {(e['n'],e['label']):e['hash'] for e in q['events'] if e['event']=='done'}
    assert (3040,'disabled:touch') in done and (3084,'release:stale') in done
    assert done[13417,'wait:5']==q['rawPrefixD'] and done[13515,'finish']==q['candidateTrace']
    blob = gzip.decompress((OUT / 'station.jsonl.gz').read_bytes())
    assert digest(blob)==q['stationProjection']=='44ada61a05b952ff00c3231b861a05466abb9050b0c057234dea9cccc797d3fd'
    rows = [None] + list(map(json.loads,blob.splitlines()))
    assert len(rows)-1==q['recorded']==13515
    for t,r in enumerate(rows[1:],1):
        assert t==r['n']==r['solve']==r['restore']
        assert r['identity'] and not (r['donor'] or r['bypass'] or r['wall'])
        assert r['buffers']==[1,1] and r['receiver']==[True]*5 and r['guard']==[5,2]
        assert r['hp']==100 and r['flight']==(25<=t<952) and r['glide']==(952<=t<974)
        assert r['ground']==(4<=t<25 or t>=974) and r['air']!=r['ground']
        assert r['call']==(3074<=t<=3096)
        assert r['calling']==(3097<=t<13367)
        assert r['board']==(13367<=t<13380 or t>=13449)
        assert r['busy']==(13380<=t<13449) and r['cap']!=r['busy']
        assert r['mounted']==(13411<=t<13418)
        if 13367<=t:
            assert r['station']=='m02.silver-ridge.a' and r['v']==0
            assert r['s']==rows[13367]['s']
            expected = ('walk' if t<13380 else 'board' if t<13411 else
                        'ride' if t<13418 else 'exit' if t<13449 else 'walk')
            assert r['riding']==expected
        if t>13417:
            assert r['keys']==(['KeyD'] if 13498<=t<=13503 else [])
    assert rows[13498]['foot']=='move' and rows[13510]['foot']=='ready'
    assert rows[13515]['anim']=='idle'
    assert isclose(rows[13515]['p'][0]-rows[13497]['p'][0],.3249,abs_tol=.0001)
    print('13,417 shared D steps. High-station exit, walking and both barriers checked to step 13,515.')


if __name__=='__main__':
    verify_source()
    original, candidate = map(load_trials, ('D','Corner'))
    verify_web(original['match'])
    final = load_trials('Corner2')
    verify_motion(original,final)
    verify_geometry(original)
    verify_nearby(original,candidate,final)
    verify_restore()
    verify_station()
    import sys
    if len(sys.argv)>1:
        if len(sys.argv)!=4 or sys.argv[1]!='--builds':
            raise SystemExit('Usage: check.py [--builds D_REVIEW CORNER2_REVIEW]')
        compare_builds(Path(sys.argv[2]),Path(sys.argv[3]))
