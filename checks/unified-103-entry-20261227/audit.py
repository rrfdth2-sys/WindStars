"""Review actual input, walk and reversible layout measurements. This never launches a browser."""
from baseline import *
from copy import deepcopy
from math import dist
ROUTE=[(.25,118.5),(-5,117.8),(-10.5,119.5),(-15.6,122),(-19,123.5),(-22.6,124.45)]
def xy(p):return p[0],p[2]
def cut(d,skip):return {k:v for k,v in d.items() if k not in skip}
def reduce(raw,guard):
    r=j(raw);g=[json.loads(s) for s in guard.read_bytes().splitlines()]
    assert g[0]['driver']==h(here/'entry.mjs') and g[0]['css']==h(here/'walk.css')==r['css']
    assert g[0]['archive']=='5d643dccf445aac2a7181126842628d8bc9aaf6a6fc2a83eb2eb42a59c1f26ae'
    assert [x['status'] for x in g if x['status']!='active']==['verified','idle-start','closed','post-verified']
    assert g[1]['markers']==0 and g[-2]['code']==0 and g[-1]['members']==123 and g[-2]['minAvailableMiB']>=3800
    obs=r['frames'];shared=cut(obs[0],['step','p','route','ground','active'])
    assert all(cut(row,['step','p','route','ground','active'])==shared for row in obs)
    rows=[[row['step'],*row['p'],row['ground'],row['active'],row['route']] for row in obs]
    layouts=[]
    for x in r['layouts']:
        assert x['before']==x['undo'] and x['after']==x['redo']
        layouts.append(cut(x,('undo','redo'))|dict(reverted=sha(compact(x['undo'])),reapplied=sha(compact(x['redo']))))
    return cut(r,['frames','layouts'])|dict(guard=g,rawDigest=h(raw),layouts=layouts,frameCommon=shared,
           columns=['step','x','y','z','ground','active','route'],frames=rows)
def overlap(a,b):return max(0,min(a[2],b[2])-max(a[0],b[0]))*max(0,min(a[3],b[3])-max(a[1],b[1]))
def layout_test(r):
    layouts={v['label']:v for v in r['layouts']}
    assert list(layouts)==['spawn','foot','wide','report']
    summary={}
    for name,x in layouts.items():
        assert x['phase']=='walk' and x['rail']==0 and x['size']==([576,336] if name in ('spawn','foot') else [844,390])
        assert x['reverted']==sha(compact(x['before'])) and x['reapplied']==sha(compact(x['after']))
        old,new=x['before'],x['after']
        for state in (old,new):
            a,b=state['run'],state['copy']
            assert state['textArea']==overlap(a['text'],b['text'])
            assert state['intrusion']==overlap(a['text'],b['bounds'])+overlap(a['bounds'],b['text'])
        assert not new['foreign'] and not new['textArea'] and not new['intrusion']
        assert old['copy']['visible'] and old['copy']['hits']>0
        assert old['run']['bounds'][2]-old['run']['bounds'][0]==46
        if name!='report':
            assert old['copy']['hidden'] and new['copy']['hidden'] and not new['copy']['visible']
            assert not new['copy']['hits'] and new['copy']['display']=='none' and not x['ready']
        else:
            assert x['ready'] and not old['copy']['hidden'] and not new['copy']['hidden']
            assert not overlap(new['run']['bounds'],new['copy']['bounds'])
        for item in ['run','copy'] if name=='report' else ['run']:
            b=new[item]
            assert b['visible'] and not b['hidden'] and not b['overflow'] and b['hits']==5 and b['inView'] and b['lines']==1
            l,t,right,bottom=b['bounds'];a,c,d,e=b['text']
            assert 0<=l<=a<d<=right<=x['size'][0] and 0<=t<=c<e<=bottom<=x['size'][1] and bottom-t>=44
        summary[name]=dict(viewport=x['size'],intrusionPx2=round(old['intrusion'],2),overlapTextPx2=round(old['textArea'],2),
            runLines=[old['run']['lines'],new['run']['lines']],copyHits=[old['copy']['hits'],new['copy']['hits']],
            afterRunHits=new['run']['hits'],afterIntrusionPx2=new['intrusion'])
    assert layouts['wide']['before']['intrusion']>0
    return summary
