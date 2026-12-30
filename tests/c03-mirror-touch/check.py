"""Offline evidence verification. Never runs a browser, a game or an Android tool."""
from pathlib import Path
from hashlib import sha256
from math import atan2, cos, degrees, hypot, isclose, sin
import json, gzip, sys

if not __debug__: raise RuntimeError('Run without -O')
HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[1]
OUT=ROOT/'checks/c03-mirror-touch-20261230'
CODES=('split','gap','windows','controls','hit')
DODGE='adda7034a25558ae3ae66ee8b39e7616b1403cd40faf0f437217db250e72800f'
MOBILE='5e555ce4340155d08b940ce6112091f95efc8b890721011e19605da052fc4d49'
GAME='7993754669f1a275eccccd4e6cfab22541daa711879897129121539d53218c31'
MODEL='cc2b0e4f5699d6973fbde738722dda8aba452e8c2ccc44f9082b25e010363826'


def sha(b): return sha256(b).hexdigest()
def read(name): return json.loads((OUT/name).read_bytes())
def unzip(name): return gzip.decompress((OUT/name).read_bytes())
def approx(a,b): return isclose(a,b,abs_tol=1e-9)


def lineage():
    s=read('lineage.json')
    patch=(ROOT/'forge/c03-mirror-touch/dodge.patch').read_bytes()
    assert sha(patch)==s['patch']['patch']=='c89b96fd7860db96ad254a683c663be4da129a559ba907f9397613a76ac5ecbc'
    assert [i[6:] for i in patch.decode().splitlines() if i.startswith('+++ b/')]==s['patch']['changed']==['src/main.ts','tools/m04-69.mjs']
    assert s['source']['MirrorK']['source']==s['patch']['parent']==MOBILE
    assert s['source']['Dodge']['source']==s['patch']['candidate']==DODGE
    assert s['source']['MirrorK']['game']==s['source']['Dodge']['game']==GAME
    assert s['source']['MirrorK']['commandsToEnd']==s['source']['FourD']['commandsToEnd']
    assert s['source']['Quad']['commandsToEnd']==s['source']['TapAim']['commandsToEnd']!=s['source']['FourD']['commandsToEnd']
    assert len({r['animation'] for r in s['source'].values()})==1 and s['model']==MODEL
    assert [s['bones'],s['clips'],s['faces']]==[65,28,169202]
    assert s['packageAssetsCompared']==101
    assert s['priorDeliveryDigest']=='6a990be8405edff03d64217997953863407b9178d3220b8c54fb6941e0e1f723'
    assert s['sameAssets']==70 and s['patch']['rollback'] and s['patch']['duplicateRejected'] and s['patch']['reapplied']
    assert s['build']==dict(typecheck=True,effective=57,entries=101,pins=87,storage=30,rejected=6)
    assert s['verified']=='OK 101 '+s['web']
    return s


def sessions(name,identity,hashes):
    samples={}
    raw=unzip(name+'.jsonl.gz').splitlines(keepends=True)
    assert len(raw)==len(CODES)
    for scenario, b in zip(CODES,raw):
        assert sha(b)==hashes[name+'-'+scenario]
        x=json.loads(b)
        config=x['config']
        assert x['beforeArm']==19630 and config['scenario']==scenario
        assert config['source']==identity['source'] and config['main']==identity['main'] and config['game']==GAME
        assert config['flags']==57 and config['model']==MODEL
        tape=(HERE/'schedule.mjs').read_text()
        if scenario not in ('split','gap'):
            stop='  else throw Error(profile)'
            tape=tape.replace(stop,(HERE/'extra.mjs').read_text()+stop)
        assert sha(tape.encode())==config['schedule']
        assert config['frame']=='c140dc80df6cbcd83a4411decf8f45b9d78f7246dcb82ce5b169a6a3cbb86f48'
        assert all(r['n']==r['solver']==i and r['buffers']==[True,True] and r['guarded']
                   for i,r in enumerate(x['rows'],1))
        assert x['rows'][59]['grounded'] and x['rows'][59]['anim']=='idle'
        # Recompute the original max-100ms accumulation, including zero-step updates.
        acc=0.0
        fixed=0
        last=0
        for f in x['frames']:
            assert f['from']==fixed and f['now']>=last
            dt=min(.1,(f['now']-last)/1000)
            acc+=dt
            while acc>=1/60:
                acc-=1/60
                fixed+=1
            assert f['n']==f['fixed']==fixed and approx(f['acc'],acc) and approx(f['dt'],dt)
            last=f['now']
        assert fixed==len(x['rows'])
        assert all(a['at']<=b['at'] for a,b in zip(x['events'],x['events'][1:]))
        samples[scenario]=x
    return samples


def run_at(x,label):
    item=next(r for r in x['cases'] if r['name']==label)
    r=x['rows'][item['from']:item['to']]
    origin=x['rows'][item['from']-1]['p']
    assert [b-a for a,b in zip(origin,r[-1]['p'])]==item['delta']
    return item,r


