"""Export an allow-list of numbers & hardware details. Never export browser data or game files."""
import json,hashlib,sys
from pathlib import Path
def encode(tag):
    assert tag in [f'q{q}{s}' for q in [2,1] for s in ('a1','b1','b2','a2')]
    d=json.loads((Path(tag)/'run.json').read_bytes())
    assert d['status']=='PASS' and d['fresh'] and not d['errors'] and d['scale']==1 and d['tag']==tag
    assert d['driver']==hashlib.sha256(Path('run.mjs').read_bytes()).hexdigest()
    out={k:d[k] for k in ('tag','q','v','expected','driver','node','os','cpu','browser','seen','scale')}
    out.update(start=d['start']['utc'],end=d['end']['utc'],gpu=d['pre']['gpu'])
    for v in [d['pre'], d['afterIdle'],d['post']]:
        assert v['ground'] and v['closed'] and v['ends']==2 and not v['routable'] and v['buffers']==[True,True]
        assert v['res']==[1280,720] and v['dpr']==1 and v['quality']==d['q'] and v['prefs']['quality']==d['q']
        assert v['clock']['seed']==73491 and v['clock']['hour']==10.35 and v['clock']['mode']==0 and not v['clock']['flow']
        assert v['offline'] and not v['lost'] and not v['hidden'] and v['gpu']==out['gpu']
        assert v['oldAbsent'] and v['schema']==2 and v['dock']['remaining']==1182 and not v['dock']['revoked']
        assert v['parts']==52211 and v['regions']==10 and v['owned']==v['total']==7784 and not v['fall'] and not v['fallback']
    out['checks']=[[v['last']['serial'],v['links'],v['last']['programs'],v['checks'],v['scans'],v['active'],v['dock']['remaining'],*[round(x,6) for x in v['xyz']]] for v in [d['pre'],d['afterIdle'],d['post']]]
    ee=d['events']
    out['links']=[[round(t,4),round(ms,4),s] for t,ms,s in ee['link']]
    out['input']=[[{'pointerdown':1,'pointermove':2,'pointerup':3}[event],x,y,s] for event,x,y,s in ee['input']]
    out['windows']={}
    by={r['serial']:r for r in ee['frames']}
    assert len(by)==len(ee['frames']) and min(by)==1
    for name,phase in d['phases'].items():
        rows=phase['rows']
        assert all(by[r['serial']]==r for r in rows)
        a,b=phase['before'],phase['after']
        i,t=[x-y for x,y in zip(b['host']['cpu'],a['host']['cpu'])]
        out['windows'][name]=[rows[0]['serial'],rows[-1]['serial'],round(1000*(b['cpu']-a['cpu']),4),round(100*(1-i/t),3),round(b['host']['free'],3)]
    columns='serial raf frame render sim rapier solver steps draw tri programs cameraMoves active pins'.split()
    out['columns']=columns
    out['frames']=[]
    for r in ee['frames']:
        assert r['pins'] and not r['fallback'] and r['active']<7784
        out['frames'].append([round(r[k],4) if type(r[k])==float else int(r[k]) for k in columns])
    return out
if __name__=='__main__':
    for tag in sys.argv[1:]:
        o=encode(tag)
        s=json.dumps(o,ensure_ascii=True,separators=(',',':')).replace('],[','],\n[')+'\n'
        folder=Path('evidence')
        folder.mkdir(exist_ok=True)
        p=folder/(tag+'.json')
        if p.exists(): assert p.read_bytes()==s.encode()
        else:
            with p.open('xb') as f: f.write(s.encode())
        print(tag,len(s),o['checks'],o['windows'])