def check(r):
    base=j(here/'baseline.json')
    timeline=r['guard']
    assert [x['status'] for x in timeline if x['status']!='active']==['verified','idle-start','closed','post-verified']
    assert timeline[1]['markers']==timeline[-2]['markers']==0 and all(x['markers']==1 for x in timeline[2:-2])
    assert timeline[-2]['code']==0 and timeline[-1]['members']==123 and timeline[-2]['elapsed']<610
    assert timeline[-2]['minAvailableMiB']>=3800 and r['elapsedMs']<610000
    assert r['status']=='ENTRY_COMPLETE' and r['observed'] and r['visit'] and r['closed'] and not r['problems'] and not r['errors']
    assert r['fresh'] and not r['seeded'] and r['entry']=='https://appassets.androidplatform.net/index.html' and r['assets']==89
    assert r['hardware']=='NOT TESTED' and r['version']=='158.0.8127.0'
    assert r['guard'][0]['driver']==h(here/'entry.mjs') and r['guard'][0]['css']==h(here/'walk.css')==r['css']
    assert all(r[k]==base[k] for k in ('launcher','web','source')) and r['guard'][0]['archive']==base['zip']
    samples={q['label']:q for q in r['samples']}
    assert list(samples)==['spawn','picked','walk','view','ended','wide','report']
    for x in samples.values():
        assert x['quality']=='高' and x['level']==2 and x['adaptive'] and x['offline'] and 'SwiftShader' in x['render']
        assert x['phase']=='walk' and not x['dialog'] and x['ground'] and not x['busy'] and x['buffers']==[True,True]
        assert x['bones']==65 and x['clips']==28 and x['vehicles']==5 and x['lifts']==2 and x['sliders']==1
        assert x['candidateKeys']==2 and x['originalKeys']==0 and x['layer'].startswith('L0')
        assert x['authority']=='native-services-only' and x['closed']=='m02.ridge-link.run.end' and x['noPublic'] and not x['routable']
        assert not any(x[k] for k in ('lost','guard','fallback','motion','cabin'))
    assert samples['spawn']['region']=='风语草原' and dist(xy(samples['spawn']['pose']),(0,115))<.1
    assert '沿草坡往双岩' in samples['picked']['route'] and '绕到花湾' in samples['view']['route']
    assert not any(k in samples['ended']['route'] for k in ('双岩','绕到花湾'))
    first,last=r['menus']
    assert first['before']==first['closed'] and first['opened']==first['reopened'] and not first['before']['open']
    for m in (first,last):
        assert m['opened']['atlas'] and m['opened']['map'] and m['opened']['open'] and m['opened']['title'].startswith('星图导航')
    assert '已访 0/6' in first['opened']['summary'] and '已访 1/6' in last['opened']['summary']
    assert '风梳双岩' in last['opened']['notes'] and first['opened']['choices'][0].startswith('01风梳双岩')
    keys=set();actions=r['actions'];clicks=[];pan=[]
    assert all(x[3] is True for x in actions) and [a[0] for a in actions]==sorted(a[0] for a in actions)
    for s,t,k,trusted,x,y,b in actions:
        if t=='keydown':
            assert k in ('KeyM','KeyW','KeyA','KeyS','KeyD') and k not in keys
            keys.add(k)
        elif t=='keyup':keys.remove(k)
        elif t=='click':clicks.append(k)
        elif k=='world':pan.append((s,t,x,y,b))
    assert not keys and len([a for a in actions if a[1:3]==['keydown','KeyM']])==2
    assert {'KeyS','KeyA'}<={a[2] for a in actions if a[1]=='keydown'}
    assert len(clicks)==7 and all('六境游记' in k for k in clicks[:3]) and clicks[3].startswith('01风梳双岩')
    assert '已访 1/6' in clicks[4] and '结束指引' in clicks[5] and clicks[6]=='ws-full-perf-run'
    assert pan[0][1]=='pointerdown' and pan[0][-1]==2 and pan[-1][1]=='pointerup' and pan[-1][-1]==2
    assert any(p[1]=='pointermove' and p[2]<pan[0][2]-220 for p in pan)
    common=r['frameCommon']
    assert common['phase']=='walk' and common['level']==2 and not common['busy']
    assert common['buffers']==[True,True] and common['vehicles']==5 and common['lifts']==2
    assert not any(common[k] for k in ('motion','cabin','fallback','guard'))
    frames=r['frames'];track={f[0]:f[1:4] for f in frames}
    assert len(track)==len(frames) and all(f[4] and f[5]==106 for f in frames)
    assert all(0<v[0]-u[0]<=6 for u,v in zip(frames,frames[1:]))
    assert all(samples[k]['pose']==track[samples[k]['step']] for k in samples)
    path=r['path']
    assert [k['waypoint'] for k in path]==list(range(1,7))
    assert [k['step'] for k in path]==sorted(k['step'] for k in path)
    for row,target in zip(path,ROUTE):
        assert row['p']==track[row['step']] and abs(dist(xy(row['p']),target)-row['r'])<1e-8 and row['r']<=1.05
    assert path[-1]['step']<=pan[0][0]<samples['view']['step']
    assert dist(xy(samples['view']['pose']),ROUTE[-1])<=1.22 and abs(samples['view']['pose'][1]-20.45968)<1
    steps=[f for f in frames if samples['picked']['step']<=f[0]<=samples['view']['step']]
    lengths=[dist(xy(u[1:4]),xy(v[1:4])) for u,v in zip(steps,steps[1:])]
    assert max(lengths)<.6 and 23<sum(lengths)<35
    observed=[f for f in steps if pan[0][0]<=f[0] and '保持视角' in f[-1]]
    assert len(observed)==7
    return dict(status='PASS',version=r['version'],elapsedMs=r['elapsedMs'],frames=len(frames),steps=[frames[0][0],frames[-1][0]],
      inputs=len(actions),clicks=len(clicks),allTrusted=all(e[3] for e in actions),distanceXZ=sum(lengths),
      maximumFrameXZ=max(lengths),start=xy(steps[0][1:4]),observation=xy(steps[-1][1:4]),holdFrames=len(observed),
      visit=last['opened']['notes'][0],result=last['opened']['summary'],next=samples['view']['route'],
      closed=samples['ended']['route'],layouts=layout_test(r))
