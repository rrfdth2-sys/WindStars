"""Reconstruct the isolated PC overlay and Android source from four pinned private inputs and the A03 source delta."""
from assemble import *
from export import ship
import bridge
def private_delta(path):
    assert not path.is_symlink()and path.stat().st_size==35516
    assert fingerprint(path)=='5af35655e9ef08aee6a602a3af0663f86a7cb1befd8bfe6a4dda67ee99b93979'
    top='WindStars-DryBank-Unified-A03-Source/'
    with zipfile.ZipFile(path)as z:
        assert len(z.namelist())==len(set(z.namelist()))==15
        files={safe(k[len(top):]):z.read(k)for k in z.namelist()if k.startswith(top)}
        assert len(files)==15
        for l in files['CONTENTS.sha256'].decode().splitlines():
            a,k=l.split('  ',1)
            assert sha(files[k])==a
        assert {k:sha(v)for k,v in files.items()}==json.loads((HERE/'delta.json').read_bytes())['files']
        return files
def main(args):
    if len(args)not in (6,8):raise SystemExit('python3 -Bu replay.py DRYBANK A01 P1 DRIVING A03_SOURCE NEW_PATH [API35_JAR ECJ_JAR]')
    assert platform.system()=='Linux'and platform.machine()=='x86_64'
    dry,a01,p1,drive,private,out,*jars=map(lambda p:Path(p).absolute(),args)
    ref.new_output(out)
    assert shutil.disk_usage(out.parent).free>950*1024**2 and not os.statvfs(out.parent).f_flag&os.ST_NOEXEC
    files=private_delta(private)
    inputs=[dry,a01,p1,drive]
    root=out/'base'
    target=out/'release'
    dest=out/'handoff'
    out.mkdir()
    init(root,inputs)
    expected={k:json.loads((HERE/(k+'.json')).read_bytes())for k in ('source','pc','mobile','delivery')}
    tbl={k:files[k+'.table'].decode()for k in ['mobile','pc']}
    for k in tbl:assert sha(tbl[k].encode())==expected['source']['bodySHA'][k]
    r,proj,trace,source,pc,android,pcInfo,mobileInfo=run(root,target,files['inputs/rise.patch'],drive,tbl,
        expected={'web':expected['pc'],'source':expected['source']})
    assert pcInfo==expected['pc']and mobileInfo==expected['mobile']
    print('Locked Web manifests matched',flush=True)
    for k in ['pc','mobile']:
        binary=out/(k+'.table')
        put(binary,files[k+'.table'])
        report=target/(k+'-proof.json')
        r.call(target,'node','--v8-pool-size=1',HERE/'fixture.mjs',target,k,root,'verify',binary,report)
        assert r.read(report)['proof']['poses']=='2477d7756328827744b51067dba5359f5e5a9dbb85d2957e75dbd0fdb4934a8f'
    ship(root,target,p1,drive,dest)
    assert r.read(dest/'delivery.json')==expected['delivery']
    # Independently reconstruct the raw compiler inputs from the unified patch on a clean temporary tree.
    with tempfile.TemporaryDirectory(dir=out,prefix='undo-')as reverse:
        u=Path(reverse)
        for k,b in r.by(root/'job/brook/coach').items():put(u/safe(k),b)
        r.apply(u,(ref.HERE/'preview.patch').read_bytes(),'-R')
        assert r.dig(r.by(u))==ref.BASE
        r.apply(u,files['unified.patch'])
        assert r.by(u)==r.by(target/'job/brook/coach')
        r.apply(u,files['unified.patch'],'--check',ok=False)
        r.apply(u,files['unified.patch'],'-R')
        assert r.dig(r.by(u))==ref.BASE
    for k,b in files.items():
        if k.startswith('diagnostic/'):assert (trace/'candidate'/safe(k[11:])).read_bytes()==b
        if k.startswith('project/'):assert (dest/'AndroidProject'/safe(k[8:])).read_bytes()==b
        if k.startswith('reader/'):put(dest/safe(k),b)
    if jars:
        bridge.check(root,target,dest,out/'interfaces',*jars)
        assert r.by(out/'interfaces/reader')==r.by(dest/'reader')
        for k,v in r.by(out/'interfaces/proof').items():assert v==(HERE/('a03-'+k)).read_bytes()
    for k,v in zip(ref.LOCK,inputs):ref.verify_input(k,v)
    assert private_delta(private)==files
    print('A03 exact replay, return to DryBank, masks, Web and Android SOURCE verified. Device NOT RUN',flush=True)
if __name__=='__main__':main(sys.argv[1:])
