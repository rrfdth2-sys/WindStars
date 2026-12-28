"""Audit the sanitized evidence. No original source, game package, saves or browser are required."""
from pathlib import Path
from math import floor
from collections import Counter
from identity import BASE,ROOT,BOOT,WEB,RUNTIME,j,h
from stats import report
import sys,re
assert __debug__
here=Path(__file__).resolve().parent
def read(k):return j(here/(k+'.json'))
def check_build():
    identity=read('identity')
    assert identity['source']==ROOT and identity['base']==BASE and identity['web']==WEB and identity['runtime']==RUNTIME
    assert identity['launcher']==BOOT and identity['deliveryFiles']==126 and identity['sources']==854 and identity['flags']==38
    patch=here/'candidate.patch'
    names=['src/nature.ts','src/scatter-trial.ts','src/world/p0-meadow137.ts','tools/m04-69.mjs']
    assert sorted(re.findall(r'^\+\+\+ b/(.+)$',patch.read_text(),re.M))==names
    assert 'VITE_WS_PRIVATE_P0_MEADOW137' in patch.read_text()
    assert all(k not in patch.read_text() for k in ('P0_BAKED136','P0_SLOTS134','P0_STATIC132','P0_DRAW129'))
    for mode in ['on','off','reverse']:
        proof=read(mode)
        assert proof['mode']==mode and proof['base']==BASE and proof['baseRoot']==ROOT
        assert proof['edits']==names and proof['patch']==h(patch) and proof['types'] and proof['observed']
        assert proof['storage']==30 and proof['reject']==6 and proof['assets']==70 and proof['runtime']==RUNTIME
        assert proof['webFiles']==101 and proof['oldWeb']==WEB and proof['verify']=='OK 101 '+proof['web']
        assert proof['flags']==38+(mode=='on') and proof['effective']==55+(mode=='on')
        assert proof['files']==854+(mode!='reverse')
        assert proof['identicalWeb']==(proof['web']==WEB)==(proof['launcher']==BOOT)==(mode!='on')
        assert (proof['source']==ROOT)==(mode=='reverse')
    assert read('on')['source']==read('off')['source']
def check_native():
    g=read('guards');a,b=g['A'],g['B'];rows=g['steps']
    assert len(rows)==54 and sum((2*q+3)**2 for q,*_ in rows)==g['comparisons']==2542
    assert g['wordComparisons']==342462960 and g['stock']==56 and g['empty']==31 and g['comparedMasks']==14
    assert max(x[-1]for x in rows)==b['peak']==14 and b['peakBytes']==8016792
    assert all(0<=x[3]<=1 and 0<=x[5]<=14 and (not x[5]or x[0]==2)for x in rows)
    assert b['hits']==sum(x[2]for x in rows)==55 and b['prepared']==sum(x[3]for x in rows)==7
    assert a['created']-a['retired']==b['created']-b['retired']==9 and b['flushed']==14
    assert a['created']-b['created']==b['hits']-b['prepared']
    assert [x[3]for x in rows[34:41]]==[1]*7 and rows[41][1:4]==[0,7,0]
def refs(frame):
    ids={x[1]for x in frame['enter']}
    return [u for u in frame['uploaded']if u[1]in ids]
