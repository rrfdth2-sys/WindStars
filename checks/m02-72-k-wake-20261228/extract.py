"""Extract only the small, numeric diagnostic evidence. Requires private inputs.
Usage: python3 -B extract.py SOURCE/coach WEB71/full RIDER NEW_OUTPUT
Writes to a new, private output directory only.
"""
import csv
import hashlib
import json
import math
import sys
from pathlib import Path
from audit import HERE, KROOT, READ, SHA, WEB, receipt, rider_rows, witness

assert __debug__
PIN = {
 'world/sealed-cells.ts': '95dcb6f92f88a86e00f3708e7f5439bb0253c1d11c46de6f819c2f8cb73987c5',
 'world/solver-regions.ts': '9ce5fc0ae30b6f565b2e2e32fcc190301419c47f73e2b0d8b185627d0653b376',
 'world/local-index.ts': '7b8f2f63b32c0f846f14e6a001a390c2e292717993facc1aefc9d9b6f4088ba4',
 'physics.ts': '7beee52c5558f34252a57da25db0ddc16fcb5590850c75c1696ec313ec8fb89c',
 'preview/m04-tour/guide.ts': '5984f8e6c0d6f8ab5081d20c3573b911d1a9539f90d215c2072bb8aa9858138c',
 'cartography/m02-dual-entry.ts': '01a9ede630a82fa6fc8aa869f42dca68a3e9a18f0b559a76685e98ecb0ccb903',
 'cartography/m02-jade-mirror-entry.ts': 'cd9e86aa78e4c16ca84610ea5b716011cfd3ca7f455bbba8f98a2d6cf911bab3',
 'cartography/m02-world-ride.ts': '8042205df4b4c6cf856daa302e248e61539030487d0ed5a9a5fc370071b5bb20',
 'cartography/m02-unified-yard.local.ts': '732ff725e8a51aa93e997cad2a09226240121784a0c10e8289f75ee7bf3daf39',
 'cartography/m02-shaft-host.ts': 'bcbce91183067103d2cc26ccf4c51fa656d78950c0b7a4e3613b69a100554e5d',
 'cartography/m02-shaft-entry.ts': 'b04b6398fe45f01602097c4eee97a86d8380d2ee5a07e870f05c7c85f308f0a0',
 'cartography/m02-lift-through.ts': 'e977c6e5241b733ef2bb6e69232e6f9f691c7dddd082dc8b7a9ede68dba9f1f5',
 'cartography/m02-loaded-lift-device.ts': '1f1f1e69e39ddac66ba109da950887c404af7d535cf0979dc52be3f3c0066b57',
 'cartography/rail-lift.ts': '0e1a6c1f28f89c8279f7670f4fd76931dd07e83e03cc82f81424ea30c46b1502'
}


def emit(path, data):
    with path.open('x') as f:
        json.dump(data, f, indent=1, ensure_ascii=False, allow_nan=False)
        f.write('\n')


def source(root):
    files = sorted((p.relative_to(root).as_posix(),p) for first in root.iterdir()
                   if first.name!='node_modules'
                   for p in ([first] if first.is_file() else first.rglob('*')) if p.is_file())
    h = hashlib.sha256()
    hits = []
    count = 0
    for name,path in files:
        raw = path.read_bytes()
        h.update(name.encode()+b'\0'+raw+b'\0')
        if name.startswith(('src/', 'studio/')) and path.suffix in ('.ts','.js','.mjs','.tsx','.jsx','.html','.css'):
            count += 1
            for i,line in enumerate(raw.splitlines(),1):
                if b'm02LiftRide' in line or b'm02-lift-ride' in line:
                    hits.append([name,i])
    assert h.hexdigest()==KROOT and len(files)==854
    assert hits == [['src/cartography/m02-lift-through.ts',97],['src/preview/m04-tour/guide.ts',31]]
    for name,digest in PIN.items():
        assert SHA(root/'src'/name)==digest, name
    guide=(root/'src/preview/m04-tour/guide.ts').read_text()
    assert 'rider' not in guide and 'lift.ready' in guide and 'lift.permit' in guide
    return {'source':KROOT,'files':len(files),'codeAndStyles':count,'liftDatasetSites':hits,'checked':PIN}


def archive(directory):
    assert SHA(directory/'frames.jsonl') == WEB
    web = list(map(json.loads,(directory/'frames.jsonl').read_bytes().splitlines()))
    assert len(web)==1813
    for i,r in enumerate(web,1):
        assert r['n']==6*(i+1) and r['frame']==i and r['fixed']==r['solves']==6
        assert r['quality']==2 and r['shadow'] and not r['auto'] and r['clock']['delta']==100
        assert r['active']==106 and r['total']==7784 and r['buffers']==[True,True]
        assert r['fleet']==[5,2] and r['hp']==100 and not r['fallback']
    return web


