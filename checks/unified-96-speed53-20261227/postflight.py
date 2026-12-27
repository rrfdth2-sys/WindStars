"""Post-run integrity and scope review. Original inputs and game output are opened read-only."""
from derive import *
from zipfile import ZipFile
from tempfile import TemporaryDirectory
from native import verify as verify_native
from audit_web import export as verify_web
import contextlib,io
def run(src,archive,m52,m53,c53,original,extract,private):
    work=private/'merge'
    info=j(here/'source.json')
    assert h(archive)==ZIP96==info['archive'] and tree(inventory(src))==S96==info['reference']
    assert h(extract)==expectedExtractor and sha1(b'blob '+str(extract.stat().st_size).encode()+b'\0'+extract.read_bytes()).hexdigest()=='f515e476c373f37b8e8b40c2163bcca4c79bce54'
    assert tree(inventory(m52/'base/coach'))==info['source849']
    assert tree(inventory(m52/'release/on/coach'))==info['source52']
    assert tree(inventory(m53/'candidate/coach'))==info['source53']
    assert not set(info['merge']) & (set(info['source96vs849'])-{LOCK})
    with ZipFile(archive) as z:
        assert z.testzip() is None and len(z.namelist())==123
        def group(prefix):
            key=archive.stem+'/'+prefix+'/'
            return {n[len(key):]:z.read(n) for n in z.namelist() if n.startswith(key)}
        base=group('web');runtime=group('runtime')
        launcher=z.read(archive.stem+'/play.mjs')
        assert len(base)==101 and webhash(base)==W96 and webhash(runtime)==RUNTIME
    checks={}
    for k,receipt in [('candidate','build.json'),('reverse','reverse.json')]:
        place=work/k;root=place/'runner';files=inventory(place/'coach');web=inventory(root/'web')
        rec=j(place/'result.json')
        assert rec==j(here/receipt) and tree(files)==rec['source'] and webhash(web)==rec['web']==h(place/'manifest.json')
        assert h(root/'play.mjs')==rec['launcher'] and inventory(root/'runtime')==runtime
        assert j(root/'observed.json')==rec['observed']
        assert summary(inventory(src),files)==(info['merge'] if k=='candidate' else {})
        assert summary(normalize(base),normalize(web))==rec['contentDiff']
        assert all(web[f]==b for f,b in base.items() if f!='index.html' and not f.startswith('assets/'))
        if k=='reverse':assert files==inventory(src) and web==base and (root/'play.mjs').read_bytes()==launcher
        verified=subprocess.check_output(['node',root/'play.mjs','--verify'],text=True,env=env(private)).strip()
        assert verified==rec['verified']
        checks[k]=dict(files=len(files),source=rec['source'],verified=verified,webBytes=rec['webBytes'],runtime=len(runtime))
    assert h(work/'delta.local.patch')==info['privatePatch']
    # Re-read closed test logs only. Each export must be byte-for-byte reproducible from its own capture.
    sessions={}
    with TemporaryDirectory(dir=private) as temp:
        out=Path(temp)
        for name in ('narrow','wide'):
            with contextlib.redirect_stdout(io.StringIO()):verify_web(private/name,private/'drivers',c53,out)
            for suffix in ('.json','.tsv'):
                assert (out/(name+suffix)).read_bytes()==(here/(name+suffix)).read_bytes()
            s=j(out/(name+'.json'))
            sessions[name]=dict(digest=h(out/(name+'.json')),frames=s['metrics']['frames'],framesDigest=s['framesSHA'],
                solves=s['metrics']['solves'],gaps=s['metrics']['gaps'],legacy=s['closedProfile']['originals'],
                denied=len(s['negativeChecks']),images=len(s['metrics']['captures']))
    native=verify_native(original,work/'candidate',private/'native',extract)
    assert native==j(here/'native.json') and native['web']==CANDIDATE
    session=j(private/'native/complete.local.json')
    events={e['s']:e for e in session['events']}
    assert events['east-end']['noExit'] and events['east-end']['locked']
    assert events['ordinary-reload']['reopened'] and events['ordinary-reload']['error']<.01 and events['ordinary-reload']['canStand']
    assert events['jump-landed']['backToGround']
    assert len(events)==len(session['events'])==34
    assert session['reads']['low']==session['reads']['high']==106 and not session['reads']['firstFallback']
    phaseTicks=[[a[0],*a[3:]] for a in session['reads']['changes']]
    stages={label:j(here/(label+'-readback.json')) for label in ['stage1','stage2']}
    assert stages['stage1']['commit']==stages['stage2']['base'] and all(x['branchHeadIdentical'] for x in stages.values())
    def blob(p):
        b=p.read_bytes();return sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
    for phase in stages.values():
        for path,digest in phase['bytesAndBlobs']:
            name=Path(path).name
            if name not in ('DEVELOPMENT_PROGRESS.md','README.zh-CN.md','REPLAY.zh-CN.md','SHA256SUMS'):
                assert blob(here/name)==digest,name
    return dict(status='PASS_PRIVATE_INPUT_AND_OUTPUT_RECHECK',originalZip=ZIP96,sourceLineagesRechecked=[849,849,849,853],
            builds=checks,retainedModel=MODEL,originalCrcMembers=123,staticEqual=70,webSessions=sessions,
            nativeDigest=h(here/'native.json'),nativeSteps=native['steps'],nativeLegacy=native['legacyEveryStep'],
            nativeMarkers={k:v['tick'] for k,v in events.items()},nativePhases=phaseTicks,
            stationChecks={'eastExitBlocked':True,'restoredAtExit':True,'reloadHorizontalErrorM':events['ordinary-reload']['error'],
                 'canStand':True,'postJumpStanding':True},nativeRejections=len(native['mutationsRejected']),
            rawReportsRecomputed=True,productionWeb='Silver Foothills only',ridge='Native only',physicalGPU='NOT MEASURED',package='NO NEW DISTRIBUTION')
expectedExtractor='c9afa4a4ab0430baa371d02bc5cc76811ce1710296f863dbdb2c1ea9992c0cf3'
if __name__=='__main__':print(json.dumps(run(*(Path(k).resolve() for k in sys.argv[1:])),indent=2))

