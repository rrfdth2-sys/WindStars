"""Archive only the public meter and trusted touch logs. No app, profile, saved file or secret."""
from pathlib import Path
import json,gzip,sys
from one import read,sha,C,A,HEAD,M,LAUNCH,SOURCE,pinned
from collect import compare,tree,digest,save
if not __debug__:raise RuntimeError('assertions required')
def lineage(src,joint,prior,build,work):
    guard,s,old,turn=pinned()
    base=compare(src,joint,prior,build)
    assert all(v==old[k] for k,v in base.items())
    code=prior/'turn'
    x,y=tree(joint/'coach'),tree(code/'coach')
    assert len(x)==len(y)==861 and x.keys()==y.keys()
    assert digest(x)==turn['parent'] and digest(y)==SOURCE
    assert (joint/'flags.json').read_bytes()==(code/'flags.json').read_bytes()
    assert {k:[sha(x[k]),sha(y[k])] for k in x if x[k]!=y[k]}==turn['changed']
    a,b=prior/'web1',work/'web1'
    assert read(a/'observed.json')['effective']==read(b/'observed.json')['effective']
    proof=read(b/'proof.json')
    assert proof['manifest']==M and proof['source']==SOURCE and proof['launcher']==LAUNCH
    assert all(proof[k]==old['proof'][k] for k in ('sourceFiles','effective','pins','storage','rejected',
        'runtime','flagsAdded','entries','identicalAssets','typecheck'))
    assert proof['verified'][-1]=='OK 101 '+M
    assert (a/'runner/play.mjs').read_bytes().replace(old['proof']['manifest'].encode(),M.encode())==(b/'runner/play.mjs').read_bytes()
    assert sha((b/'runner/play.mjs').read_bytes())==LAUNCH
    def inventory(d):
        rows=read(d/'manifest.json')
        assert sha(json.dumps(rows,separators=(',',':'),ensure_ascii=False).encode())==read(d/'proof.json')['manifest']
        return {row['name']:row for row in rows}
    left,right=inventory(a),inventory(b)
    assert len(left)==len(right)==101 and left['liora.glb']==right['liora.glb']
    assert (work/'observer/once.sh').read_text()==guard and (work/'observer/touch.mjs').read_text()==s
    return dict(shipping=old['shipping'],base=old['base'],joint=old['commit'],jointPatch=old['patch'],front=HEAD,
        frontPatch=turn['patch'],source=SOURCE,changed=turn['changed'],builder=old['builder'],model=old['model'],
        guard=sha(guard.encode()),driver=sha(s.encode()),sameLauncherExceptManifest=True,
        sameWebAsJoint=sum(v==left.get(k) for k,v in right.items()),
        webBytesVsJoint=sum(r['bytes'] for r in right.values())-sum(r['bytes'] for r in left.values()),
        proof={k:proof[k] for k in old['proof']})
def pack(src,joint,prior,build,work):
    d=lineage(src,joint,prior,build,work)
    status=(work/'render-status.log').read_bytes()
    assert status.count(b'Opening one fresh Mirror Web entry.')<=1
    out=work/'web-touch'
    journal=[]
    if (out/'journal.jsonl').exists():
        journal=[json.loads(t) for t in (out/'journal.jsonl').read_bytes().splitlines() if t.strip()]
    d['record']='partial' if journal else 'NOT RUN'
    if (out/'record.json').exists():
        raw=(out/'record.json').read_bytes()
        data=json.loads(raw)
        d['journalMatches']={tag:[x for k,x in journal if k==tag]==rows for tag,rows in
            [('initial',[data.get('initial')]),('row',data.get('rows',[])),('event',data.get('events',[])),('mark',data['marks'])]}
        if not data['errors'] and not data['failure'] and all(d['journalMatches'].values()):d['record']='complete'
    else:raw=(json.dumps({'journal':journal},ensure_ascii=False)+'\n').encode()
    assert all(tok not in chunk for tok in (b'/workspace/',b'/home/',b'Bearer ',b'api_key',b'localStorage',b'file://')
               for chunk in (status,raw))
    d['trace']=sha(raw)
    (C/'web.json.gz').write_bytes(gzip.compress(raw,compresslevel=9,mtime=0))
    (C/'render-status.log').write_bytes(status)
    save(C/'lineage.json',d)
    print(d['record'],d['trace'])
if __name__=='__main__':pack(*(Path(a).resolve() for a in sys.argv[1:]))
