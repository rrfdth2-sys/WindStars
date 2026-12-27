"""Capture and recheck only the completed production-entry prefix. No extrapolation or timing claims."""
from pathlib import Path
import json,hashlib,sys
if not __debug__:raise SystemExit('assertions required')
D=Path(__file__).resolve().parent
def read(p):return json.loads(p.read_bytes())
def sha(b):return hashlib.sha256(b).hexdigest()
def selected(r,keys):return {k:r[k] for k in keys.split()}
fields='serial step steps calls active total parts bodies masked bypass restored old guardEpoch selected trees rebuilt draw tri safe ground deck phase leaves'
def extract(root,label):
    d=root/label
    r=read(d/'run.json');log=(root/(label+'.log')).read_text()
    t=read(d/'partial.json') if (d/'partial.json').exists() else r['trace']
    assert 'Game ready. Local files loaded 89' in log
    a=selected(r,'version viewport web launcher input entry fresh browser startUTC')
    a['filesAtReady']=89
    start=r['events'][0]
    a.update(selected(start,'settings receiver offline engine'))
    a['walk']=[selected(s,'name step feet buttons ground deck parts active old masked') for s in r['events'][:6]]
    a['keys']=t['keys']
    a['clicks']=[selected(s,'action trusted at') for s in t['clicks']]
    a['columns']=fields.split()
    a['frames']=[[f[k] for k in fields.split()] for f in t['frames']]
    a['ticks']=len(t['ticks'])
    a['safety']=sum(bool(tick['safe']) for tick in t['ticks'])
    a['last']=selected(t['last'],'step phase parts active masked old ground deck buttons')
    a['timedOut']='time limit' in log or (d/'partial.json').exists()
    return a
def verify(a,pin):
    assert a['version']==pin['version'] and a['launcher']==pin['launcher'] and a['web']==pin['web']
    assert a['entry']=='https://appassets.androidplatform.net/index.html' and a['fresh'] and a['receiver'] and a['offline']
    assert a['input']==read(D/'pair.json')['fixture'] and a['settings']==[1,False,False,False,False,10.35,0]
    assert a['filesAtReady']==89 and a['viewport']==dict(width=1280,height=720)
    assert [s['name'] for s in a['walk']]==['start','foot','align','up','berth','platform']
    assert 'passenger' in a['walk'][-1]['buttons'] and a['walk'][-1]['deck']
    assert all(s['old']==8 and s['ground'] and s['active']==106 and s['parts']==21793 for s in a['walk'])
    assert a['clicks'][0]['trusted'] and a['clicks'][0]['action']=='passenger' and a['ticks']==a['safety'] and a['ticks']>0
    assert a['columns']==fields.split()
    prev=None
    for row in a['frames']:
        r=dict(zip(a['columns'],row,strict=True))
        assert r['safe'] and r['steps']==r['calls'] and r['parts']==21793 and r['bodies']==1414
        assert r['active']==106 and r['total']==7784 and r['old']==8 and r['guardEpoch']==1 and r['bypass']==0 and r['restored']==r['step']
        assert r['draw']>0 and r['tri']>0 and r['masked']>0
        if prev:
            assert r['serial']==prev['serial']+1 and r['step']==prev['step']+r['steps']
        prev=r
    assert a['timedOut'] and a['last']['phase']=='calling' and a['last']['old']==8
    print(a['version'],len(a['frames']),'frames,',a['ticks'],'coach ticks, last',a['last']['step'],'Web incomplete')
if __name__=='__main__':
    p=D/'entry.json'
    assert len(sys.argv) in (1,2)
    if len(sys.argv)==2:
        both=[extract(Path(sys.argv[1]),k) for k in ['A3','B3']]
        p.write_text(json.dumps(both,ensure_ascii=False,separators=(',',':'))+'\n')
    both=read(p)
    for a,pin in zip(both,read(D/'identity.json'),strict=True):verify(a,pin)
    a,b=both
    for k in ['walk','keys','engine','browser','settings']:assert a[k]==b[k],k
    for k in ('draw','tri','step','steps','calls','masked','parts','phase','active','ground','deck'):
        j=a['columns'].index(k)
        same=sum(x[j]==y[j] for x,y in zip(a['frames'],b['frames']))
        assert same==min(len(a['frames']),len(b['frames'])) and same>=133,k
        print(k,'matched common frame indices',same)

