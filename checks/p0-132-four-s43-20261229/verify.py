"""Offline verification of the public receipts. No package, player data or network."""
import json, math, re, statistics
from pathlib import Path
from datetime import datetime
from identity import BASE, MANIFEST, BOOT, RUNTIME, MEMBERS, ZIP, SOURCE, PINS, digest
assert __debug__
root=Path(__file__).resolve().parent
paths=['src/cartography/m02-s43-carrier.ts','src/world/p0-four-s43.ts','src/world/p0-terrain59.ts','tools/m04-69.mjs']
lanes=['mirror','main','shadow','grade']
def data(name):return json.loads((root/(name+'.json')).read_bytes())
def sha(s):return bool(re.fullmatch('[0-9a-f]{64}',s))
def inputs():
    i=data('identity')
    for k,v in dict(base=BASE,web=MANIFEST,launcher=BOOT,runtime=RUNTIME,memberIndex=MEMBERS,archive=ZIP,checks=126,
            webFiles=101,runtimeFiles=17,reportedSource=SOURCE,code=PINS).items():assert i[k]==v,k
    p=root/'candidate.patch';sha256=digest(p)
    assert sha256=='1f0f6f123338f95b931df7dac29af464c6bb9b9293506968334e9239f5d83f68'
    patch=p.read_text()
    assert re.findall(r'^\+\+\+ b/(.*)$',patch,re.M)==paths
    assert re.findall(r'^--- (.*)$',patch,re.M)==['a/'+paths[0],'/dev/null','a/'+paths[2],'a/'+paths[3]]
    assert [x for x in patch.splitlines()if x.startswith('-')and not x.startswith('---')]==[
        '-    "src/cartography/m02-s43-carrier.ts": "23d912c4cd3abc6b563585d5fc4e4203567601c39c3bab3940a6d161693ac656",']
    for mode in ('baseline','on','off','reverse'):
        f=data(mode);on=mode=='on';apply=mode in ('on','off')
        assert f['base']==BASE and f['mode']==mode and f['baseRoot']==SOURCE and f['oldWeb']==MANIFEST
        assert f['patch']==(None if mode=='baseline' else sha256)and f['edits']==([] if mode=='baseline' else paths)
        assert f['source']==('1f1bcd93feedf682d12123c4f7abd62352ae271de704e9abd792c3c2255054ed'if apply else SOURCE)
        assert f['files']==857+apply and f['pins']==83+2*apply and f['flags']==40+on and f['effective']==57+on
        assert f['types']and f['storage']==30 and f['reject']==6 and f['reachable']==29 and f['assets']==70
        assert f['runtime']==RUNTIME and f['versions']==data('baseline')['versions']and len(f['versions'])==8
        assert f['observed']=='520e452f85a0a6fc9a6200fed7f61376def2c910532345826c5e5144d34594d8'
        assert f['webFiles']==101 and f['unchanged']==(78 if on else 101)and f['identicalWeb']==(not on)
        assert f['web']==('0e77b02ef6d2e9e35dafdd0e407a0d6e3371757832fd789357859912acf69856' if on else MANIFEST)
        assert f['launcher']==('5fb219e74c339d0439cd4f80995156591770f980c2845fd179616801a68e693a' if on else BOOT)
        assert f['verify']=='OK 101 '+f['web']
def environment(d,mode):
    e=d['environment'];base=data('baseline'if mode=='survey' else 'on')
    assert d['baseline']==BASE and e['mode']==mode and all(e[k]==base[k]for k in ('web','launcher'))
    assert [e[k]for k in ('size','gpu','browser','msaa','depth','dpr')]==[[478,237],'SwiftShader','158.0.8127.0',4,24,1]
    assert e['offline']and e['fresh']and e['warm']=='complete'and e['errors']==0
    assert e['settings']==[2,True,True,9.1,0,True,False] and e['buffers']==[True,True] and e['blocked']
    assert e['bodies']==627 and e['colliders']==19636
    assert e['input']==dict(down=1,up=1,key=int(mode=='visual'),release=int(mode=='visual'),
        move={'survey':4,'visual':5,'tail':18}[mode])
    process=e['process']
    assert process['code']==process['foreignBrowsers']==0 and process['cores']==6 and process['totalCores']==9
    if process.get('retiredMarkers'):
        assert len(process['preflightIdlePct'])==5 and min(process['preflightIdlePct'])>=65
    dt=lambda k:datetime.fromisoformat(process[k].replace('Z','+00:00'))
    assert abs((dt('endUtc')-dt('startUtc')).total_seconds()-process['elapsedSeconds'])<1.01
    x=d['duration'];rows=x['intervals']
    assert all(a[0]+1==b[0]for a,b in zip(rows,rows[1:])) and all(ms>0 and n==s for i,ms,n,s in rows)
    t=sum(r[1]for r in rows)/1000;steps=sum(r[2] for r in rows)
    assert process['elapsedSeconds']>t and x['steps']==steps and x['advanceSec']==round(steps/60,6)
    assert x['wallSec']==round(t,6)and x['advancePerWallSec']==round(steps/60/t,8)
    samples=d['rows' if mode=='visual'else 'samples']
    assert rows[0][0]==samples[0]['serial']and rows[-1][0]+1==samples[-1]['serial']+int(mode=='tail')
    return {r[0]:round(r[1]*1000)for r in rows}
