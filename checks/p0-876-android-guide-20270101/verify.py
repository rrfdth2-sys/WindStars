"""Verify A04/A05 CPU-host routes and matched isolated constructor measurements. No private input needed."""
from pathlib import Path
import hashlib,json,gzip,base64,statistics,sys
assert __debug__
root=Path(__file__).resolve().parent
read=lambda p:json.loads((root/p).read_bytes())
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
pairs=json.loads(gzip.decompress(base64.b64decode((root/'routes.json.gz.b64').read_bytes())))
runs=[]
for k,h in zip(['control','guide'],['8d1542b1fa0b90317809337c730fabeadb79b0ed2be72cfefa64f3195d9eadd1','18f57a6d510fdb58affe34ba865440f86a36054b689d88840cf36d1b5614cb73']):
    assert sha(pairs[k])==h
    x=json.loads(pairs[k])
    runs.append(x)
    tag='a04'if k=='control'else'a05'
    meta=read(tag+'-android.json')
    assert meta['entrySHA']==x['entry'] and meta['web']==x['manifest'] and meta['source']==x['source']
    assert meta['files']==107 and meta['assets']==101 and not meta['packageBuilt']
    assert len(x['frames'])==63 and x['steps']==373 and len(x['eyes'])==7
    assert len(x['actions'])==20 and x['near']==12 and sum(f['local'] for f in x['frames'])==35
    assert x['loadedAtReady']==x['loadedAtEnd']==63
    assert x['queries']==x['guideProof']['probe']==(268 if k=='control'else 0)
    for f in x['frames']:
        assert [f[a]for a in ['quality','resolution','size','bones','clips','vehicles','lifts','sealed','buffers']]==[2,1,[1280,720],65,28,5,2,7784,[True,True]]
        assert f['restored']==f['steps'] and f['receiver']==('safe'if f['steps']else'pre') and f['grounded']
        assert f['local']==(f['signs']and f['layer']=='L-1' and f['d0']<10)
        for j,what in enumerate(['calls','triangles']):assert sum(m[j]for m in f['passes'].values())==f['renderer'][what]
    assert x['frames'][-1]['queries']==49719
    results=read(tag+'-interface.json')
    assert len(results['callbacks']['checks'])==19 and len(results['save-menu']['checks'])==22
    assert results['save-menu']['priorValueReads']==0 and results['save-menu']['protectedKeys']==(36 if k=='control'else 42)
    assert results['compiled']['matchingCases']==28 and results['compiled']['input']==x['entry']
    assert all(r['javaByteEqual']for r in results['wire']['results'])
    assert results['metrics']['excludedSynthetic']and not results['java']['apk']and results['java']['classes']==16
a,b=runs
assert a['signs']==b['signs'] and len(a['signs'])==5 and a['actions']==b['actions']
assert [x['stage']for x in a['eyes']]==['release','signsOff','signsOn','frontWalk','aim','aimOffset','away']
for u,v in zip(a['eyes'],b['eyes']):assert u|{'route':v['route']}==v
eyes={q['stage']:q for q in b['eyes']}
assert eyes['release']['eye']<0 and eyes['release']['actor']<0 and eyes['release']['draw']
assert eyes['release']['route']==eyes['signsOff']['route']==eyes['signsOn']['route']
assert not eyes['signsOff']['draw']and eyes['signsOn']['draw']
assert all(eyes[q]['eye']>0 and eyes[q]['actor']>0 and eyes[q]['draw']and eyes[q]['inBounds'] for q in ['aim','aimOffset'])
assert eyes['aim']['hits']=={'Liora':18}and eyes['aim']['clear']==7 and eyes['aimOffset']['clear']==25
assert not eyes['away']['draw']and not eyes['away']['inBounds']
changed=[]
for u,v in zip(a['frames'],b['frames']):
    assert u|{'route':v['route']}==v
    if u==v:
        assert not v['local']
        continue
    assert v['local']and not u['route']and v['route'].startswith('✧ 西 辉晶洞 · ')and '矿梯'in v['route']
    changed.append(v['steps'])
assert len(changed)==35 and sum(n<=235 for n in changed)==12
proofs=[read(n+'.json')for n in ('search','cached')]
selection=lambda p:{k:v for k,v in p.items()if k not in ['hit','probe','queryValidationMs']}
assert selection(proofs[0]['proof'])==selection(proofs[1]['proof'])==selection(b['guideProof'])
assert not proofs[0]['proof']['hit'] and proofs[1]['proof']['hit']and b['guideProof']['hit']
assert proofs[0]['tests']==proofs[1]['tests'] and len(proofs[0]['tests'])==8
c=read('constructors.json')
order=('A1','B1','B2','A2')
for name,t in c.items():
    assert t['pre']==t['post']==[1,21]
    assert t['entry']==(a if name.startswith('A')else b)['entry']
    assert t['boards']==c['A1']['boards']
    assert [v['pixels']for v in t['boards']]==[v['shaPixels'] for v in b['signs']]
assert c['bad-seal']['probes']==268 and c['bad-seal']['wallMs']is None
timing={}
for name,getter in [('threadCpuMs',lambda x:sum(x['threadUs'].values())/1000),('wallMs',lambda x:x['wallMs'])]:
    values=[getter(c[k])for k in order]
    assert max(values[1:3])<min(values[0],values[3])
    prior=statistics.mean([values[0],values[3]])
    after=statistics.mean(values[1:3])
    timing[name]=dict(abba=values,priorMean=round(prior,3),candidateMean=round(after,3),pctSaved=round(100*(1-after/prior),2))
summary=dict(scope='Android Web assets, Node CPU lists and Canvas 2D. No APK or presented pixels.',
       stepsEach=373,framesEach=63,controls=20,priorNearThroughStep235=12,directionsRestored=35,otherFrameDifferences=0,
       plaqueCanvasesMatched=5,guideSearch=[268,0],damagedSealSearch=268,normalQueriesPerRoute=49719,
       firstHitByAvatar=18,clearAfterOffset=25,isolatedConstructor=timing,
       unmatchedBootObservation=[q['readyMs']for q in runs],device='NOT RUN',launchComparison='HOLD',gameplayFps='NOT RUN')
print(json.dumps(summary,indent=1))
