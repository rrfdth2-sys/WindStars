"""Audit archived non-raster control traces and independent artifact identity."""
from pathlib import Path
import sys,json,hashlib,gzip,base64
assert __debug__
root=Path(__file__).resolve().parent
def read(k):return json.loads((root/k).read_bytes())
def sha(s):return hashlib.sha256(s.encode()).hexdigest()
def unpack(path):return json.loads(gzip.decompress(base64.b64decode(path.read_bytes())))
data=unpack(root/'roundtrip.gz.b64')
keys=('a1','b1','a2')
if len(sys.argv)>1:
    orig=Path(sys.argv[1])
    assert sha(orig.read_text())=='1cf7c3ea5481414b8a1886b2dbdaa6accf294ad4a77a966b0c5f05295fb3fc2d'
    for k,raw in unpack(orig).items():
        old=json.loads(raw)
        assert data[k]==dict(actions=old['actions'],frames=old['frames'],sha256=sha(raw))
def common(o):return {k:v for k,v in o.items()if k not in ('queryValidationMs','hit','probe')}
records={}
for k,h in zip(('pc','mobile'),('8dd52836cf4131de700dd280d784c2d56681fe5b2d8b3fda77c47531fee966dd','631acfd0be5d28d7411a57e4765163fc90c954ad2913d33885c96ca4919c764a')):
    assert sha(data[k])==h
    x=json.loads(data[k]);records[k]=x
    meta=read(k+'.json')
    assert (x['entry'],x['manifest'],x['source'])==(meta['entrySHA'],meta['manifest'],read('source.json')['canonical'])
    a,b=read('search-'+k+'.json'),read('fixed-'+k+'.json')
    assert a['counts']==b['counts']==[1,21] and a['tests']==b['tests'] and len(b['tests'])==8
    original,current,live=a['proof'],b['proof'],x['guideProof']
    assert common(original)==common(current)==common(live) and live['seal']==read('source.json')['bodySHA'][k]
    assert original['probe']==268 and not original['hit'] and current['probe']==live['probe']==0 and live['hit'] and current['hit']
    assert live['blank']=='mine-room' and len(live['boards'])==5 and live['bytes']==4316556
    assert x['steps']==235 and x['near']==12 and len(x['frames'])==40
    for i in x['frames']:
        assert i['quality']==2 and i['resolution']==1 and i['size']==[1280,720] and i['grounded']
        assert [i[j]for j in ('bones','clips','vehicles','lifts','bodies','sealed')]==[65,28,5,2,627,7784]
        assert i['buffers']==[True,True] and i['restored']==i['steps']
        for c,key in enumerate(('calls','triangles')):
            assert sum(v[c]for v in i['passes'].values())==i['renderer'][key]
    for prev in keys:
        old=data[prev]
        assert old['actions']==x['actions'] and len(old['frames'])==40
        changed=[]
        for i,j in zip(old['frames'],x['frames']):
            if i==j:continue
            assert (i|{'route':j['route']})==j
            assert i['route']=='' and i['local'] and i['signs'] and i['layer']=='L-1'
            assert j['route']=='✧ 西 辉晶洞 · 东 矿梯 · 北 环线'
            changed.append(j['steps'])
        assert len(changed)==12
assert records['pc']['frames']==records['mobile']['frames']
assert records['pc']['guideProof']['boards']==records['mobile']['guideProof']['boards']
assert records['pc']['guideProof']['key']!=records['mobile']['guideProof']['key']
assert read('pc.json')['art']==read('mobile.json')['art']=='b2997732e85a4262860b20f54244222073d1f97d52fcbb3eb4178c9ba604e091'
print(json.dumps(dict(status='A03 intermediate source only',routes=list(records),samplesEach=40,stepsEach=235,previous=list(keys),
    changedDirectionAtSteps=changed,otherDifferences=0,guideSearchProbes=[268,0],device='NOT RUN',raster='NOT RUN'),indent=1))