def source():
    d=data('survey');environment(d,'survey')
    assert d['geometryCount']==1 and d['materialCounts']==[326]*3+[5,4,4,1,1]
    assert d['rootChildren']==sum(d['materialCounts'])==993 and sha(d['staticTransformDigest'])
    assert d['profileLengths']==[[k,n]for n in [49,42,40,32]for side in range(2)for k in range(3)]
    g=data('guards');w=g['wrapper'];m=g['mechanism']
    assert w['checks']+w['errors']==w['calls']==285 and w['errors']==2 and w['refused']==32
    assert w['partial']==71 and w['tipRuns']==16 and w['sweep']==dict(edge=74,ok=108,order=10)
    assert w['depthChecks']==w['items']==111282 and w['releases']==18 and w['ownerReleases']==0
    assert m==dict(steps=131,marks=786,movingRows=192,pins=1,stages=['unlock','move','lock','dock'],same=True)
    rows=d['samples'];assert [s['x']for s in rows]==[0,147,196,245,294]
    assert [s['calls']for s in rows]==[4850,3028,5257,5611,5508]
    for i,row in enumerate(rows):
        assert sha(row['witness'])and list(row['lanes'])==lanes
        for j,(name,lane) in enumerate(row['lanes'].items()):
            seen=i>=2 and j<2
            for k,name2 in enumerate(['calls','tri']):
                assert lane[name2]==sum(g[k]for g in lane['groups'].values())
                assert row[name2]==sum(l[name2]for l in row['lanes'].values())
            assert lane['groups'].get('s43',[0,0])==([993,11916]if seen else [0,0])
            assert [lane[k]for k in ['fixed','live','other','shared']]==([786,192,15,978]if seen else [0]*4)
            if j<2:
                n=w['measured'][2*i+j]
                assert n==([993,207+lane['overlap']+18,786-lane['overlap'],18,'ok']if seen else [0,0,0,0,'edge'])
    projection=d['projection']
    assert [r['x']for r in projection]==[196,245,294]
    for k,values in [('main',[(8.4267,2.198,15),(6.3578,1.8872,13),(5.5216,1.744,11)]),
                     ('mirror',[(12.3308,9.2317,36),(9.5906,7.4874,30),(8.5623,6.6308,26)])]:
        for q,expected in zip(projection,values):
            p=q['eyes'][k];assert (p['width'],p['height'],p['union'])==expected and p['maxWidth']<1 and p['maxHeight']<1

def compare(images,changes):
    assert len(images)==3 and all(sha(s['hash'])for s in images)
    for k,left,right in [('A0B1',0,1),('A0A2',0,2),('B1A2',1,2)]:
        d=changes[k];same=images[left]['hash']==images[right]['hash']
        assert (d['count']==0)==same and (d['max']==0)==same
        assert 0<=d['over1']<=d['count']<=d['components']<=4*d['count']
        assert d['components']<=d['sum']<=d['components']*d['max'] and d['max']<=255
        assert (d['over1']==0)==(d['max']<=1)
def expected(eye,x):
    return data('guards')['wrapper']['measured'][2*[0,147,196,245,294].index(x)+eye]
def inventory(d):
    first,last=d['first'],d['last'];bytes0=786*64
    def fixed(b):
        assert b['batches']==18 and b['rows']==b['placed']==b['identity']==786
        assert b['writeBytes']==bytes0*2 and b['sub']==b['subBytes']==0
        assert [b['alloc'],b['allocBytes']]in [[0,0],[18,bytes0]]
    fixed(first);fixed(last)
    assert first['alloc']==0 and last['alloc']==18
    history=d['perFrame'];assert len(history)==last['serial']-first['serial']
    alloc={first['serial']:0}
    for t,(i,placed,w,n,u)in enumerate(history,first['serial']+1):
        assert i==t and placed==w==u==0 and n in (0,bytes0)
        alloc[i]=alloc[i-1]+n
    assert alloc[last['serial']]==bytes0
    for row in d['rows']:
        fixed(row['buffers']);assert row['buffers']['allocBytes']==alloc[row['serial']]
