"""Replay the archived counts, exact geometry/member comparisons, clocks and memory. No private inputs needed."""
import json,hashlib,base64,gzip,sys,csv
from statistics import mean
from pathlib import Path
if not __debug__:raise RuntimeError('assertions required')
root=Path(__file__).resolve().parent
sha=lambda b:hashlib.sha256(b).hexdigest()
load=lambda name:json.loads((root/(name+'.json')).read_bytes())
src,check,a,gb,pre=[load(k)for k in ['source','typecheck','survey','guard','preflight']]
assert not src['enabledByDefault']and not src['deliveryWritten']
assert src['source']==check['original']==check['reversed']!=src['after']==check['after']
assert src['count']==check['sourceItems']==876 and src['archive']==check['archive']
assert check['gitApplied'] and check['gitReversed'] and check['tscNoEmit']==0 and check['temporaryDirectoryRetired']
assert src['target']=='src/land.ts'
patch=(root/'terrain.patch').read_bytes()
assert sha(patch)==src['patch'] and len(patch)==src['patchBytes']==2064
assert sha((root/'window.ts').read_bytes())==src['window']
assert patch.count(b'+++ b/')==1 and b'+++ b/src/land.ts' in patch
g,b=gb['guard'],gb['instrumented']
assert g['undo']==g['stock']==a['original']==b['original'] and g['candidate']!=g['stock']
assert g['singleBankBytes']==57*57*8 and g['offValues']==5 and g['mismatchOff']and g['reset']and g['providerSwitch']and g['retryNonFinite']
assert len(g['tests'])==15
assert a['base']['calls']==a['base']['vertices']*7==1966300
assert a['base']['localUnique']==b['base']['calls']==323300 and b['base']['duplicatesInside']==0
assert a['base']['duplicatesInside']==1643000
assert a['base']['unique']+a['base']['extraAcross']==a['base']['localUnique']
assert a['outer']==b['outer'] and a['base']['seeded']==b['base']['seeded']==280900
for original in [a,b]:
    assert original['lod']==original['shared']==100 and original['cuts']==10 and original['exterior']==23
    assert original['base']['unequal']==original['outer']['unequal']==0
    assert original['seedBefore']==287 and original['seedAfter']==3162407939
    assert all(not original[x][k] for x in ('base','outer') for k in ('signedZero','nonInteger','outside'))
assert {k for k in a['base'] if a['base'][k]!=b['base'][k]}=={'calls','rawCalls','duplicatesInside'}
assert pre['mode']=='A' and pre['session']['runs'][0][1]==1 and not pre['directGuardMessageCaptured']
raw=json.loads(gzip.decompress(base64.decodebytes((root/'runs.gz.b64').read_bytes())))
assert len(raw)==8 and load('index')=={k:[len(v.encode()),sha(v.encode())]for k,v in raw.items()}
docs={k:json.loads(v)for k,v in raw.items()}
reference=docs['route/A1']
terrain=reference['terrain']
assert len(terrain['hashes'])==123 and len({tuple(k[:2]) for k in terrain['hashes'][:100]})==100
assert all(len(v)==4 for v in terrain['hashes'][:100]) and all(len(v)==2 for v in terrain['hashes'][100:])
assert terrain['digest']==sha(json.dumps(terrain['hashes'],separators=(',',':')).encode())
assert terrain['digest']==pre['geometry']
assert terrain['candidateCorners']==terrain['representedCorners']==415
assert terrain['openings']==529 and terrain['filledOpenings']==0 and terrain['edges']==11888
assert [terrain[k]for k in ['high','low','extra']]==[539702,106082,32807]
assert reference['gear']==dict(before=[287,529,8,1],after=[3162407939,529,8,1])
assert reference['roster']==dict(enrolled=19630,streaming=42,stable=19588)
life,first,paint=[load(k)for k in ['memory','immediate','tint']]
assert life['control']['checksum']==g['stock']and life['candidate']['checksum']==g['candidate']
assert life['keptSceneAndSelector'] and life['retired'] and life['count']==1 and life['turns']<=4
assert first['immediate']==life['digest']==first['candidateImmediate']!=first['fullReady']==terrain['digest']
assert first['endSeed']==life['endSeed']==a['seedAfter']and first['original']==a['original']
assert {k:v for k,v in paint.items()if k!='colour'}==first
assert paint['colour']['applied']==terrain['digest']and paint['colour']['operations']==391 and paint['colour']['differentPoints']==379
assert first['changedAfterAssembly']==[[-78,130],[-26,130]]
proofs={}
for f in reference['frames']:
    assert f['closed'] and not f['authority'] and f['grounded']
    assert f['steps']==f['restored'] and f['quality']==2 and f['resolution']==1 and f['size']==[1280,720]
    assert [f[k]for k in ['bodies','sealed','vehicles','lifts','buffers','bones','clips']]==[627,7784,5,2,[True,True],65,28]
    assert list(f['renderer'].values())==[sum(v[i]for v in f['passes'].values())for i in (0,1)]
    if 'inventory'in f:
        inventory=f['inventory']
        assert inventory['count']==f['colliders']==19588+sum(v for k,v in inventory['streamed'])==sum(inventory['types'].values())
        assert len(inventory['streamed'])==9 and f['support']['standing']and not f['support']['unsafeAirAccepted']
        assert abs(f['support']['delta'])<.42
        proofs[f['stage']]=[f['layer'],f['steps'],f['colliders'],inventory['enabled'],f['active'],f['queries'],inventory['digest'],inventory['streamDigest']]
