"""Offline receipt checks. Optional arguments are the private delta ZIP and original Four ZIP, in that order.
No extraction, execution, simulation, or network access.
"""
from pathlib import Path
import hashlib,json,sys,zipfile
assert __debug__
here=Path(__file__).resolve().parent
r=json.loads((here/'receipt.json').read_bytes())
def sha(b):return hashlib.sha256(b).hexdigest()
def encode(v):return json.dumps(v,ensure_ascii=False,separators=(',',':')).encode()
def inventory(d,prefix=''):
    return [dict(name=k[len(prefix):],bytes=len(b),sha256=sha(b))for k,b in sorted(d.items())if k.startswith(prefix)]
def sums(d):
    return ''.join(sha(v)+'  '+k+'\n'for k,v in sorted(d.items()) if k!='SHA256SUMS').encode()
def archive(p,stamp):
    f=Path(p);assert f.stat().st_size==stamp['bytes'] and sha(f.read_bytes())==stamp['sha256']
    with zipfile.ZipFile(f)as z:
        names=z.namelist()
        assert len(names)==len(set(names))==stamp['files']
        assert len({a.split('/',1)[0]for a in names})==1 and z.testzip() is None
        return {a.split('/',1)[1]:z.read(a)for a in names}
def check(d,id):
    v=r[id]
    assert len(d)==127 and d['SHA256SUMS']==sums(d) and sha(d['SHA256SUMS'])==v['members']
    assert sha(encode(inventory(d)))==v['tree']
    assert d['web.manifest.json']==encode(inventory(d,'web/')) and sha(d['web.manifest.json'])==v['web']
    assert len(inventory(d,'web/'))==101 and len(inventory(d,'runtime/'))==17
    assert sha(encode(inventory(d,'runtime/')))==v['runtime']
    assert sha(d['play.mjs'])==v['launcher'] and sha(d['Play-High.cmd'])==r['cmd']
    return {k:v for k,v in d.items()if k.startswith('web/')and k!='web/index.html'and not k.startswith('web/assets/')}
assert len(sys.argv)in (1,2,3)
assert r['base']=='63de75b59f15aaf1cebbc80daa60313360e010ab'
assert r['candidate']=='90e08fad8b34be4b3da399498d8382498b758b1d'
assert r['originalZIP']['sha256']=='57ea5f16fb6283ec742c7835789a96ab4fd03ee663e4c52723421d16511c5ec4'
assert r['status']=='HOLD / OFF' and r['hardware']=='NOT RUN'
assert r['A']['runtime']==r['B']['runtime'] and r['A']['web']!=r['B']['web']
assert r['offAndReverseExact'] and r['webFiles']==r['unchangedWeb']+r['changedWeb']==101
assert r['unchangedStatic']==70 and r['runtimeFiles']==17 and r['changedWeb']==23
v=r['verification'];kit=r['kit']
assert len(v['negativeControls'])==8 and v['profilesLaunched']==v['simulatedSeconds']==v['hardwareRenders']==v['softwareRenders']==0
assert v['libraryByteMatch'] and v['librarySHA256']==kit['sha256']
assert all(v[k]is None for k in ('measuredFPS','measuredP95','measuredPixels','measuredDrawReduction'))
h=r['historicalControl']
assert h['source']==r['reference'] and h['frames']==206 and round(h['frames']/h['rafSeconds'],4)==h['rafFPS']
assert h['steps']==1147 and round(h['steps']/60,4)==h['advanceSec']
assert [(q['dx'],q['baselineTargetPerView'],q['expectedPackedPerView'])for q in r['plan']['poses']]==[(0,172,2),(-75,172,2),(115,0,0)]
if len(sys.argv)>1:
    k=archive(sys.argv[1],kit);assert k['SHA256SUMS']==sums(k) and sha(k['SHA256SUMS'])==kit['checksSHA256']
    assert sha(k['layout.json'])==kit['layoutSHA256'] and sha(k['prepare.mjs'])==kit['entrySHA256']
    table=json.loads(k['layout.json'])
    assert all(r[key]==val for key,val in table['overview'].items())
    delta={p[8:]:b for p,b in k.items()if p.startswith('payload/')}
    assert len(delta)==28 and inventory(delta)==table['payload'] and sha(encode(inventory(delta)))==r['payloadTree']
    assert len(table['removed'])==22 and sum(k.startswith('web/')for k in delta)==23
    assert sum(len(b)for k,b in delta.items()if k.startswith('web/'))==kit['changedWebBytes']
    p=json.loads(k['plan.json'])
    assert p['sequence']==['A1','B','A2'] and p['roles']=={'A1':r['A'],'B':r['B'],'A2':r['A']}
    assert p['controls']['size']==[1912,948,1912,948,1] and p['controls']['sun']==9.1
    if len(sys.argv)>2:
        a=archive(sys.argv[2],r['originalZIP'])
        b={k:v for k,v in a.items()if k not in table['removed']}|delta
        fixed=check(a,'A')
        assert check(b,'B')==fixed and len(fixed)==70 and sha(encode(inventory(fixed,'web/')))==r['staticManifest']
        assert b['play.mjs']==a['play.mjs'].replace(r['A']['web'].encode(),r['B']['web'].encode())
        assert sum(k.startswith('web/')and a.get(k)==b[k]for k in b)==78
        assert sum(k.startswith('web/')and k.endswith('.js')for k in a.keys()-b.keys())==22
        assert sum(k.startswith('web/')and k.endswith('.js')for k in b.keys()-a.keys())==22
print('PASS',('receipt only','receipt + private delta','receipt + private delta + original ZIP')[len(sys.argv)-1],'/ hardware NOT RUN')
