"""Verify the isolated patch and recorded game evidence without a private game tree."""
from pathlib import Path
from hashlib import sha256
from itertools import groupby
import gzip,json,sys
base=Path(__file__).resolve().parents[2]
out=base/'checks/c03-input-20261229'
forge=base/'forge/c03-input'
sha=lambda b:sha256(b).hexdigest()
def load(name):
    return json.loads((out/name).read_bytes())
def readraw(name):
    return json.loads(gzip.decompress((out/(name+'.json.gz')).read_bytes()))
def spans(rows,key,skip=()):
    segments=[]
    for value,items in groupby(rows,key=lambda r:r[key]):
        section=list(items)
        if value not in skip:
            segments.append([value,section[0]['tick'],section[-1]['tick'],len(section)])
    return segments
def without(rows,keys):
    return [{k:v for k,v in row.items() if k not in keys} for row in rows]
def normalized(rows,keys):
    data=json.dumps(without(rows,keys),sort_keys=True,ensure_ascii=False,separators=(',',':')).encode()
    return sha(data)
def native(name):
    record=readraw(name)
    rows,inputs=record['rows'],record['inputs']
    start=record['initial']
    assert start['fresh'] and start['hero'][::2]==[0,115] and len(start['foes'])==6
    assert start['bindings']=='42e79c3ed5007e8c8ae8a88f96299d83f1afe310aa3cf4ccce28bad3001f9dd6'
    assert all(not f['practice'] for f in start['foes'])
    assert record['steps']==record['solver']==len(rows)
    assert [r['tick'] for r in rows]==list(range(1,len(rows)+1))
    assert all(r['other']==rows[0]['other'] for r in rows)
    assert all(r['hp']>0 for r in rows)
    damage=[]
    hurt=[]
    for prev,r in zip(rows,rows[1:]):
        if prev['hp']!=r['hp']:
            hurt.append([r['tick'],prev['hp'],r['hp'],r['anim'],r['hint']])
        if prev['enemy']!=r['enemy']:
            damage.append([r['tick'],r['anim'],prev['enemy']-r['enemy'],r['enemy'],r['visible'],r['hint']])
    assert hurt and damage and 0 < hurt[0][0] < damage[0][0]
    return dict(sha256=sha(gzip.decompress((out/(name+'.json.gz')).read_bytes())),
                fixedSteps=len(rows),collidersBeforeArm=start['colliders'],collidersAtEnd=record.get('colliders'),
                stateExceptHint=normalized(rows,{'hint'}),inputsExceptHint=normalized(inputs,{'hintBefore','hintAfter'}),
                motionExceptHintAndQueue=normalized(rows,{'hint','queue'}),
                pressed=[[e['tick'],e['control']] for e in inputs if e['edge']=='down'],
                attackReleased=[[e['tick'],e['anim'],round(60*e['age']),e['queue']] for e in inputs
                                if e['phase']=='duel' and e['control']=='KeyZ' and e['edge']=='up'],
                clearedOnPress=[[e['tick'],e['hintBefore']] for e in inputs if e['edge']=='down' and e['control']=='KeyZ'
                                and e['hintBefore'] and not e['hintAfter']],
                hurt=hurt,enemyDamage=damage,
                anim=spans(rows,'anim'),cues=spans(rows,'hint',['']),end=record['outcome'])

