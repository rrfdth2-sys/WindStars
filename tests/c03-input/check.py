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


def web_summary(data):
    """Rebuild the observed HUD and event summary. Never derive opponent HP from a label."""
    start,frames,events=data['start'],data['rows'],data['events']
    assert data['fresh'] and not data['failure'] and not data['errors']
    assert data['entry']=='https://appassets.androidplatform.net/index.html'
    assert data['identity']['commit']=='63de75b59f15aaf1cebbc80daa60313360e010ab'
    assert data['identity']['model']==load('build.json')['model']
    assert data['identity']['runtime']==load('build.json')['runtime']
    assert all(e['trusted'] and e['source']=='touch' for e in events)
    assert start['quality']==2 and start['skills'] and start['bones']==65 and len(start['clips'])==28
    assert all(p['visible'] for p in start['points'].values())
    assert all(f['closed'] and not f['busy'] and f['quality']==2 and f['renderer']['calls']>0 for f in frames)
    assert len(frames)>0 and all(a['ts']<b['ts'] and a['step']<=b['step'] for a,b in zip(frames,frames[1:]))
    assert all(f['n']==i+1 for i,f in enumerate(frames))
    assert frames[0]['hp']==100
    def ranges(key,skip=('' ,)):
        result=[]
        for label,rows in groupby(frames,key=lambda f:f[key]):
            rows=list(rows)
            if label in skip:continue
            result.append([label,rows[0]['step'],rows[-1]['step'],len(rows)])
        return result
    hurt=[[r['step'],l['hp'],r['hp'],r['anim'],r['hint']] for l,r in zip(frames,frames[1:]) if l['hp']>r['hp']]
    inputs=[]
    for e in events:
        if e['type']=='lostpointercapture':continue
        r=next((f for f in frames if f['step']>e['step']),None)
        inputs.append(dict(event=e['type'],control=e['control'],id=e['id'],step=e['step'],
                           anim=e['anim'],age=e['age'],label=e['label'],xy=[e['x'],e['y']],
                           firstLaterDisplay=[r['step'],r['anim'],r['hint']] if r else None))
    downs=[e for e in events if e['type']=='pointerdown']
    attack=[e for e in downs if e['control']=='attack']
    hint=ranges('hint')
    return dict(variant=data['variant'],source=data['identity'],driver=data['driver'],engine=data['engine'],
                loaded=data['loaded'],poses=len(frames),stepRange=[frames[0]['step'],frames[-1]['step']],
                closed=all(f['closed'] for f in frames),fresh=data['fresh'],quality=start['quality'],
                screen=start['screen'],pixels=ranges('px'),start=start['p'],end=frames[-1]['p'],hurt=hurt,
                buttonDown=[e['control'] for e in downs],attackDownAt=[e['step'] for e in attack],
                hints=hint,hintWithoutBox=[f['step'] for f in frames if f['hint'] and not f['hintBox']],
                animations=ranges('anim'),charge=ranges('charge',(0,)),
                toast=ranges('toast'),inputs=inputs,shots=data['shots'],errors=data['errors'])

def validate_web_record(name, selected):
    """Recompute the report from a fresh-profile log, including all unseen phases."""
    data=readraw(name)
    original=(out/(name+'.json.gz')).read_bytes()
    report=web_summary(data)
    report['sha256']=sha(gzip.decompress(original))
    assert report==load(name+'.json'),name
    assert report['variant']==name.rsplit('-',1)[1] and 1<=report['loaded']<=101
    assert report['screen']==[844,390] and data['viewport']==dict(width=844,height=390)
    assert report['engine']=='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
    assert data['start']['colliders']==19636 and data['start']['services']==3
    assert abs(report['start'][0])<.1 and abs(report['start'][2]-115)<.1
    if report['variant']=='D':
        assert report['source']['web']=='c1c06468ed700c272cf44f0e40394842025030c29c1a4ad5dbe8eb8e4fd59e06'
        assert report['source']['launcher']=='647b797d0bbc33dfe15cd4480c93fc97de7715c207150233fbe2c34b4179c749'
    else:
        assert report['variant']=='Cue'
        assert all(report['source'][k]==load('build.json')[k] for k in ('web','launcher'))
    for shot in selected:
        path=out/(name+'-'+shot+'.png')
        b=path.read_bytes()
        record=data['shots'][shot]
        assert len(b)==record['bytes'] and sha(b)==record['sha256']
        assert b.startswith(b'\x89PNG\r\n\x1a\n')
        if not record.get('radar'):
            assert tuple(int.from_bytes(b[i:i+4],'big') for i in [16,20])==tuple(report['screen'])
    assert data['events'] and all(ev['after']<=report['poses'] for ev in data['events'])
    captured=set()
    for e in data['events']:
        if e['type']=='pointerdown':
            assert e['id'] not in captured
            captured.add(e['id'])
        if e['type'] in ('pointerup','pointercancel'):
            assert e['id'] in captured
            captured.remove(e['id'])
    assert not captured
    print(name,report['poses'],'observed frames,',len(data['events']),'touch events,',len(selected),'images verified')
    return data,report