def direction(x,label,side):
    item,r=run_at(x,label)
    first=r[0]
    h=first['heading']
    assert first['anim']=='dodge' and first['grounded'] and approx(first['left'],.4)
    assert sum(row['anim']=='dodge' and row['age']==0 for row in r)==1
    look=first['look']
    v=first['v']
    def axes(p):
        x,_,z=p
        return x*cos(h)+z*sin(h),x*sin(h)-z*cos(h)
    right,forward=axes(look)
    assert approx(right,side) and approx(forward,1-abs(side))
    x,z=axes(v)
    assert approx(x,side*13) and approx(z,(1-abs(side))*13)
    d=axes(item['delta'])
    return dict(first=first['n'],heading=round(h,5),initialRightForward=[round(x,5),round(z,5)],
                rightForwardMetres=[round(u,5) for u in d],finalBodyDegrees=round(degrees(r[-1]['facing']),3))


def regression(a,b):
    same=[]
    for name in CODES:
        l,r=a[name],b[name]
        assert l['frames']==r['frames']
        assert [[e['at'],e['n'],e['edge']] for e in l['events']]==[[e['at'],e['n'],e['edge']] for e in r['events']]
        assert all(x[k]==y[k] for x,y in zip(l['rows'],r['rows']) for k in x if k not in ('look','p','v'))
        if name in ('split','controls','hit'):
            assert all(l[k]==r[k] for k in ('events','rows','cases'))
            same.append([name,len(l['rows'])])
    assert a['split']['rows'][:60]==a['gap']['rows'][:60]==b['gap']['rows'][:60]
    assert a['gap']['events'][:7]==b['gap']['events'][:7]
    assert [e['edge'] for e in a['split']['events']]==[e['edge'] for e in a['gap']['events']]
    assert a['gap']['frames'][10]['ms']==350
    assert [e['n'] for e in a['gap']['events'][:7]]==[60]*7
    assert a['gap']['events'][2]['queue'][0][0]=='dodge' and a['gap']['events'][2]['stickX']==1
    assert a['gap']['events'][5]['queue'][0][0]=='dodge' and a['gap']['events'][5]['stickId']==-1
    assert all(r['anim']=='idle' for r in run_at(b['controls'],'nudge')[1])
    assert [f['n']-f['from'] for f in b['windows']['frames'][10:13]]==[0,0,1]
    for sample in (a,b):
        x=sample['windows']
        twice=[e for e in x['events'] if e['phase']=='zeroThenOne' and e['edge'][1]=='dodge' and e['edge'][3]=='pointerdown']
        assert len(twice)==2 and twice[0]['queue']==twice[1]['queue'] and len(twice[0]['queue'])==1
        assert x['rows'][191]['heading']==-.275 and x['rows'][191]['yaw']==0
        assert x['rows'][191]['stickId']==-1 and x['rows'][191]['cameraFingers']==0
        assert any(e['cameraFingers']==1 and e['stickId']==18 and e['edge'][1:4]==['dodge',20,'pointerdown'] for e in x['events'])
        control=sample['controls']
        assert [e['mode'] for e in control['events'] if e['edge'][1]=='mode']==[False,True]
        for name in ('mode','modeBack','blur','threeCancel'):
            _,rows=run_at(control,name)
            assert all(not f['queue'] and not f['cameraFingers'] and f['stickId']==-1 and f['attack'] is None
                       and not f['charge'] and f['anim']=='idle' for f in rows)
        assert run_at(control,'sword')[1][0]['anim']=='slash1'
        assert run_at(control,'jump')[1][0]['anim']=='jump'
        assert run_at(control,'noShiftQ')[1][0]['anim']=='lunge'
    prior=gzip.decompress((ROOT/'checks/c03-quad-web-20261229/quad.json.gz').read_bytes())
    assert sha(prior)=='8a55d20ce0c116cc7a1ed37fcfbdde6ad09cf1fdfd1301827bb5d2953bff622d'
    prev=json.loads(prior)
    def edge(e): return [e[k] for k in ('control','id','type','x','y','source')]
    hit=b['hit']
    assert [[e['n'],*e['edge'][1:]] for e in hit['events'][:19]]==[[e['step'],*edge(e)] for e in prev['events'][:19]]
    original=prev['events'][-6:]
    t=prev['rows'][original[0]['after']-1]['observed']
    replay=[e['edge'] for e in b['windows']['events'] if e['phase']=='recorded']
    assert replay==[[round(e['received']-t,1),*edge(e)] for e in original]
    assert approx(b['windows']['frames'][next(i for i,f in enumerate(b['windows']['frames']) if f['phase']=='recorded')]['ms'],
                  prev['rows'][original[0]['after']]['observed']-t)
    hp=[[y['n'],x['hp'],y['hp'],y['grounded']] for x,y in zip(hit['rows'],hit['rows'][1:]) if x['hp']>y['hp']]
    assert hp==[[401,100,89,False],[528,89,78,True]]
    assert [hit['rows'][i-1]['anim'] for i in (267,268,325,528,577)]==['climb','air','glide','hit','slash1']
    assert hit['rows'][528]['queue'][0][0]=='dodge' and not hit['rows'][534]['queue']
    assert all(r['anim']!='dodge' for r in hit['rows'])
    runs={}
    for key,entry,old,new in [('split','side',1,1),('gap','side',0,1),('windows','zeroThenOne',0,1),
                              ('windows','plainAfter',0,0),('windows','recorded',0,1),('windows','threePan',0,-1)]:
        runs[key+'-'+entry]=dict(shipping=direction(a[key],entry,old),candidate=direction(b[key],entry,new))
    return dict(stepsEach=sum(len(r['rows']) for r in a.values()),eventsEach=sum(len(r['events']) for r in a.values()),
                framesEach=sum(len(r['frames']) for r in a.values()),identical=same,damageToHero=hp,cases=runs)