def negatives(r):
    def field(keys,value):
        obj=deepcopy(r);ptr=obj
        for key in keys[:-1]:ptr=ptr[key]
        ptr[keys[-1]]=value
        try:check(obj)
        except (AssertionError,KeyError):return
        raise AssertionError('missed '+str(keys))
    cases=[(['seeded'],True),(['actions',0,3],False),(['samples',1,'level'],0),(['path',1,'p'],[0,1,2]),
       (['menus',1,'opened','notes'],[]),(['frameCommon','buffers'],[True,False]),(['frames',2,4],False),
       (['samples',0,'originalKeys'],1),(['layouts',2,'after','run','hits'],3),(['layouts',3,'after','copy','visible'],False),
       (['layouts',1,'after','run','lines'],2),(['layouts',2,'reverted'],''),(['samples',2,'cabin'],'fault'),(['closed'],False)]
    for path,value in cases:field(path,value)
    return len(cases)
def readable(data):
    # Keep trajectories and trusted input as one line per sample, with full precision.
    blocks=[]
    for key,val in data.items():
        if isinstance(val,list) and val:
            body='[\n    '+',\n    '.join(compact(row).decode() for row in val)+'\n  ]'
        else:body=compact(val).decode()
        blocks.append('  '+json.dumps(key)+': '+body)
    return ('{\n'+',\n'.join(blocks)+'\n}\n').encode()
if __name__=='__main__':
    if len(sys.argv)>1:
        data=reduce(*map(Path,sys.argv[1:]))
        check(data)
        with (here/'entry.json').open('xb') as f:f.write(readable(data))
    rec=j(here/'entry.json')
    print(json.dumps(check(rec)|dict(rejected=negatives(rec)),ensure_ascii=False,indent=2))
