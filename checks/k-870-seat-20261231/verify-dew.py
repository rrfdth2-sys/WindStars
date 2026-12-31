"""Offline checks on genuine high-quality openWorld touch logs. No game code needed."""
import runpy,json,hashlib,math,itertools,collections,lzma,sys,os,re
from pathlib import Path
if not __debug__:raise RuntimeError()
os.umask(0o077)
sha=lambda b:hashlib.sha256(b).hexdigest()
here=Path(__file__).resolve().parent
def one(xs):
 assert len(xs)==1,xs[:2]
 return xs[0]
target=here/'dew'
def journey(p,rows):
    ev=p['events']; snaps={e['label']:e for e in ev if e['name']=='snapshot'}
    clicks=[x for x in p['touch'] if x['kind']=='click']
    points={r['n']:r for r in rows}
    def snap(k):return points[snaps[k]['n']]
    def at(t):return [e for e in clicks if e['key']==t]
    summary=dict(mode='independent fresh exploration from the Library readback; no shared profile or railway segment',browser=p['browser'],
        gameplaySteps=[rows[0]['n'],rows[-1]['n']],samples=len(rows),touchEvents=len(p['touch']),trustedClicks=len(clicks),
        seenUnique=len(set(p['asked'])),android='NOT RUN',windows='NOT RUN',joinedRailwaySession=False)
    assert p['source']=='3a2fafd34ad403a461a095772144d1142f2a98225306765c323f5598e2dbc024'
    assert p['manifest']=='029368e6c0c4ef63d3b366165e71f172850523d2460c030b5e493103d23f4917'
    assert p['launcher']=='a368ee16b4a75e511a948d7084efe49a5e6072cd146342893955da7eb598241f'
    assert p['fresh'] and p['documents']==1 and not p['errors'] and not p['missing']
    opened=one([x for x in ev if x['name']=='document'])
    assert opened['production'] and opened['openWorld'] and opened['high'] and opened['fresh']
    assert len(points)==len(rows) and all(x['trusted'] and x['pointer']=='touch' for x in p['touch'])
    assert all(r['high'] and r['screen']==[800,400] and r['hp']==100 and not r['unsafe'] and not r['block'] for r in rows)
    assert all(r['sealed'] and r['closed'] and all(r['closed']) and r['buffers']==[True,True] and
        r['guard']==[7784,5,2] and r['solver']==[r['n'],r['n'],0] and not r['call'] and not r['rideCSS'] for r in rows)
    assert all(a['at']<b['at'] and 0<b['n']-a['n']<=6 for a,b in zip(rows,rows[1:]))
    summary.update(dualBuffers=True,lowStep=rows[0]['n'],railVehicles=5,lifts=2,solverBypasses=0,normalInputOnly=True)
    empty=one([x for x in ev if x['name']=='empty'])
    ready=one([x for x in ev if x['name']=='ready'])
    assert empty['slot'] and empty['visits']==0 and empty['quests']==0
    assert ready['coarse'] and ready['multi'] and ready['q']==2 and not ready['adaptive']
    assert ready['res']==[800,400,800,400] and p['browser']=='158.0.8127.0'
    assert p['viewport']==[800,400] and math.dist(snap('meadow')['p'],[0,18.3,115])<.05
    assert one([x for x in ev if x['name']=='standalone-exploration'])
    assert not p.get('stationComplete') and not p['layouts']
    assert all(not x['key'].startswith(('yard/','rail/')) for x in clicks)
    assert all(r['cap'] and not r['busy'] and r['stick'] and not r['coach'] for r in rows)
    assert len(at('ws-land'))==len(at('atlas'))==len(at('L-2'))==len(at('dew'))==1
    assert at('ws-land')[0]['n']==at('atlas')[0]['n']==at('L-2')[0]['n'] and not at('ws-land')[0]['busy']
    assert all(not e['off'] and e['under']==e['key'] for e in clicks if e['key']!='stick')
    assert p['complete'] and p['exploration'] and not p.get('hold')
    assert len(at('map'))==3 and len(at('wayNavigate'))==2
    jumpSteps=[e['n'] for e in at('ws-land')]
    assert [r['n'] for r,s in zip(rows,rows[1:]) if math.dist(r['p'],s['p'])>1.5]==jumpSteps
    origin=snap('dew-fork');end=snap('explored')
    assert '传送至 L-2' in one([x for x in ev if x['name']=='dewPick'])['preview']
    assert math.dist(origin['p'],[-106,-26,-160])<.8 and math.dist(end['p'],origin['p'])<.95
    legs=['dew-fork','dew-guide','young','young-view','eaves','cascade-seen','fork-return','collected','explored']
    assert [snap(k)['n'] for k in legs]==sorted(snap(k)['n'] for k in legs)
    assert all(snap(k)['ground'] and snap(k)['cap'] and not snap(k)['busy'] for k in legs)
    assert '沿干路找幼菌' in snap('dew-guide')['guide'] and '顺着菌群找双檐' in snap('young-view')['guide']
    assert '沿干路回岔口' in snap('cascade-seen')['guide'] and '一滴过双檐' in snap('collected')['guide']
    area=[e for e in ev if e['name']=='walking']
    assert len(area)==2 and all(e['layer']=='L-2' and 'm04Cascade' in e['tabs'] for e in area)
    assert '一滴过双檐' in area[-1]['panel'] and '已收录' in area[-1]['panel'] and '再访双檐' in area[-1]['panel']
    assert '一滴过双檐' not in area[0]['panel'] and '沿北壁寻露' in area[0]['panel']
    assert any(e['key']=='stick' and e['n']>=origin['n'] and e['kind']=='pointerdown' for e in p['touch'])
    travel=[r for r in rows if origin['n']<=r['n']<=end['n']]
    d=sum(math.dist((a['p'][0],a['p'][2]),(b['p'][0],b['p'][2])) for a,b in zip(travel,travel[1:]))
    assert 17<d<25 and max(abs(r['p'][1]+26) for r in travel)<.5
    assert all(r['ground'] and abs(r['p'][1]+26)<.2 for r in travel)
    assert all(snap(k)['axis']=='' for k in ['young','eaves','fork-return','explored'])
    assert not end['dialog'] and end['stick'] and '一滴过双檐' not in end['guide']
    assert any('水珠落到下一层' in r['guide'] for r in travel)
    assert '已收录' in snap('collected')['guide']
    for start,finish in [('dew-guide','young'),('young-view','eaves'),('cascade-seen','fork-return')]:
        moves=[e for e in p['touch'] if e['kind']=='pointerdown' and e['key']=='stick' and snap(start)['n']<=e['n']<=snap(finish)['n']]
        assert moves
        for press in moves:
            assert any(u['id']==press['id'] and u['kind']=='pointerup' and press['n']<=u['n']<=snap(finish)['n'] for u in p['touch'])
    summary.update(exploration=dict(entry=origin['p'],finish=end['p'],stageSteps={k:snap(k)['n'] for k in legs},sessionJournal='一滴过双檐',
        displayOnReopen=area[-1]['panel'],sameLayer=True,groundSamples=sum(r['ground'] for r in travel),samples=len(travel),observedWalkXZ_m=d),
        travelButtonSteps=jumpSteps,transientNoGround=[r['n'] for r in rows if not r['ground']],firstGroundAfterJump=next(r['n'] for r in rows if r['ground'] and r['n']>jumpSteps[0]))
    return summary
