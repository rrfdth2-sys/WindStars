"""Offline verification of the recorded, sanitized runs. No network, assets, owner state or GUI needed."""
from pathlib import Path
import hashlib,json,math,re,sys
from stats import stats,summary,select,frameTable,spans,union,overlap
from tables import tables
from identity import ROOT,BASE,WEB,BOOT,RUNTIME
assert __debug__
HERE=Path(__file__).resolve().parent
def read(name):return (HERE/name).read_text(encoding='utf-8')
def obj(name):return json.loads(read(name))
def verify(d):
    mode=d['mode'];detail=mode=='detail';trace=mode!='control'
    assert d['init']==dict(browser='158.0.8127.0',web=WEB,launcher=BOOT,size=[478,237])
    g=d['guard']
    assert all(g[k] for k in ['offline','fresh','prevented','renderer'])
    assert [g[k] for k in ('sample','depth','bone','clips','bodies','colliders','total','buffers','vehicles','lifts','dpr')]==[4,24,65,28,1414,21798,7784,[True,True],5,2,1]
    assert g['switches']>=2 and not g['routable'] and not g['debug']
    assert d['settings']==[2,True,True,9.1,0,True,False] and d['software']=='ANGLE SwiftShader'
    assert d['input']==dict(down=1,move=8,up=1,key=1,release=1)
    assert d['observer']==dict(side=mode,sort=True,xr=False,autoReset=False)
    assert d['warm']==dict(state='complete',links=26,ready=26,peak=8,batches=12,materials=14,pending=0,frames=6)
    assert d['exit']==d['profiles']==0 and d['usage'][3:5]==[6,1]
    assert d['dataLoss'] is False and all(re.fullmatch('[a-f0-9]{64}',x)for x in d['rawSHA256'].values())
    fs=d['frames'];points=[f for f in fs if f['point']is not None]
    assert [f['point'] for f in points]==list(range(1,16))
    assert [f['offset'] for f in points]==[49,147,49,147,49,147,49,0]+[0]*7
    assert [f['walk']for f in fs[-7:]]==list(range(1,8)) and fs[0]['point']==1
    assert 2.8<fs[-1]['distance']<3.1
    waits=d['waits'];ww=union((x[0],x[0]+x[1])for x in waits)
    assert sum(b-a for a,b in ww)==sum(x[1] for x in waits)
    assert bool(waits)==trace
    found=[]
    for i,f in enumerate(fs):
        m=f['meter']
        assert m['steps']==m['fixed']==m['solverCalls']==6 and m['reads']==2279
        assert m['active']==106 and m['pins']and not m['fallback'] and m['colliders']==21798
        assert f['target']==[768,480] and f['grade']==[1,2]
        assert [sum(f[k][a]for k in ('main','mirror','grade'))for a in (0,1)]==[m['draw'],m['tri']]
        if f['point'] is not None:
            assert abs(f['yaw']+f['offset']*.005)<1e-6 and abs(f['pitch']+.115)<1e-6
            if f['point']<=8:assert m['cameraHeld'] and m['cameraMoves']>=1
        if i:
            prev=fs[i-1]
            assert f['i']==prev['i']+1 and m['ownerSteps']==prev['meter']['ownerSteps']+m['steps']
            assert f['start']==prev['start']+prev['nextStart']
        else:assert f['start']==0
        assert f['nextStart']>=f['callback'][0]>0 and f['rafNext']>0
        st=spans(f,ww)
        assert st['cb'][:2]==f['callback'] and st['render'][2]==st['cb'][2]
        assert st['render'][0]>=st['render'][2]
        if not trace:
            assert len(f['clock'])==6 and 'mainData'not in f
            continue
        for k in ('mirror','main'):
            assert f[k+'Data']['flags']==[True,k=='main',False,2,1,True,False]
            assert f[k+'Data']['list'][1]==0
            parts=[v for key,v in st.items()if key.startswith(k+'.')]
            assert [sum(u)for u in zip(*parts)]==st[k]
        assert f['mirrorData']['work']==[0,0]and f['mainData']['map']==[1536,1536,True]
        assert f['mainData']['lightMoved'] and st['cb'][2]==st['mirror.color'][2]+st['main.color'][2]
        assert st['main.shadow'][2]==st['mirror.shadow'][2]==0
        sh=f['mainData']['work']
        assert sh==([181,710182] if f['walk']==7 else [179,677134]if f['walk']in(5,6)else [178,675594])
        rowwait=[w for w in waits if f['start']<=w[0]<f['start']+f['callback'][0]]
        assert sum(x[1] for x in rowwait)==st['cb'][2]
        assert sum(x[3]=='sync'for x in rowwait)=={1:6,2:60}.get(f['point'],0)
        found.extend(rowwait)
        if detail:
            q=f['detail'];groups=q['groups'];sums=[sum(v)for v in zip(*groups.values())]
            assert sums[1:3]==sh and q['unique']==sh[0]==sums[0] and sums[6]==0
            assert sums[4]==104 and groups['skinned'][7:9]==[1,1] and groups['skinned'][2]==169202
            assert len([k for k in f['clock'] if k.startswith('main.draw')])==len(q['stamped'])
            for index,oid,kind,calls,tri in q['stamped']:
                assert calls==1 and kind in groups and tri>0
                marks=f['clock']
                for j in (0,1):
                    assert marks['main.shadow'][j]<=marks['main.draw'+str(index)][j]<=marks['main.done'+str(index)][j]<=marks['main.shadowEnd'][j]
            assert all(x[-1]>=1000 for x in q['long'])
            assert q['max'][-1]==max([x[-1]for x in q['long']]or[q['max'][-1]])
    assert found==waits
    for a,w,c,kind,query,finish in waits:
        assert w>0 and c>=0 and kind in ('space','sync')and query in (None,'shader','program')
        assert bool(finish)==(kind=='sync')
    if detail:
        assert len(set(f['detail']['order'] for f in fs[:-3]))==1
        assert len(set(f['detail']['order'] for f in fs))==3
        host=d['host'];large={x[0]:x[1]for x in waits if x[1]>=1000000}
        for key in ['renderer','software']:
            inside=[x for x in host['inside']if x[0]==key]
            assert len(inside)==len(large)==22 and {x[1]for x in inside}==set(large)
            assert all(a<=p<q<=a+large[a]and t>=0 for _,a,p,q,t in inside)
            cores=sum(x[4]for x in inside)*1e6/host['hz']/sum(x[3]-x[2]for x in inside)
            assert (5<cores<6 if key=='software'else 0<cores<.1)
    agg=summary(d)
    assert agg==obj(mode+'.stats.json')
    assert frameTable(d)==read(mode+'.csv')
    if trace:
        assert agg['full']['coveredPct']>97 and agg['wait']['all']['ge1s']==22
        assert agg['wait']['sync']['ge1s']==3 and agg['wait']['space']['ge1s']==19
    return {k:agg['full'][k]for k in ('n','steps','solver','raf','actualEntry','rate')}
