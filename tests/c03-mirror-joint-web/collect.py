"""Capture the verified game and launcher lineage, then package only the read-only touch evidence."""
from pathlib import Path
import sys, json, gzip
from prepare import T, P, sha, files
if not __debug__: raise RuntimeError('assertions required')
C=P/'checks/c03-mirror-joint-web-20261230'
R=P/'checks/c03-mirror-joint-20261230'
sys.path.insert(0,str(T.parent/'c03-mirror-nudge'))
from replay import tree, digest, MOBILE, MODEL, WEB
def read(p):return json.loads(p.read_bytes())
def save(p,d):p.write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n')
def launcher(src,work):
    r,s,manifest,launch=files()
    assert (work/'observer/once.sh').read_text()==r and (work/'observer/touch.mjs').read_text()==s
    game=work/'web1'
    origin=src/'web1'
    proof=read(game/'proof.json')
    assert proof['manifest']==manifest and proof['launcher']==launch
    assert read(origin/'proof.json')['manifest']==WEB
    old=(origin/'runner/play.mjs').read_bytes()
    new=(game/'runner/play.mjs').read_bytes()
    assert old.replace(WEB.encode(),manifest.encode())==new and sha(new)==launch
    assert read(origin/'observed.json')['effective']==read(game/'observed.json')['effective']
    def inventory(d):
        x=read(d/'manifest.json')
        stamp=sha(json.dumps(x,ensure_ascii=False,separators=(',',':')).encode())
        assert stamp==read(d/'proof.json')['manifest']
        return {k['name']:k for k in x}
    a,b=inventory(origin),inventory(game)
    assert len(a)==len(b)==101 and b['liora.glb']==a['liora.glb'] and b['liora.glb']['sha256']==MODEL
    return dict(proof={k:proof[k] for k in ('source','sourceFiles','flagsAdded','effective','pins','storage','rejected',
      'typecheck','entries','identicalAssets','manifest','launcher','runtime','verified')},cleanManifest=WEB,
      sameWebEntries=sum(a.get(k)==v for k,v in b.items()),sameLauncherExceptManifest=True,
      bytesDelta=sum(v['bytes'] for v in b.values())-sum(v['bytes'] for v in a.values()),
      model=MODEL,driver=sha(s.encode()),guard=sha(r.encode()))
def compare(src,joint,work,build):
    meta=read(R/'lineage.json')
    assert sha((R/'lineage.json').read_bytes())=='e6aad896a43e1ad4b134f01f26ca036562eb25be08023924ffaf744a24ff5c18'
    assert sha(build.read_bytes())=='6e7d609d5973b0c2f2be51ea4a70f2582a4aaf4d53795c57ae3696d3276de224'
    assert sha((P/'forge/c03-mirror-joint/joint.patch').read_bytes())==meta['patch']
    orig=tree(src/'coach')
    current=tree(joint/'coach')
    assert digest(orig)==meta['base']==MOBILE and digest(current)==meta['source']
    assert current.keys()==orig.keys() and len(current)==861
    assert {k:[sha(orig[k]),sha(current[k])] for k in orig if current[k]!=orig[k]}==meta['changed']
    assert (src/'flags.json').read_bytes()==(joint/'flags.json').read_bytes()
    d=launcher(src,work)
    assert d['proof']['source']==meta['source']
    d.update(shipping=meta['shipping'],base=MOBILE,patch=meta['patch'],commit='565599186a1b75037be3faf873f7b1851856444c',
      changed=list(meta['changed']),builder=sha(build.read_bytes()))
    return d
if __name__=='__main__':
    src,joint,work,build=(Path(v).resolve() for v in sys.argv[1:5])
    d=compare(src,joint,work,build)
    status=(work/'render-status.log').read_bytes()
    assert status.count(b'Opening one fresh Mirror Web entry.')<=1
    out=work/'web-touch'
    signals=[]
    if (out/'journal.jsonl').is_file():
        signals=[json.loads(s) for s in (out/'journal.jsonl').read_bytes().splitlines() if s.strip()]
    if (out/'record.json').is_file():
        e=read(out/'record.json')
        expected={'initial':[e.get('initial')],'row':e.get('rows',[]),'event':e.get('events',[]),'mark':e['marks']}
        d['journalMatches']={k:[v for name,v in signals if name==k]==lst for k,lst in expected.items()}
        d['record']='complete' if not e['failure'] and not e['errors'] else 'partial'
        raw=(out/'record.json').read_bytes()
    else:
        d['record']='partial' if signals else 'not recorded'
        raw=(json.dumps({'journal':signals},ensure_ascii=False)+'\n').encode()
    assert not any(t in data for t in (b'/workspace/',b'/home/',b'Bearer ',b'api_key',b'file://',b'localStorage') for data in (raw,status))
    d['trace']=sha(raw)
    (C/'web.json.gz').write_bytes(gzip.compress(raw,compresslevel=9,mtime=0))
    (C/'render-status.log').write_bytes(status)
    save(C/'lineage.json',d)
    print(d['record'],d.get('journalMatches'),d['trace'])