assert len(proofs)==5 and [p[0]for p in proofs.values()]==['L0','L0','L0','L-1','L0']
assert [f['steps'] for f in reference['frames']]==[6,12,19,25,32,38,45,51,58,64]
assert reference['frames'][0]['renderer']==dict(calls=4755,triangles=6625766)
assert reference['negative']['deny']==[['outside',True],['lake',True],['invalid',True]]
assert reference['negative']['blocked']==[True,True,True,False] and reference['negative']['actorUnmoved']
assert reference['negative']['restoredCentre']=='-1,3'
samples={};comparisons={}
round3=lambda v:round(v,3)
def clock(doc):
    stamps={name:(t,c)for name,t,c in doc['stages']}
    assert list(stamps)==['import','terrain','terrainEnd','bootReturned','firstRAF','firstReturn','ready']
    assert doc['elapsed']>100 and doc['readyFiles']==63
    assert list(stamps.values())==sorted(stamps.values())
    values={}
    for name,left,right in [('pre',None,'terrain'),('land','terrain','terrainEnd'),('post','terrainEnd','ready'),
                            ('ready',None,'ready'),('firstCallback','firstRAF','firstReturn')]:
        for j,key in enumerate(('Ms','CpuMs')):
            values[name+key]=round3(stamps[right][j]-(stamps[left][j] if left else 0))
    memory=doc['memory']
    for key,item in memory.items():
        values[key+'ResidentMiB']=round3(item['rss']/2**20)
        values[key+'PeakMiB']=round3(item['peakKiB']/1024)
    values['arrayBufferDelta']=memory['after']['arrayBuffers']-memory['before']['arrayBuffers']
    values['hostLoadAtStart']=doc['loadBefore'][0]
    values['hostLoadAtReady']=doc['loadReady'][0]
    return values
for tag,modes in [('route','ABA'),('first','BAB')]:
    session=docs[tag+'/session']
    assert session['modes']==modes and session['web']==src['web'] and session['temporaryRetired']
    assert session['files']==101 and session['bytes']==28326155
    for field,path in [('runner','boot.mjs'),('overlay','overlay.mjs'),('proof','physical.mjs')]+([('early','turn.mjs')]if tag=='first' else []):
        assert session[field]==sha((root/path).read_bytes())
    assert len(session['runs'])==3
    for i,(k,code,t) in enumerate(session['runs']):
        item=docs[tag+'/'+k]
        assert code==0 and 0<t<125 and k==modes[i]+str(i+1) and item['mode']==modes[i]
        assert item['plan']==(g['stock']if item['mode']=='A' else g['candidate'])
        assert item['observed']==docs['route/'+('A1' if item['mode']=='A' else 'B2')]['observed']
        for key in ('terrain','manifest','gear','roster','inventoryObserver','endFiles','webAfter','node'):
            assert item[key]==reference[key],key
        assert item['manifest']==src['web'] and item['node']=='v24.24.0'
        if tag=='route':
            assert item['frames']==reference['frames'] and item['actions']==reference['actions']
            assert item['negative']==reference['negative']
        else:
            assert item['early'] and not item['actions']
            assert item['frames']==reference['frames'][:1]
        timing=clock(item)
        timing['wholeProcessSec']=t
        samples[tag+'/'+k]=timing
    groups={letter:[rec for k,rec in samples.items() if k.startswith(tag+'/'+letter)]for letter in 'AB'}
    comparisons[tag]={}
    for field in ['landMs','landCpuMs','readyMs','readyCpuMs','preMs','postMs','firstCallbackMs','readyResidentMiB','readyPeakMiB']:
        a0,b0=[mean(rec[field]for rec in groups[c])for c in 'AB']
        comparisons[tag][field]=list(map(round3,(a0,b0,a0-b0,100*(1-b0/a0))))
# Check the local improvement, not a guarantee about ready or hardware speed.
for column in ['landMs','landCpuMs']:
    A=[v[column]for k,v in samples.items()if k.split('/')[1][0]=='A']
    B=[v[column]for k,v in samples.items()if k.split('/')[1][0]=='B']
    assert max(B)<min(A)
assert samples['first/B1']['readyMs']>samples['first/A2']['readyMs']
for group in ('route','first'):assert comparisons[group]['readyResidentMiB'][2]<0
if sys.argv[1:]==['--csv']:
    out=csv.writer(sys.stdout,lineterminator='\n')
    out.writerow(['sample',*samples['route/A1']])
    for k,row in samples.items():out.writerow([k,*row.values()])
else:
    assert len(sys.argv)==1
    result=dict(original=a['original'],terrain=terrain['digest'],collisions=proofs,geometryRecords=len(terrain['hashes']),
        clockFields='A mean, B mean, A minus B, (A minus B) / A in percent',byGroup=comparisons,
        landSecondsAll={k:{v:[round3(samples[s][v]/1000)for s in samples if s.split('/')[1].startswith(k)] for v in ['landMs','landCpuMs','readyMs']} for k in ('A','B')},
        savedCalls={k:a['base'][k]-b['base'][k] for k in ('calls','rawCalls')},equalSnapshots={'birth':6,'routePerRun':10,'transfersPerRoute':4},
        preAssembly=first['immediate'],scratchBytes=g['singleBankBytes'],scratchRetiredInIsolatedGC=life['retired'],
        enabledByDefault=False,webGL='NOT RUN',hardware='NOT RUN')
    print(json.dumps(result,indent=1))