def browser(s,hashes):
    raw=unzip('web.json.gz')
    assert sha(raw)==hashes['web']=='2f415358cb9e5cd0411d1486b70bd8a1d2a8a6fbd9c0f1903e400227d2a50c53'
    data=json.loads(raw)
    assert data['driver']==sha((HERE/'touch.mjs').read_bytes()) and data['manifest']==s['web']
    assert data['entry']=='https://appassets.androidplatform.net/index.html' and data['fresh']
    assert data['loaded']==90 and not data['errors'] and not data['failure']
    assert (OUT/'render-status.log').read_text().splitlines()[-1]=='Closed the test browser.'
    init,rows,events=data['initial'],data['rows'],data['events']
    assert init['screen']==[844,390] and init['dpr']==1 and init['bones']==65 and init['clips']==28
    assert init['colliders']==19636 and init['services']==3 and init['courtSkills']
    assert all(k['visible'] for k in init['points'].values()) and hypot(init['p'][0],init['p'][2]-115)<.1
    assert len(rows)==19 and len(events)==15
    for i,r in enumerate(rows):
        assert r['n']==i+1 and r['step']==42+6*i and r['grounded'] and r['guarded'] and r['hp']==100
        assert r['buffers']==[True,True] and r['quality']==2 and not r['adaptive'] and r['px']==init['screen']
        assert r['renderer']['calls']>0 and not r['stick'] and not r['charge']
        assert r['anim']==('dodge' if 78<=r['step']<=96 else 'idle')
    for e in events:
        a,b=rows[e['after']-1:e['after']+1]
        assert e['trusted'] and e['source']=='touch' and e['step']==a['step']<b['step']
        assert a['observed']<=e['received']<=b['observed']
    def group(first,last,keys,stop):
        part=events[first:last]
        assert [e['key'] for e in part if e['type']=='pointerdown']==keys
        assert len({(e['step'],e['after']) for e in part})==1
        for k in keys:
            p=[e for e in part if e['key']==k]
            assert [e['type'] for e in p]==['pointerdown',stop,'lostpointercapture']
            assert len({e['id'] for e in p})==1
        j=part[0]['after']
        prev,nxt=rows[j-1:j+1]
        return dict(step=prev['step'],nextStep=nxt['step'],nextAnimation=nxt['anim'],
                    eventTimestampSpanMs=round(part[-1]['at']-part[0]['at'],2),
                    eventListenerSpanMs=round(part[-1]['received']-part[0]['received'],2),
                    firstStampToListenerMs=round(part[0]['received']-part[0]['at'],2),
                    rafGapMs=round(nxt['ts']-prev['ts'],2),observerGapMs=round(nxt['observed']-prev['observed'],2))
    right=group(0,6,['stick','dodge'],'pointerup')
    cancel=group(6,15,['stick','attack','world'],'pointercancel')
    assert (right['step'],cancel['step'])==(72,120)
    assert [(e['x'],e['y']) for e in events[:2]]==[(129,303),(683,264)]
    a,b=[next(r['p'] for r in rows if r['step']==n) for n in (72,102)]
    return dict(rows=len(rows),events=len(events),right=right,cancel=cancel,steps=[72,102],
                rightForwardMetres=[round(b[0]-a[0],6),round(a[2]-b[2],6)],
                framesAfterCancel=sum(r['step']>120 for r in rows),
                hardware='NOT RUN',natural200To600msRafDodge='NOT RUN')


if __name__=='__main__':
    info=lineage()
    hashes=read('hashes.json')
    a=sessions('shipping',info['source']['MirrorK'],hashes)
    b=sessions('candidate',info['source']['Dodge'],hashes)
    results=dict(native=regression(a,b),web=browser(info,hashes))
    if sys.argv[1:]==['--print']:
        print(json.dumps(results,indent=2,ensure_ascii=False))
    else:
        assert len(sys.argv)==1 and results==read('result.json')
        print('Verified Mirror K build lineage, both native tapes, natural hit and actual browser input.')
        print('Native steps each:',results['native']['stepsEach'],'Web touches including capture loss:',results['web']['events'])
