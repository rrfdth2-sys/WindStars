"""Re-read authorized files and rebuild all four ledgers. Writes only a JSON summary to stdout."""
from stage import *
HERE=Path(__file__).resolve().parent
def main(base,src,pkg,archive,fixture,ref,work,tmp):
    r=json.loads(pin(base/'audit/identity.json','bcf8a0aa421592917b64da6a3799cf283e9bbbfa6cd39ab6a5fad3744d2dee41'))
    prof=j(HERE/'stage.json')
    assert prof==j(work/'B/stage.json')
    assert checkpkg(pkg,archive,r)==prof['package']
    original=inventory(src/'coach')
    a=inventory(base/'private/combined/coach')
    b=inventory(work/'B/coach')
    undo=inventory(work/'rollback/coach')
    assert len(original)==849 and hashes(original)==j(src/'source.manifest.json') and inv(original)==r['original']
    assert undo==a and hashes(a)==j(base/'private/combined/manifest.local.json')
    assert j(work/'B/manifest.local.json')==hashes(b)
    assert len(a)==852 and inv(a)==prof['original']==r['candidate']
    assert len(b)==853 and inv(b)==prof['candidate']
    assert set(a)<=set(b)
    assert [dict(path=k,before=sha(a[k]) if k in a else None,after=sha(b[k])) for k in sorted(b) if a.get(k)!=b[k]]==prof['changes']
    assert h(fixture/'input.json')==prof['fixture'] and h(fixture/'seed.json')==prof['seed']
    assert sha(json.dumps(j(work/'B/flags.json'),indent=2).encode())==prof['buildOnly']['flagsSHA']
    for data in prof['inputs']:assert gitblob(pin(ref/data['patch'],data['sha256']))==data['blob']
    static=inventory(pkg/'web')
    members=j(pkg/'web.manifest.json')
    build={}
    for name,record in [('A1','rollback.json'),('B1','build.json')]:
        o=tmp/name
        f=j(HERE/record)
        assert f==j(o/'build.json') and f['observed']==j(o/'observed.json')
        assert h(o/'play.mjs')==f['launcher']
        assert (o/'play.mjs').read_bytes()==(pkg/'play.mjs').read_bytes().replace(r['web'].encode(),f['web']['sha256'].encode())
        assert inventory(o/'runtime')==inventory(pkg/'runtime')
        raw=inventory(o/'web')
        manifest=[dict(name=k,bytes=len(v),sha256=sha(v)) for k,v in sorted(raw.items())]
        assert len(manifest)==101
        assert sha(json.dumps(manifest,separators=(',',':')).encode())==f['web']['sha256']
        assert len([row for row in manifest if row in members])==f['unchangedByPath']
        assert all(raw[k]==v for k,v in static.items() if k!='index.html' and not k.startswith('assets/'))
        if name=='A1':assert raw==static and manifest==members
        verify=subprocess.check_output(['node',str(o/'play.mjs'),'--verify'],text=True).strip()
        assert verify==f['launcherCheck']
        build[name]=verify
    paired=subprocess.check_output(['nice','-n','17','node',str(HERE/'compare.mjs'),str(base),str(work)])
    assert paired==(HERE/'comparison.json').read_bytes()
    n=j(HERE/'negative.json')
    assert n==j(work/'unexpected/negative.json')
    assert h(work/'unexpected/yard.mjs')==n['driver']
    assert sha(b''.join(f.read_bytes() for f in sorted((work/'unexpected').glob('steps-*.local.jsonl'))))==n['raw']
    assert h(ref/'85-r8/faults.mjs')==n['guardScript']
    assert h(work/'drive.mjs')=='f8a1fb40dd2fc42246bc292810755c8d688ec23f86ae023bc058d2056f3c7bc1'
    print(json.dumps(dict(status='PASS_RECHECK',trees=[len(original),len(a),len(b),len(undo)],restoredExact=a==undo,
       identities=[inv(t) for t in (original,a,b,undo)],archiveBytes=archive.stat().st_size,archive=prof['package'],
       verifiedWeb=build,comparisonSHA=sha(paired),negativeRaw=n['raw'],driver=h(work/'drive.mjs')),indent=2))
if __name__=='__main__':main(*(Path(s).resolve() for s in sys.argv[1:]))