def visual(d):
    environment(d,'visual');inventory(d)
    s=d['summary'];rows=d['rows']
    assert all(sha(q)for q in d['source'].values())
    assert [r['x']for r in rows]==[147,196,245,294,0]and rows[-1]['motionM']>.1
    for row in rows:
        g=row['graph'];assert g['nodes']>=993 and g['other']==0 and g['changed']==g['sky']
        sides=row['sides'];assert ''.join(q['path']for q in sides)=='ABA'
        a,b,c=sides
        assert row['meter']==[sum(t[k]for t in sides) for k in ['calls','tri']]
        assert a['tri']==b['tri']==c['tri']and a['calls']==c['calls']
        assert a['shadow']['calls']==b['shadow']['calls']==c['shadow']['calls']
        for j,t in enumerate(sides):
            assert t['main']['water']==1 and t['mirror']['water']==t['shadow']['proxy']==0
            assert t['grade']['calls']==1 and t['grade']['tri']==2
            assert all(t[k]==sum(t[l][k]for l in lanes)for k in ['tri','calls'])
            assert all(v==sum(t[l].get(k,0)for l in lanes)for k,v in t['glTotals'].items())
            for i,l in enumerate(lanes):
                h=t[l]
                assert h['tri']==a[l]['tri'] and h['calls']==sum(h['gl'])
                assert h['pixels']==[768*480,478*237,1536*1536,478*237][i]
                if l!='shadow':assert h['static']['writeBytes']==h['static']['subBytes']==0
                if i>=2 or not j:continue
                z=h['audit'];assert z['crossings']==0 and z['components']==16*z['packed']
                assert z['packed']+z['loose']==(786 if row['x']>=196 else 0)
                assert z['packed']==h.get('stats',{}).get('packed',0)and h['proxy']==h.get('stats',{}).get('batches',0)
                assert [sum(v[q]for v in z['groups'].values())for q in range(4)]==[a[l]['calls'],h['calls'],a[l]['tri'],h['tri']]
                group=z['groups'].get('rail',[0]*4)
                if j==1:
                    assert [*group[:2],z['packed'],h['proxy'],h['stats']['reason']]==expected(i,row['x'])
                    assert group[2:]==([11916,11916]if row['x']>=196 else [0,0])
                    assert a[l]['calls']-h['calls']==z['packed']-h['proxy']
                else:assert group[:2]==[group[0]]*2 and h['proxy']==0
        for l in lanes:compare([t[l]for t in sides],row['diff'][l])
    for k,name in [('calls','calls'),('triangles','tri')]:
        assert s[k]==[sum(r['sides'][i][name] for r in rows)for i in range(3)]
    for l in lanes:
        assert s['changed'][l]==[sum(r['diff'][l]['A0B1']['count']for r in rows),max(r['diff'][l]['A0B1']['max']for r in rows)]
    aux=d['auxiliary'];assert aux['size']==[768,480]and sha(aux['source'])
    assert [(a['radius'],a['rise'],a['turn'])for a in aux['shots']]==[(9,6,7),(12,9,21),(4,2,7)]
    for q in aux['shots']:
        a,b,c=q['views'];compare(q['views'],q['diff'])
        assert a['side']==c['side']=='A'and b['side']=='B'
        assert a['calls']==c['calls'] and a['tri']==b['tri']==c['tri']
        assert a['fixed']==b['fixed']==c['fixed'] and a['submitted']==c['submitted']==0
        assert b['stats']['batches']==b['submitted']==b['queries']and 0<=b['passed']+b.get('unresolved',0)<=b['queries']
        assert a['calls']-b['calls']==b['stats']['packed']-b['submitted']
        if q['radius']>4:assert b['fixed']==786 and b['submitted']>0 and b['stats']['reason']=='ok'
        else:assert 0<b['fixed']<786 and b['stats']['reason']=='edge' and not b['submitted']

def rounding(v):
    d=data('rounding');assert d['projection']==[53,478/237,.07,950]and d['viewport']==[768,480]
    assert len(d['poses'])==2
    for row,aux in zip(d['poses'],v['auxiliary']['shots']):
        assert all(row[k]==aux[k]for k in ('radius','rise','turn'))
        assert row['packed']==aux['views'][1]['stats']['packed']
        for key in ('perOp','perDot'):
            p=row[key]
            assert p['corners']==8*row['packed']and 0<p['changedZ']<p['changedXY']<=p['corners']
            assert 0<p['maxPx']<.003 and p['maxZ']in (1,2)

