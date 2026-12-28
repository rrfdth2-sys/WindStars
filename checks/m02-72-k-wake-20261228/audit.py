"""Offline checks. No engine, browser, file mutation, or private inputs needed."""
import csv
import hashlib
import json
import math
from copy import deepcopy
from pathlib import Path

assert __debug__, "Run without -O"
HERE = Path(__file__).resolve().parent
KROOT = '3a8ccc194980a9706a8b7b443d3d3ccf09ccb30b82b38595d233e1b09fc1e7c9'
WEB = 'cdabbc97930002fb0c816bdf8fc0fe42d4553246f551a98e0d64c334b0b04dc8'
HOST = '9b87e1997312a10e508b9b64556ce19287a47ca4f161c4d4346191f1bab1bc9d'
READ = lambda p: json.loads(p.read_bytes())
SHA = lambda p: hashlib.sha256(p.read_bytes()).hexdigest()
FLAGS = {'VITE_WS_PRIVATE_P0_RAIL_127':'1', 'VITE_WS_PRIVATE_P0_TIDE_127K':'1'}
ORIGIN = '69270ccc738d8ea357e0941dc7d0a9c942337fb1'


def witness(phase, busy, capsule, ground, mounted=None):
    """Diagnostic label only. Never drives, calls, grants or edits a vehicle."""
    if phase == 'walk' and not busy and capsule and not mounted:
        return 'on-foot' if ground else 'airborne'
    if phase == 'ride' and busy and not capsule and (mounted is None or bool(mounted)):
        return 'seated'
    if phase in ('board', 'exit') and busy and not capsule and not mounted:
        return phase
    return 'inconsistent'


def receipt(x, kind, total):
    assert x['kind'] == kind and x['code'] == 0 and x['source'] == KROOT
    assert x['host'] == HOST and x['flags'] == FLAGS
    assert x['cpuCount'] == 1 and x['nice'] == 19 and x['scheduler'] == 'SCHED_IDLE'
    assert x['qualityRigClips'] == [2, 65, 28] and x['restoredFromFixture']
    assert x['keys'] == 8 and x['health'] == 100 and x['fleet'] == [5, 2]
    assert x['receiver'] == [True, True, True] and x['solves'] == total
    assert x['body'] == 803158892473 and x['parent'] == 337
    assert x['inventory']['bodies'] == 627 and x['inventory']['world'] == 19640
    assert x['sealed'] == [106, 7784, True, True, '', total]
    s = x['solver']
    assert s['indexed'] == s['mesh'] + s['shallow'] == 8208
    assert s['steps'] == s['restored'] == total and s['bypass'] == 0
    assert s['remaining'] == s['masked'] == s['indexed'] - s['activated'] - s['invalidated']
    for name, digest in x['sources'].items():
        assert Path(name).name == name and SHA(HERE / name) == digest


def rider_rows(x, rows):
    receipt(x, 'rider', 232)
    assert x['inputs'] == [[24,'board'],[64,'exit'],[108,'KeyD',True],[116,'KeyD',False],
                          [128,'KeyA',True],[136,'KeyA',False],[148,'board'],[188,'exit']]
    assert x['saves'] == 4 and len(rows) == 232
    assert x['writes'] == list(range(57,65)) + list(range(181,189))
    assert x['payloads'] == ['34dd3b2573fea617f20290d59bf18da13f852e3c897a0e4edd7ffb6d2f65ba60']
    last = 0
    held = []
    for i, r in enumerate(rows, 1):
        assert i == r['n'] == r['solves']
        assert r['phase'] == ('board' if 25<=i<=55 or 149<=i<=179 else
                              'ride' if 56<=i<=64 or 180<=i<=188 else
                              'exit' if 65<=i<=95 or 189<=i<=219 else 'walk')
        assert r['revision'] == (None if i<4 else sum(i>j for j in (24,64,148,188)))
        assert r['saves'] == sum(i>=j for j in (25,96,149,220))
        assert r['ground'] == int(i>=4) and r['air'] == int(i<4)
        assert r['busy'] == int(r['phase']!='walk') == 1-r['capsule']
        assert r['mounted'] == r['exit'] == int(r['phase']=='ride')
        assert r['board'] == int(i>=4 and r['phase']=='walk')
        assert r['call'] == r['lift'] == 0
        assert r['live'] == witness(r['phase'],r['busy'],r['capsule'],r['ground'],r['mounted'])
        assert r['live'] != 'inconsistent'
        if i in x['writes']:
            last = i
        assert r['writes'] == sum(j<=i for j in x['writes']) and r['lastWrite'] == (last or None)
        assert r['lastLiftRider'] == (1 if last else None)
        assert r['ready'] == r['deckFit'] == (0 if last else None)
        assert r['berthPermit'] == (1 if last else None)
        if r['mounted']:
            assert 0<=r['seatM']<.0001
        if r['live']=='on-foot':
            assert r['support'] == 639950136797 and abs(r['gapM']) < .09 and r['normalY'] >= .84
            assert r['seatM'] > 1.5
            if r['lastLiftRider']:
                held.append(i)
        else:
            assert r['support'] is None and r['gapM'] is None and r['normalY'] is None
    assert held == list(range(96,149)) + list(range(220,233))
    assert abs(x['walkM'] - rows[127]['from108M'])<1e-14 and .45<x['walkM']<.46
    assert rows[147]['from108M']<.001
    assert x['landings'] == [96,220]
    assert x['sameHighWeb'] == {'record':WEB,'scope':'archived Web only','range':[10740,10884,6],
           'count':25,'historicalRider':True,'board':True,'capsule':True,'ground':True,'busy':False,
           'ready':False,'lift':False,'call':False,'owner':None,'phase':'walk','station':'m02.silver-ridge.a'}
    return len(held)