def check():
    manifest=read('SHA256SUMS').splitlines()
    filenames=set()
    for line in manifest:
        wanted,name=line.split('  ',1)
        assert Path(name).name==name and name not in filenames
        filenames.add(name)
        assert hashlib.sha256((HERE/name).read_bytes()).hexdigest()==wanted,name
    assert set(p.name for p in HERE.iterdir() if p.is_file() and p.name!='SHA256SUMS')==filenames
    ident=obj('identity.json')
    assert all(ident[k]==v for k,v in dict(base=BASE,source=ROOT,web=WEB,launcher=BOOT,runtime=RUNTIME,
                 deliveryFiles=126,sources=854,flags=38,webFiles=101,runtimeFiles=17).items())
    assert ident['versions']['three']=='0.180.0' and ident['verify']=='OK 101 '+WEB
    text=read('phases.mjs')+read('track.mjs')
    assert not any(k in text for k in ('gl.','gl[','WebGL2RenderingContext','getContext(','readPixels','getImageData','fenceSync','pause','setAnimationLoop'))
    assert 'openWorld({high:true' in read('bench.mjs') and 'assert.equal(app.expected,stock)' in read('bench.mjs')
    ds={k:obj(k+'.json')for k in ('phases','detail','control')}
    for k,d in ds.items():
        assert k==d['mode']
        print(k,verify(d))
    assert read('TIMING.zh-CN.md')==tables(ds)
    print('PASS | R8-63 stock only | no optimization claim | hardware not run | HOLD')
if __name__=='__main__':check()
