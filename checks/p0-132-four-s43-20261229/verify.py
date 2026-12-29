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
if __name__=='__main__':
    inputs();source()
    print("OK archive, 4 builds, source survey and guard receipts")