def csv_rows(path):
    with path.open(newline='') as f:
        return [{k:(v if k in ('phase','live') else json.loads(v) if v else None)
                 for k,v in r.items()} for r in csv.DictReader(f)]


def previous(checks):
    # Never redefine the old result. Its own closing.py/ledger.py stay immutable.
    d = checks / 'm02-71-k-web-20261228'
    pins = {'closing.py':'fee7b028068377a7670c2fe2e037c15033483562356821ed026c03ede18c83d9',
            'ledger.py':'56aa72d7931746430a303a6c3cb7bdef4513b6127411e5416c9c727a3c33df4a',
            'evidence.json':'73cf95fe98120972c35d01e681c2f960a98a440368d956f647147ec3ce47b2cd',
            'comparison.json':'452d93eca3295a245ac3926da2d6a8eaf319187aa6237c28435d5eb3014d50db',
            'mask.json':'a4786d9f0d59cb3a9030178607b0f248c1be49cd05eec33e0cf466e6cfcb4512'}
    for name,digest in pins.items():
        assert SHA(d/name)==digest
    e,c = READ(d/'evidence.json'),READ(d/'comparison.json')
    assert e['clock']['record']==WEB==c['KRecord']
    assert not e['routeCaptured'] and e['stop']=='wall budget' and e['outcome']['status']=='HOLD'
    assert c['compare']['differentStateRanges']=={'masked':[[3534,10884]]}
    assert not c['compare']['exactState'] and c['compare']['countByField']['masked']==1226
    assert SHA(checks/'p0-128-forge-20261228/journey.json')=='8a7e41d714d22cce229f69950641adbd7d8e858c9a287a076b62c42679afab05'
    return d


def rejected(fn, obj, edits):
    """Corrupt exported copies only. No mutation of live or archived gameplay."""
    for path,value in edits:
        copy = deepcopy(obj)
        node = copy
        for k in path[:-1]:
            node = node[k]
        assert node[path[-1]] != value
        node[path[-1]]=value
        try:
            fn(copy)
        except AssertionError:
            continue
        raise AssertionError(('missed corruption',path))
    return len(edits)


def passenger():
    import legacy
    from extract import PIN
    src = READ(HERE/'source.json')
    assert src['files']==854 and src['source']==KROOT and src['codeAndStyles']==340
    assert src['checked']==PIN and src['liftDatasetSites']==[
        ['src/cartography/m02-lift-through.ts',97],['src/preview/m04-tour/guide.ts',31]]
    rows = csv_rows(HERE/'rider.csv')
    r = READ(HERE/'rider.json')
    x = READ(HERE/'legacy.json')
    count = rider_rows(r,rows)
    legacy.check(x)
    n = rejected(lambda v:rider_rows(r,v),rows,[
        ((55,'mounted'),0), ((55,'seatM'),.20), ((56,'lastWrite'),56), ((64,'busy'),0),
        ((95,'capsule'),0), ((95,'ground'),0), ((95,'support'),None), ((107,'normalY'),.2),
        ((127,'live'),'seated'), ((127,'lastLiftRider'),0), ((127,'lift'),1), ((127,'writes'),9),
        ((147,'board'),0), ((148,'lastWrite'),149), ((180,'deckFit'),1), ((180,'ready'),1),
        ((219,'solves'),219), ((231,'call'),1)])
    n += rejected(lambda v:rider_rows(v,rows),r,[
        (('sealed',2),False), (('sealed',3),False), (('receiver',2),False), (('solver','restored'),231),
        (('sameHighWeb','ready'),True), (('qualityRigClips',0),1)])
    n += rejected(legacy.check,x,[
        (('samples','17449','historicalRider'),True), (('samples','22555','ready'),False),
        (('samples','27983','direction'),1), (('secondHighCall',),'PASS')])
    print('232 native rider solves,',count,'on-foot samples with last rider bit,',n,'bad copies rejected')


if __name__=='__main__':
    passenger()