def check_session(d):
    side=d['side'];r=d['frames'];expected=read('on')if side=='B' else read('identity')
    assert d['web']==expected['web'] and d['launcher']==expected['launcher'] and d['size']==[478,237]
    assert d['software']=='SwiftShader' and d['browser']=='158.0.8127.0'
    assert d['settings'][:5]==[2,True,True,9.1,0] and d['warm']['links']==26 and d['warm']['frames']==6
    assert d['errors']==[] and d['fresh'] and d['usage'][3:5]==[6,1] and d['exit']==d['profiles']==0
    s=d['integrity']
    assert s['offline'] and s['sample']==4 and s['depth']==24 and s['dpr']==1 and s['buffers']==[True,True]
    assert s['prevented'] and not s['routable'] and s['switches']>=2 and s['vehicles']==5 and s['lifts']==2
    assert len(r)==r[-1]['serial']-r[0]['serial']+1
    points={};last=None;parked={};buffers=set()
    for i,t in enumerate(r):
        assert t['steps']==t['solve']==6 and t['active']==49 and t['ecoSame']
        assert t['serial']==r[0]['serial']+i and t['rafNext']>0
        if t['point']!=None:points[t['point']]=t
        assert t['cbCPU']==None if side=='B' and not i else t['cbCPU']>0 and t['cbWall']>0
        assert sum(t[k][0]for k in ['mirrorUs','mainUs','gradeUs'])==round(t['renderCPU']*1000)
        assert len(t['enter'])==len(t['makeUs']) and len(t['leave'])==len(t['dropUs'])
        for key,prefix in [('makeUs','acquire'),('dropUs','drop')]:
            for ix,kind in enumerate(('CPU','Wall')):
                assert sum(u[ix]for u in t[key])==round(t[prefix+kind]*1000)
        a,z=floor(t['camera'][0]/10),floor(t['camera'][2]/10)
        current={str(a+x)+','+str(z+y)for x in range(-3,4)for y in range(-3,4)}
        if last is not None:
            assert current-last=={x[0]for x in t['enter']} and last-current=={x[0]for x in t['leave']}
        last=current
        if side=='A':
            assert t['disposed']==t['leave'] and not t['spare'] and not t['stage']
            assert all(not x[2]for x in t['enter'])
        else:
            assert not t['disposed']
            for k,oid,hit,n in t['enter']:
                assert hit==(k in parked)
                if hit:assert parked.pop(k)==oid
            for k,oid in t['leave']:assert k not in parked;parked[k]=oid
            if t['stage']:
                k,oid=t['stage'];assert k not in parked and t['prepUs'][0]>0;parked[k]=oid
            assert parked=={k:oid for k,oid,_ in t['spare']} and len(parked)<=14
            for k in parked:
                u,v=map(int,k.split(','))
                assert max(abs(u-a),abs(v-z))==4
        assert sum(x[3]for x in t['uploaded'])==t['gl']['meadow'] and sum(x[3]for x in t['deleted'])==t['gl']['removed']
        for u in t['uploaded']:
            assert u[0] in current and tuple(u)not in buffers and u[2]in ('position','tint','sway')
            buffers.add(tuple(u))
        for u in t['deleted']:buffers.remove(tuple(u))
    assert list(points)==list(range(16))
    assert [p['px']for p in points.values()]==[0,49,147,49,147,49,147,49,0]+[0]*7
    assert [p['walk']for p in points.values()if p['walk']]==list(range(1,8))
    assert [i for i,x in points.items()if x['enter']]==[2,3,4,5,6,7,12]
    assert all(len(points[i]['enter'])==7 for i in [2,3,4,5,6,7,12])
    assert all(points[i]['positionM']>points[i-1]['positionM']for i in range(9,16))
    assert 2.92<points[15]['positionM']<2.94
    for i in ([2,4,6] if side=='A'else [2]):
        u=refs(points[i])
        assert len(u)==12 and len({e[1]for e in u})==4 and sum(e[3]for e in u)==1236648
        assert Counter(e[4]for e in u)=={'mirror':9,'main':3}
        if side=='A':assert sorted(u)==sorted(points[i+1]['deleted'])
    return points