def high_walk(web):
    rows = [r for r in web if r['n']>=10740]
    assert [r['n'] for r in rows]==list(range(10740,10885,6))
    for r in rows:
        l = r['lift']
        assert r['owner']=='m02.ridge-tide' and r['revision']==2
        assert r['station']==r['dismount']['id']=='m02.silver-ridge.a' and r['dismount']['capsuleEnabled']
        assert r['canBoard'] and r['controls']['board'] and not r['controls']['call'] and not r['controls']['lift']
        assert witness(r['phase'],r['busy'],r['capsule'],r['ground'])=='on-foot'
        assert not r['tide']['calling'] and r['tide']['arm']=='brake' and r['stock'][2][2]==0
        assert l==rows[0]['lift'] and l['rider'] and not l['ready'] and not l['deckFit'] and l['owner'] is None
    return dict(record=WEB,scope='archived Web only',range=[rows[0]['n'],rows[-1]['n'],6],
                count=len(rows),historicalRider=l['rider'],board=r['controls']['board'],
                capsule=r['capsule'],ground=r['ground'],busy=r['busy'],ready=l['ready'],
                lift=r['controls']['lift'],call=r['controls']['call'],owner=l['owner'],
                phase=r['phase'],station=r['station'])


def common(folder,kind,count):
    meta = READ(folder/'meta.json')
    r = READ(folder/'complete.local.json')
    assert r['state']==kind.upper()+'_RECORDED' and r['ticks']==count
    assert r['source']==meta['source']==KROOT and SHA(folder/'yard.mjs')==meta['native']
    assert r['caseName']==kind and len(r['flags'])==57 and not r['contacts']
    assert r['settlement'] and r['bootstrap']['authority']=='native-services-only' and not r['bootstrap']['publicRoute']
    t = r['trip']
    a = t['sealed']
    result = {k:meta[k] for k in ('source','flags','host','native','sources','kind','cpuCount','nice','scheduler','node','seconds','code')}
    result.update({k:t[k] for k in ('inputs','marks','inventory','solves','fleet','saves','keys','receiver','body','parent','solver','health')})
    result.update(qualityRigClips=[r['probe'][k] for k in ('quality','rig','clips')],
                  restoredFromFixture=r['bootstrap']['restored'],
                  sealed=[a['active'],a['total'],*a['buffers'],a['fallback'],a['steps']],
                  trace=SHA(folder/'complete.local.json'))
    receipt(result,kind,count)
    return result,t


def rider(folder,web,out):
    x,t = common(folder,'rider',232)
    f = folder/'rider.local.jsonl'
    src = list(map(json.loads,f.read_bytes().splitlines()))
    writes = t['writes']
    assert [[r['n']-1,*a[1:]] for r in src for a in r['input']] == x['inputs']
    x.update(rowsHash=SHA(f),sameHighWeb=high_walk(web),walkM=t['walkM'],
             landings=[],writes=[n for n,_ in writes],payloads=sorted(set(h for _,h in writes)))
    rows=[]
    for r in src:
        i = r['n']
        if i>=4:
            assert r['station']=='m02.tide-ledge.b' and r['active']=='m02.ridge-tide'
        if i in (96,220):
            assert r['land']['id']==r['station'] and r['land']['capsuleEnabled']
            assert r['land']['xyz']==r['p'] and r['land']['stanceM']==.058
            x['landings'].append(i)
        assert r['owner'] is None
        assert r['hash']==(writes[r['published']-1][1] if r['published'] else None)
        bits = {k:None if r[k] is None else int(r[k]) for k in
                ('busy','mounted','ground','air','board','exit','call','lift','ready')}
        num = lambda key:None if r[key] is None else int(r[key])
        foot = r['foot'] or [None]*3
        rows.append(dict(n=i,solves=r['solves'],phase=r['rawPhase'],revision=r['revision'],
             live=witness(r['rawPhase'],r['busy'],r['cap'],r['ground'],r['mounted']),**bits,
             capsule=num('cap'),seatM=r['seat'],support=foot[0],gapM=foot[1],normalY=foot[2],
             from108M=math.dist(src[107]['p'],r['p']) if 108<=i<=148 else None,
             writes=r['published'],lastWrite=writes[r['published']-1][0] if r['published'] else None,
             lastLiftRider=num('rider'),berthPermit=num('permit'),deckFit=num('deck'),saves=r['saves']))
    # The JS and Python norms can disagree in the last bit. Keep the measured JS distance.
    assert abs(rows[127]['from108M']-x['walkM'])<1e-14
    assert rider_rows(x,rows)==66
    emit(out/'rider.json',x)
    with (out/'rider.csv').open('x',newline='') as f:
        w=csv.DictWriter(f,fieldnames=rows[0].keys(),lineterminator='\n')
        w.writeheader()
        w.writerows(rows)


if __name__=='__main__':
    root,full,low,out = map(Path,sys.argv[1:])
    out.mkdir(exist_ok=False)
    emit(out/'source.json',source(root))
    rider(low,archive(full),out)