def timing(d):
    intervals=environment(d,'tail')
    assert d['dataLoss']is False and d['unit']=='us' and d['summaryColumns']==['median','nearestRankP95']
    assert all(sha(q)for q in d['source'].values())
    rows=d['samples'];assert [r['x']for r in rows]==[196,245,294,147]*4
    assert ''.join(q['side']for q in rows)=='ABBABAABBAABABBA'
    assert all(a['serial']<b['serial']for a,b in zip(rows,rows[1:]))
    checks=d['checks']
    assert checks['trusted']==16 and checks['active']==[106]and checks['programs']==[138]
    assert checks['maxYawErrorRad']<1e-6 and checks['maxPitchDeltaRad']<1e-6
    assert len(checks['pairedDisplacementMM'])==8 and all(0<=x<1 for x in checks['pairedDisplacementMM'])
    assert [r['serial']for r in d['interstitial']]==[27,33,35,39,41,44,47]
    every=sorted(rows+d['interstitial'],key=lambda r:r['serial'])
    assert [r['serial']for r in every]==list(intervals)
    assert sum(r['steps']for r in every)==138 and all(r['steps']==6 and r['shadow'][0]==178 for r in every)
    assert all(0<=r['afterCallback']==r['callbackSpan']-r['callbackWall']and r['otherIntervalWait']==0 for r in every)
    assert sum(r['waitWall']for r in every)==79597972 and sum(r['callbackSpan']for r in every)==134674053
    assert sum(r['afterCallback']for r in every)==48538631 and sum(r['renderWall']for r in every)==82610891
    for k,count,med,wait in [('A',12,5283100,75455620),('B',7,5249700,4142352)]:
        visible=[r for r in every if r['x']>=196 and r['side']==k]
        assert len(visible)==count and statistics.median(r['nextRAF']for r in visible)==med
        assert sum(r['waitWall']for r in visible)==wait
    assert every[-2]['side']=='B' and every[-2]['waitWall']==4142352 and every[-2]['nextRAF']==8566300
    for row in every:
        assert row['nextRAF']==intervals[row['serial']]
        assert row['waitWall']==sum(row[k+'Wall']for k in ['space','sync','other'])
        assert 0<=row['waitWall']<=row['renderWall']<=row['callbackWall']
        assert 0<row['renderCPU']<=row['callbackCPU'] and row['waitCPU']>=0
        parts=list(row['lanes'].values())
        assert list(row['lanes'])==['mirror','main']
        assert row['draw']==sum(l['draw']for l in parts)+1 and row['tri']==sum(l['tri']for l in parts)+2
        assert row['sorted']==sum(sum(l['lengths'])for l in parts)
        for k in ['select','project','sort','shadow']:assert row[k+'CPU']==sum(l[k][1]for l in parts)
        for j,l in enumerate(parts):
            x=expected(j,row['x'])[2:]if row['side']=='B'else [0,0,'off']
            assert [l['stats'][q]for q in ('packed','batches','reason')]==x
    assert set(d['summary'])=={'control','switch'}
    for group,item in d['summary'].items():
        pairs=[]
        for idx in range(8):
            start=idx//4*8+idx%4
            left,right=rows[start],rows[start+4]
            if (left['x']==147)!=(group=='control'):continue
            if right['side']=='A':left,right=right,left
            assert left['x']==right['x']and left['side']=='A'and right['side']=='B'
            pairs.append((left,right))
        assert item['n']==len(pairs)==(2 if group=='control'else 6)
        assert item['pairs']==[[a['serial'],b['serial']]for a,b in pairs]
        for ix,side in enumerate('AB'):
            subset=[p[ix]for p in pairs]
            stats=item['stats'][side]
            assert stats['calls']==sum(p['draw']for p in subset)
            assert stats['sorted']==sum(p['sorted']for p in subset)
            assert stats['shadowCalls']==sum(p['shadow'][0]for p in subset)
            for k in ['spaceWall','syncWall','otherWall']:assert stats[k]==sum(p[k]for p in subset)
            assert stats['waitPct']==round(100*sum(p['waitWall']for p in subset)/sum(p['renderWall']for p in subset),4)
            keys=['renderCPU','callbackCPU','selectCPU','projectCPU','sortCPU','shadowCPU','renderWall','waitWall','callbackWall','waitCPU','nextRAF']
            assert set(keys)==set(item['faster'])
            for k in keys:
                v=[p[k] for p in subset]
                assert stats[k]==[statistics.median(v),max(v)]
                assert item['faster'][k]==sum(b[k]<a[k]for a,b in pairs)

if __name__=='__main__':
    inputs();source();v=data('visual');visual(v);rounding(v);timing(data('tail'))
    print("OK archive, 4 builds, survey, guards, 5 same-frame sets and 3 auxiliary views, arithmetic, 16 timed inputs and 7 intervening frames")
