"""Seal one growing Web touch trace under an isolated profile, preserving previous chunks verbatim.
Only the external action log, passive game diagnostics, resource hashes and sample times are retained.
The user's profile, private game and raw save data are outside this tool's input list.
"""
from pathlib import Path
import sys,lzma,hashlib,os,json,re
if not __debug__:raise RuntimeError('Run without -O')
os.umask(0o077)
here=Path(__file__).resolve().parent
sha=lambda x:hashlib.sha256(x).hexdigest()
render=lambda x:(json.dumps(x,ensure_ascii=False,indent=2)+'\n').encode()
def assert_clean(b):
    assert not re.search(rb'/(?:home|workspace)/|libfile_|[A-Za-z]:\\\\Users|storageState|windstars\.save\.2|BEGIN [A-Z ]*PRIVATE KEY|Bearer |gh[pousr]_[a-zA-Z0-9]{28,}',b)
def store_once(f,b):
    assert_clean(b)
    if f.exists():
        assert f.read_bytes()==b, f.name
        return
    with f.open('xb')as v:v.write(b)
def read(f):return json.loads(f.read_bytes())
def lines(xs):return b''.join((json.dumps(x,separators=(',',':'),ensure_ascii=False)+'\n').encode()for x in xs)
def pack(f,raw):
    assert_clean(raw)
    comp=lzma.compress(raw,preset=6)
    assert len(comp)<75700,len(comp)
    if not f.exists():
        with f.open('xb') as out:out.write(comp)
    assert f.read_bytes()==comp
    return dict(path=f.relative_to(here).as_posix(),rawSHA256=sha(raw),packedSHA256=sha(comp),rawBytes=len(raw),packedBytes=len(comp))
def unpack(meta):
    k=meta['path']
    assert re.fullmatch(r'(?:[a-z0-9-]+/)?(?:frames|receipt|orders|once|touch|events)(?:-[0-9]{3})?\.jsonl?\.xz',k)
    b=(here/k).read_bytes()
    assert len(b)==meta['packedBytes'] and sha(b)==meta['packedSHA256']
    raw=lzma.decompress(b)
    assert len(raw)==meta['rawBytes'] and sha(raw)==meta['rawSHA256']
    assert_clean(raw)
    return raw
def checkpoint(work,label,previous=None):
    assert re.fullmatch('[a-z0-9-]+',label) and (not previous or re.fullmatch('[a-z0-9-]+',previous))
    source=work/'touch'
    once=read(work/'once.json');p=read(source/'receipt.json')
    events=p.pop('events');touches=p.pop('touch');assert not p.pop('layouts')
    raw=(source/'frames.jsonl').read_bytes().splitlines(True)
    orders=(work/'orders.jsonl').read_bytes().splitlines(True)
    assert once['exclusive'] and once['attempts']==1 and once['started']
    if label in ('closed','second-end','map-hold'):
        if label=='second-end':
            # Operator interruption is separate from launcher status. Do not rewrite it.
            note=read(here/'operator-stop.json')
            assert once['exit'] is None and not p.get('complete') and note['toolReportedExit']==130
            assert len(raw)==note['rawSampleCount'] and sha(b''.join(raw))==note['rawFrameSHA256']
            assert events[-1]['name']=='milestone'and events[-1]['k']==note['lastCompletedMilestone']
        else:assert once['exit'] is not None
    else:
        end=next(k for k,e in enumerate(events)if e['name']=='milestone'and e['k']==label)
        events=events[:end+1];e=events[-1];raw=raw[:e['frames']];touches=touches[:e['touches']]
        orders=orders[:sum(e['name']=='batch'for e in events)]
        assert sha(b''.join(raw))==e['hash']
        # Prefix snapshots contain no outcome fields from a later phase.
        p={k:v for k,v in p.items()if k not in ('restart','last','lastAt','lastN','hold','stopLine','complete')}
    data={'frames':b''.join(raw),'orders':b''.join(orders),'events':lines(events),'touch':lines(touches)}
    d=here/label;d.mkdir(exist_ok=True)
    index={'phase':label,'previous':previous,'source':p['source'],'manifest':p['manifest'],'launcher':p['launcher']}
    old=read(here/previous/'record.json') if previous else None
    for key,stream in data.items():
        assert stream.endswith(b'\n') or (not stream and key=='touch')
        parts=old[key]['parts'].copy() if old else []
        prior=b''.join(unpack(m)for m in parts)
        assert stream.startswith(prior)
        rem=stream[len(prior):].splitlines(True)
        size={'frames':405,'events':420,'touch':480,'orders':18}[key]
        for start in range(0,len(rem),size):
            b=b''.join(rem[start:start+size])
            parts.append(pack(d/(key+'-%03d.jsonl.xz'%(len(parts)+1)),b))
        index[key]={'count':len(stream.splitlines()),'hash':sha(stream),'parts':parts}
    index['once']=pack(d/'once.json.xz',render(once))
    index['receipt']=pack(d/'receipt.json.xz',render(p))
    store_once(d/'record.json',render(index))
    return index
def restore(label):
    obj=read(here/label/'record.json')
    assert obj['phase']==label
    data={}
    for k in ('frames','events','orders','touch'):
        b=b''.join(unpack(v)for v in obj[k]['parts'])
        assert (b.endswith(b'\n') or (not b and k=='touch')) and sha(b)==obj[k]['hash']
        data[k]=list(map(json.loads,b.splitlines()))
        assert len(data[k])==obj[k]['count']
        if k=='frames':data['rawFrames']=b.splitlines(True)
    for k in ('once','receipt'):data[k]=json.loads(unpack(obj[k]))
    if obj['previous']:
        base=read(here/obj['previous']/'record.json')
        for k in ('frames','events','orders','touch'):
            assert base[k]['parts']==obj[k]['parts'][:len(base[k]['parts'])]
    return data
if __name__=='__main__':
    work=Path(sys.argv[1]).resolve()
    index=checkpoint(work,*sys.argv[2:])
    data=restore(index['phase'])
    print(index['phase'],{k:len(data[k]) for k in ('frames','events','touch','orders')},data['frames'][-1]['n'])