def validate_native():
    info=load('source.json')
    build=load('build.json')
    assert info['changed']['src/game.ts'][0]=='ac84fd6d0e41acd43db457ca6394be0f934a5b9b1d683659b950ac512fa2b71c'
    assert info['parent']==info['reverse']=='701134f53f37cf41fa780dfdae29f68c993b82c45a9e05a4eceec47e783717ae'
    assert info['pins']==83 and info['files']==857 and info['unchanged']==855
    assert set(info['changed'])=={'src/game.ts','tools/m04-69.mjs'}
    patch=(forge/'hit-cue.patch').read_bytes()
    assert info['patch']==sha(patch) and info['bytes']==len(patch)
    assert build['source']==info['source'] and build['typecheck'] and build['verified']=='OK 101 '+build['web']
    assert build['model']=='cc2b0e4f5699d6973fbde738722dda8aba452e8c2ccc44f9082b25e010363826'
    assert build['staticDigest']=='b2997732e85a4262860b20f54244222073d1f97d52fcbb3eb4178c9ba604e091'
    assert build['observed']=='1a320b76c2e28127291b2d54c781a04264b173f20fee19446d3a8c51f1907543'
    assert build['webByteDelta']==build['bytes']-28257902
    meta=load('native.json')
    for tag in ['cadence','metal','weak']:
        d,c=[native('native-'+tag+'-'+v) for v in ('D','Cue')]
        assert [d,c]==[meta[tag][v] for v in ('D','Cue')]
        for field in ('fixedSteps','stateExceptHint','inputsExceptHint','hurt','enemyDamage','anim','attackReleased'):
            assert d[field]==c[field],(tag,field)
        assert d['end']==c['end']=='target-dispersed'
        assert not any(h.startswith('命中') for _,h in c['clearedOnPress'])
        assert [v[2] for v in d['enemyDamage']]==([19,24,29] if tag=='weak' else [19,24,29,34])
        assert [v[3] for v in d['enemyDamage']]==([36,12,-17] if tag=='weak' else [76,52,23,-11])
        for variant in (d,c):
            assert [v[0] for v in variant['anim'] if v[0].startswith('slash')]==['slash1','slash2','slash3','slash4','slash1']
            assert len([r for r in variant['anim'] if r[0]=='dodge'])==2
            assert [r[0] for r in variant['cues'] if r[0].startswith('命中')]==[r[-1] for r in variant['enemyDamage']]
            assert ['闪避收招','踏风突进']==[r[0] for r in variant['cues'][-2:]]
        if tag=='weak':
            assert d['hurt']==[[340,100,89,'hit','受击中断']]
            assert all(v[0]!='heavy' for v in d['anim'])
            assert not any(v[0]=='命中 · 4' for v in c['cues'])
        else:
            assert d['hurt']==[[635,100,82,'hit','']]
            assert [v[0] for v in d['enemyDamage']]==[667,687,712,748]
        if tag=='cadence':
            assert [v[0] for v in d['attackReleased']]==[653,668,688,713]
            assert [v[3] for v in d['cues'][:4]]==[2,2,2,29]
            assert [v[3] for v in c['cues'][:4]]==[20,25,29,29]
        if tag=='metal':
            assert [(a,q) for n,k,a,q in d['attackReleased'][1:]]==[(6,[]),(7,['slash']),(8,[]),(9,['slash']),(10,[]),(11,['slash'])]
        print(tag,d['fixedSteps'],'paired steps, HP, motion, queue and inputs agree')
    assert meta['cadence']['D']['motionExceptHintAndQueue']==meta['metal']['D']['motionExceptHintAndQueue']


def validate_miss():
    info=load('source.json')
    remote=load('restore.json')
    assert remote['parent']==remote['reverse']==info['parent']
    assert remote['forward']==info['source'] and remote['patch']==info['patch']
    assert remote['restoredFiles']==info['files'] and remote['duplicateRejected']
    b=(forge/'hit-cue.patch').read_bytes()
    from hashlib import sha1
    assert sha1(b'blob '+str(len(b)).encode()+b'\x00'+b).hexdigest()==remote['blob']
    res=load('miss.json')
    for label in ('D','Cue'):
        name='native-miss-'+label
        assert native(name)==res[label]
        r=readraw(name)
        assert r['outcome']=='turn-away'
        assert r['steps']==408
        assert res[label]['enemyDamage']==[[372,'slash1',19,36,True,'命中 · 1']]
        assert any(v['control']=='stick' and v['tick']==373 and v['args']==[.43,-.903] for v in r['inputs'])
        a,b=r['rows'][390:392]
        assert a['anim']==b['anim']=='slash2' and a['strike']>0>=b['strike']
        assert a['visible'] and b['visible'] and a['enemy']==b['enemy']==36
        if label=='Cue':
            assert a['hint']=='命中 · 1'
        assert not b['hint'] and not any(t['hint']=='命中 · 2' for t in r['rows'])
    for field in ['stateExceptHint','inputsExceptHint','hurt','enemyDamage','anim']:
        assert res['D'][field]==res['Cue'][field]
    print('408 paired turn-away steps, no false second hit. Restored the recorded Four source digest.')


def validate_look():
    from math import isclose
    data=readraw('native-look-D')
    rows=data['rows']
    assert data['fresh'] and len(rows)==data['ticks']==368 and len(data['events'])==28
    assert [r['t'] for r in rows]==list(range(1,369))
    at=lambda t:rows[t-1]
    assert all(r['hp']==100 and not r['queue'] and not r['anim'].startswith(('slash','heavy')) for r in rows)
    assert all(at(t)['stickX']==at(t)['stickY']==0 for t in range(91,102))
    assert (at(94)['yaw'],at(94)['pitch'],at(94)['distance'])==(0,.115,6.25)
    for k,value in [('yaw',.5),('pitch',.175)]:
        assert isclose(at(98)[k],value) and isclose(at(101)[k],value)
    assert at(98)['distance']==6.25 and isclose(at(101)['distance'],5.3)
    assert at(112)['anim']=='run' and at(122)['anim']=='sprint' and isclose(at(126)['heading'],.91)
    assert [at(i)['anim'] for i in (127,146,176,215,236)]==['jump','air','fall','land','idle']
    assert all(r['stickId']==-1 and not r['stickX'] and not r['stickY'] for r in rows[130:])
    assert all(r['attackOwner']==10 and r['charge']==1 for r in rows[280:285])
    for t in [286,334]:
        assert at(t)['attackOwner'] is None and at(t)['charge']==0 and at(t)['hint']=='已取消'
    assert at(368)['pointers']==0 and not at(368)['keys']
    print('D native look, pinch, gait, interruption and pointer ownership agree across 368 steps.')

if __name__=='__main__':
    validate_native()
    validate_miss()
    validate_look()