def validate_slope():
    data,s=validate_web_record('web-D',['north','turned'])
    assert data['shots']['north']['sha256']!=data['shots']['turned']['sha256']
    assert s['poses']==187 and not s['hurt'] and not s['hints'] and not s['charge']
    assert s['buttonDown']==['stick','world','run','jump','stick','stick','attack','attack','Q']
    assert [e['xy'] for e in s['inputs'][:5]]==[[87,303],[89,303],[87,303],[538,146],[453,146]]
    assert [a[0] for a in s['animations']]==['idle','start','run','air','fall','glide','plunge','swim']
    assert all(r['stick']=='translate(0px, 0px)' and r['anim']=='idle' for r in data['rows'] if 132<=r['step']<=162)
    jump=next(e for e in s['inputs'] if e['control']=='jump' and e['event']=='pointerdown')
    assert jump['anim']=='fall' and jump['firstLaterDisplay'][1]=='glide'
    assert len([e for e in s['inputs'] if e['event']=='pointerup' and e['step']==372])==4
    assert all(not r['stick'] for r in data['rows'] if 378<=r['step']<=504)
    assert any(e['tag']=='duel-NOT-RUN' for e in data['observations'])
    assert all(r['hp']==100 for r in data['rows'])
    assert not any(r['anim'].startswith(('slash','lunge')) for r in data['rows'])


def validate_stationary():
    """After releasing the stick, rely on the actual opponent to engage."""
    result={}
    for variant in ('D','Cue'):
        name='native-stationary-'+variant
        data=readraw(name)
        r=result[variant]=native(name)
        assert data['scenario']['advance']==0 and r['end']=='target-dispersed'
        assert data['steps']==588 and data['initial']['home'][::2]==[-10,93]
        stick=[e for e in data['inputs'] if e['control']=='stick']
        assert stick[-1]['tick']==223 and stick[-1]['edge']=='pointerup'
        assert r['hurt']==[[319,100,89,'hit','受击中断']]
        assert [a[:3] for a in r['attackReleased']]==[
            [337,'recover',0],[362,'slash1',24],[387,'slash2',24],[412,'slash3',24]]
        assert [e[0] for e in r['enemyDamage']]==[351,376,403]
        assert [e[3] for e in r['enemyDamage']]==[36,12,-17]
        hits=[e for e in r['cues'] if e[0].startswith('命中')]
        assert [h[0] for h in hits]==['命中 · 1','命中 · 2','命中 · 3']
        assert [h[3] for h in hits]==([12,12,10] if variant=='D' else [25,27,29])
        prev,empty=data['rows'][437:439]
        assert prev['anim']==empty['anim']=='slash4' and prev['strike']>0>=empty['strike']
        assert not empty['visible'] and empty['enemy']==-17 and not empty['hint']
        assert not any(r['anim']=='heavy' for r in data['rows'])
        assert [data['rows'][t-1]['anim'] for t in [494,527,553]]==['dodge','lunge','dodge']
    for key in ('inputsExceptHint','stateExceptHint','anim','hurt','enemyDamage'):
        assert result['D'][key]==result['Cue'][key]
    print('Stationary response, 588 paired steps, real interruption, three hits, empty fourth swing.')


if __name__=='__main__':
    validate_native()
    validate_miss()
    validate_look()
    validate_slope()
    validate_stationary()