def timing():
    a,b=read('trackA'),read('trackB')
    x,y=map(check_session,(a,b))
    assert a['integrity']==b['integrity']
    for i in x:
        assert x[i]['window']==y[i]['window'] and x[i]['yaw']==y[i]['yaw'] and x[i]['pitch']==y[i]['pitch']
        assert [(t[0],t[3])for t in x[i]['enter']]==[(t[0],t[3])for t in y[i]['enter']]
        assert max(abs(j-k)for j,k in zip(x[i]['camera'],y[i]['camera']))<.001
    assert len(refs(x[12]))==21 and len(refs(y[12]))==9
    assert sum(t[3]for t in refs(x[12]))-sum(t[3]for t in refs(y[12]))==1236648
    assert all(p['acquireWall']/p['residual']>.84 for p in x.values()if p['enter'])
    s=report(a,b);assert s==read('timing') and s['status']=='HOLD'
    assert s['B']['hot']['acquired']==s['B']['hot']['reused']==35
    assert s['A']['hot']['acquireCPU']['sum']==360.923 and s['B']['hot']['acquireCPU']['sum']==.278
    assert s['A']['hot']['gl']['meadow']==2473296 and s['B']['hot']['gl']['meadow']==0
    assert s['A']['turn']['cbCPU']['p95']>s['B']['turn']['cbCPU']['p95']
    assert s['A']['hotRAF']['rate']>s['B']['hotRAF']['rate']
    assert {'hot.rafNext.p95','walk.cbCPU.p95','walk.rafNext.max'}<=set(s['regressions'])
    assert s['B']['fullRAF']['maxSpare']==8 and s['B']['fullRAF']['maxSpareBytes']==4633692
    for points,d in [(x,a),(y,b)]:
        subset=[t for t in d['frames']if t['serial']>=points[3]['serial']][:8]
        assert sum(t['solve']for t in subset)==48
        assert round(sum(t['rafNext']for t in subset),1)==(53331.2 if points is x else 57564.4)

def images():
    d=read('images')
    assert d['stock']['web']==WEB and d['pictures']['web']==read('on')['web']
    assert d['cells']==56 and d['bytes']==29476860
    assert d['collectionSHA']=='8536f8540cb420e35113e6652c2c36e84711a48d6c2acff8cd9debe331ce52c6'
    for k in ['stock','pictures']:
        assert d[k]['exit']==0 and d[k]['profiles']==0 and d[k]['usage'][3:5]==[6,1]
    assert [r['label']for r in d['views']]==['out','back','walk']
    assert sum(v['words']for v in d['views'])==19787691
    assert [v['startObjects']for v in d['views']]==[42,49,49]
    assert [v['outObjects']for v in d['views']]==[7,0,0]
    assert d['views'][2]['stepDistanceM']>.4
    for i,r in enumerate(d['views']):
        lanes={'mirror':768*480,'main':478*237,'shadow':1536*1536,'grade':478*237}
        sides=r['sides']
        assert [s['path']for s in sides]==list('ABA')
        assert len({s['tri']for s in sides})==len({s['calls']for s in sides})==1
        assert r['afterInput']['move']==[3,4,5][i] and r['afterInput']['key']==int(i==2)
        for side in sides:
            assert all(sum(side[k][metric]for k in lanes)==side[metric]for metric in ('calls','tri'))
            assert side['main']['water']==1 and side['mirror']['water']==0
            if 'pngRGBA'in side:assert side['pngRGBA']==side['grade']['hash']
        for k,n in lanes.items():
            assert all(side[k]['pixels']==n for side in sides)
            if k!='grade':
                assert sides[1][k]['audit']==sides[2][k]['audit']
                assert sides[1][k]['order']==sides[2][k]['order']
            if k!='mirror':
                assert len({s[k]['hash']for s in sides})==1 and all(not any(v.values())for v in r['results'][k].values())
            for pair,left,right in [('A0B1',0,1),('A0A2',0,2),('B1A2',1,2)]:
                assert (r['results'][k][pair]['count']==0)==(sides[left][k]['hash']==sides[right][k]['hash'])
        assert [r['results']['mirror'][k]['count']for k in ['A0B1','A0A2','B1A2']]==[[0,0,0],[1,3,2],[3,2,3]][i]
        assert r['drift']['mirror']['pixels']==int(i==2) and r['drift']['mirror']['max']==int(i==2)
def files():
    lines=(here/'SHA256SUMS').read_text().splitlines()
    checks={name:sha for sha,name in [line.split('  ',1)for line in lines]}
    assert len(lines)==len(checks)
    assert set(checks)=={p.name for p in here.iterdir()if p.is_file()and p.name!='SHA256SUMS'}
    for name,want in checks.items():
        assert re.fullmatch(r'[A-Za-z0-9_.-]+',name) and h(here/name)==want
if __name__=='__main__':
    files();check_build();check_native();timing();images()
    print('P0-137 verified. Original and rollback match. Hot hits 35/35. HOLD, default OFF.')