def check(raw):
    p=json.loads(raw['receipt.json']);rows=list(map(json.loads,raw['frames.jsonl'].splitlines()));status=json.loads(raw['once.json'])
    assert status['exclusive'] and status['attempts']==1 and status['started'] and status['launcher']==p['launcher'] and status['input']==p['manifest']
    generated=runpy.run_path(str(here/'dew-pass.py'))['derive']()
    assert status['walk']==sha(generated['walk.mjs']) and status['driver']==sha(generated['desk.mjs'])
    assert status['browser']=='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
    assert p['complete'] and status['exit']==0
    result=journey(p,rows)
    return result
def bundle(source):
    raw={k:(source/('touch/'+k if k!='once.json' else k)).read_bytes() for k in ['receipt.json','frames.jsonl','once.json']}
    assert not any(re.search(rb'/(?:workspace|home)/|libfile_|[A-Za-z]:\\\\Users|storageState|windstars\.save\.2|BEGIN [A-Z ]*PRIVATE KEY',data) for data in raw.values())
    result=check(raw);index={}
    target.mkdir(exist_ok=True)
    for k,data in raw.items():
        packed=lzma.compress(data,preset=6);dest=target/(k+'.xz')
        if dest.exists():assert dest.read_bytes()==packed
        else:dest.write_bytes(packed)
        index[k]=dict(bytes=len(data),sha256=sha(data),compressed=len(packed),compressedSHA256=sha(packed))
    for name,record in [('streams.json',index),('journey.json',result)]:
        (target/name).write_text(json.dumps(record,ensure_ascii=False,indent=2)+'\n')
def audit():
    raw={}
    for k,m in json.loads((target/'streams.json').read_bytes()).items():
        assert k in ('receipt.json','frames.jsonl','once.json')
        packed=(target/(k+'.xz')).read_bytes()
        assert len(packed)==m['compressed'] and sha(packed)==m['compressedSHA256']
        data=lzma.decompress(packed)
        assert len(data)==m['bytes'] and sha(data)==m['sha256'];raw[k]=data
    result=check(raw)
    assert result==json.loads((target/'journey.json').read_bytes())
    print('Independent exploration logs verified',result['gameplaySteps'],result['samples'],result['trustedClicks'])
if __name__=='__main__':
    if len(sys.argv)==2:bundle(Path(sys.argv[1]))
    audit()
