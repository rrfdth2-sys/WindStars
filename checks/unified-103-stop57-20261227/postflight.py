"""Read the original archives, verify the reverse, and reject stale files in disposable copies. No launch."""
from build import *
from tempfile import TemporaryDirectory
def audit(a,b,c,d,z,p):
    m=a/'private/merge/candidate';new=p/'candidate';rev=p/'reverse'
    old=j(a/'checks/unified-101-stop55-20261227/zip-receipt.json')
    delivered=j(b/'checks/unified-103-entry-20261227/zip.json')
    css=pin(b/'checks/unified-103-entry-20261227/walk.css',j(root/'build.json')['uiCSS'])
    hud=b'    <style>'+css+b'</style>\n'
    before=a/'private/package'/old['archive'];after=b/'private/readback'/delivered['archive']
    assert h(z)==ZIP96==old['original96'] and h(before)==old['sha256']==delivered['receipt']['originalZip']
    assert h(after)==h(b/'private/delivery'/delivered['archive'])==UIZIP
    for archive,game in [(before,m),(after,rev)]:
        with ZipFile(archive) as f:
            assert len(f.namelist())==123 and not f.testzip()
            read=lambda k:f.read(archive.stem+'/'+k)
            for k in ['web','runtime']:
                tab=inventory(game/'runner'/k)
                assert len(tab)==(101 if k=='web' else 17)
                for name,raw in tab.items():assert raw==read(k+'/'+name)
            assert read('play.mjs')==(game/'runner/play.mjs').read_bytes()
            assert read('web.manifest.json')==(game/'manifest.json').read_bytes()
    orig=inventory(m/'coach');candidate=inventory(new/'coach')
    assert inventory(rev/'coach')==orig and tree(orig)==SRC and len(orig)==854
    assert tree(candidate)==j(root/'build.json')['source']
    from57=pin(c/'checks/m02-57-69/window.patch',j(root/'build.json')['patch'])
    delta=pin(p/'delta.local.patch',j(root/'build.json')['delta'])
    assert delta==from57+patch({LOCK:orig[LOCK]},{LOCK:candidate[LOCK]})
    for game,reverse in [(new,True),(rev,False)]:
        for inv in (False,True):
            test=subprocess.run(['git','apply','--no-index','--check',*(['-R'] if reverse!=inv else []),'-'],
              cwd=game/'coach',input=delta,capture_output=True,env=env(p))
            assert test.returncode==int(inv)
            if inv:assert b'patch does not apply' in test.stderr
    def verify(runner,expected):
        run=subprocess.run(['node',runner/'play.mjs','--verify'],capture_output=True,text=True,env=env(p))
        if expected:assert run.returncode==0 and run.stdout.strip()=='OK 101 '+expected and not run.stderr
        else:assert run.returncode!=0 and '游戏文件不完整或来自不同版本' in run.stderr
    current=inventory(new/'runner/web');back=inventory(rev/'runner/web')
    assert webhash(current)==j(root/'build.json')['web'] and webhash(back)==UIWEB
    key=lambda tab:next(k for k in tab if k.startswith('assets/m02-dual-entry-') and k.endswith('.js'))
    tests={'missing-delivered-CSS':('index.html',replace(current['index.html'],hud,b'')),
      'stale-103-rail-entry':(key(current),back[key(back)])}
    for name,(alter,alt) in tests.items():
        assert alt!=current[alter]
        with TemporaryDirectory(dir=p,prefix='isolated-check-') as tmp:
            test=Path(tmp)
            # Copies go only into this new short-lived directory. Do not edit originals or links.
            put(test/'play.mjs',(new/'runner/play.mjs').read_bytes())
            for k,v in current.items():put(test/'web'/k,alt if k==alter else v)
            for k,v in inventory(new/'runner/runtime').items():put(test/'runtime'/k,v)
            assert changed(inventory(test/'web'),current)==[alter]
            verify(test,None)
    for game,expected in [(new,webhash(current)),(m,WEB),(rev,UIWEB)]:verify(game/'runner',expected)
    assert inventory(m/'coach')==inventory(rev/'coach')==orig and inventory(new/'coach')==candidate
    assert inventory(new/'runner/web')==current and inventory(rev/'runner/web')==back
    touch=j(root/'touch.json');t=p/'touch'
    for path,k in [('web.json','rawRecords'),('frames.local.jsonl','privateFrames'),('events.local.jsonl','privateEvents')]:
        assert h(t/path)==touch['hashes'][k]
    assert all(h(t/(name+'.png'))==r['sha256'] for name,r in touch['images'].items())
    assert all(h(p/'export'/name)==h(root/name) for name in ['drivers.json','touch.json','labels.json','audit.json',*touch['frames']])
    hist=json.loads(pin(d/'checks/m02-56-69/touch.json','e5e2b70aaca37be163cf5217eca953006a90b799830190f9504288c65b3694bb'))
    survey=json.loads(pin(c/'checks/m02-57-69/survey.json','bf6715ca282b4db441d61c1537d807ac85db702d7c80495d4986ad8d271627d9'))
    assert hist['web']==survey['stats']['web'] and survey['status']=='SURVEY_ONLY'
    q=hist['events'][-1];assert q['name']=='adjacent-refused' and q['phase']=='ride' and q['train'][2]==0 and q['gear']==-1
    s=j(root/'audit.json')['station'];nearest=min(survey['stops'],key=lambda v:abs(v['s']-s))
    assert nearest['edge']=='m02.north-ring.feeder.4' and nearest['center']=='1,-3' and nearest['probes'][0]['clear']
    record=dict(status='PASS',original96=h(z),original103=h(before),withDeliveredCSS=h(after),
       archivedEntryFilesComparedPerVersion=120,sourceFilesReversed=len(orig),archiveRuntimeFiles=17,archiveWebFiles=101,
       exactSource=True,exactOriginalWeb=WEB,exactDeliveredWeb=UIWEB,windowHunks=from57.count(b'\n@@ '),lockHunks=delta[len(from57):].count(b'\n@@ '),
       rejectedWrongPatchDirections=2,rejectedDisposableCopies=list(tests),unmodifiedLaunchersVerified=3,
       rawFilesVerified=3,privateCaptureHashesVerified=len(touch['images']),observedHereM=s,
       old56RefusalM=q['train'][1],deltaTo56MM=abs(q['train'][1]-s)*1000,
       nearestSurveyM=nearest['s'],deltaToSurveyMM=abs(nearest['s']-s)*1000,
       note='Distances compare separate stops only. The only new exit authorization was the observed touch request. No second browser or new archive.')
    return record
if __name__=='__main__':
    result=audit(*(Path(v).resolve() for v in sys.argv[1:]))
    if (root/'postflight.json').exists():assert result==j(root/'postflight.json')
    print(json.dumps(result,indent=2))
