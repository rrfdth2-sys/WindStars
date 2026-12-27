"""Validate original 59/60/61 data, signs, startup, and the 108 common run on the joined source."""
from station import *
import evidence as e
from audit import launch_test
from closed import closed
import short_web,touch
e.candSource=result['source']
e.candWeb=result['web']
e.cand=cand
def station():
    check()
    audit=dict(drivers=j(P/'station-drivers.json'),full=e.native('full'),brake=e.native('brake'),
               leave=e.leave(),denials=e.denials())
    for mode in ['full','brake','leave','deny']:
        g=guard(P/mode)
        assert (g['source'],g['web'])==(result['source'],result['web'])
        ref=guard(here/mode)
        for k in ('changes','windows','remote','streams','saves','indexes','minActive','peakActive'):
            assert g[k]==ref[k],(mode,k)
        for k in {'full':['transfer.tsv','motion.tsv','counters.json'],'brake':['motion.tsv','counters.json'],
                  'leave':['train.local.json','poses.local.json'],'deny':[]}[mode]:
            assert h(P/mode/k)==h(here/mode/k)
    assert audit['full']['clicks'][0]['lockRays']==72
    audit['distanceM']=audit['full']['end']-audit['full']['origin']
    save(receipt/'station.json',audit)
    print(audit['distanceM'],audit['full']['clicks'],audit['leave']['haltAt'],flush=True)
def short(d,p):
    original=short_web.short(d,p)
    assert original=='15da7519a853ac1570999c293c17724b1aecef1a888a637854afa0916282f3e3'
    path=p/'drivers/touch.mjs'
    code=pin(path,original).decode()
    code=swap(code,"mode:d.m02StopMode,target:d.m02Target,call:active('call')",
      """mode:d.m02StopMode,target:d.m02Target,trialHidden:!!control('trial')&&control('trial').hidden&&control('trial').getClientRects().length===0,call:active('call')""")
    code=swap(code,"assert(q.good&&!q.block&&q.fixed","assert(q.trialHidden&&q.good&&!q.block&&q.fixed")
    code=swap(code,"report.status='PASS';persist()","report.trialHiddenFrames=frames.filter(q=>q.trialHidden).length;report.status='PASS';persist()")
    path.write_text(code)
    subprocess.run(['node','--check',path],check=True)
    return h(path)
def web():
    check()
    touch.prepare=short
    touch.launch(D,P,Path(os.environ['CHROME']).resolve())
    save(P/'closed.json',closed(O,P))
    e.web(receipt)
    q=j(receipt/'web.json')
    assert q['trialHiddenFrames']==q['frames'] and q['source']==result['source'] and q['web']==result['web']
    print(q['frames'],q['steps'],q['short'])
def reverse():
    check()
    rb=j(P/'reverse/result.json')
    assert rb['exactReverse'] and rb['sameRuntime']==120 and rb['unmodified']==854 and rb['tsc']
    assert rb['source']==meta['source'] and rb['web']==meta['web'] and rb['rawWeb']==meta['rawWeb']
    assert rb['observed']==meta['observed']==result['observed']==other['observed']
    assert rb['current120']==rb['baseline120']==result['baseline120']==meta['current120']
    assert runtime(base)==runtime(P/'reverse') and inventory(base/'coach')==inventory(P/'reverse/coach')
    saved={}
    for label,game in [('103',G/'private/merge/candidate'),('108',orig),('60',prior.base),('61',base),
                      ('110',donor),('join',cand),('back',P/'reverse')]:
        data=j(game/'result.json')
        assert tree(inventory(game/'coach'))==data['source'] and webhash(inventory(game/'runner/web'))==data['web']
        assert h(game/'runner/play.mjs')==data['launcher'] and webhash(inventory(game/'runner/runtime'))==RUNTIME
        assert subprocess.check_output(['node',game/'runner/play.mjs','--verify'],env=env(P)).decode().strip()=='OK 101 '+data['web']
        saved[label]=dict(source=data['source'],web=data['web'],all120=tree(runtime(game)))
    assert saved['61']==saved['back']
    negative=launch_test(base,P)
    src=inventory(cand/'coach');start=inventory(orig/'coach')
    stable=j(O/'checks/unified-103-stop57-20261227/scope.json')
    assert changed(start,src)==sorted(FILES+[LOCK])
    names=stable['sameSource']
    for k,v in names.items():
        assert sha(start[k])==v
        if k not in FILES:assert sha(src[k])==v
    contents=normalize(inventory(cand/'runner/web'))
    tour=stable['tour']
    data=contents['assets/index.js'][tour['offset']:tour['endExclusive']]
    # 59 changed identifier minification in this slice. Check the actual upstream
    # 108 bytes separately, plus the entire normalized entry on 60, 61 and join.
    reference=normalize(inventory(orig/'runner/web'))['assets/index.js'][tour['offset']:tour['endExclusive']]
    assert sha(reference)==tour['sha256'] and all(k.encode() in reference for k in tour['labels'])
    assert sha(data)=='2498a7d7d7a3e385bff1d8d3915d3751a7f19a54337eed26970213da147d3ff4'
    for g in [prior.base,base,P/'reverse']:
        assert contents['assets/index.js']==normalize(inventory(g/'runner/web'))['assets/index.js']
    assert all(k.encode() in data for k in tour['labels'])
    guides={k:v for k,v in names.items() if 'tour' in k}
    assert len(guides)==3 and all(sha(src[k])==v for k,v in guides.items())
    assert len(reference)==len(data) and all(x==y or (chr(x).isascii() and chr(y).isascii()) for x,y in zip(reference,data))
    assert sha(contents['liora.glb'])==MODEL
    assert (Y/'walk.css').read_bytes() in contents['index.html']
    assert sha(src['src/cartography/m02-dry-step.ts'])==stable['previous57']['dryStep']
    delta=(receipt/'join.patch').read_bytes()
    added=b'\n'.join(line for line in delta.splitlines() if line.startswith(b'+') and not line.startswith(b'+++'))
    for token in [b'beginStep(',b'.setTranslation(',b'game.p.',b'vehicle.step(',b'vehicle.input(',b'localStorage',b'stopControl.choose(',b'ground.advance(',b'.warp(',b'.setRotation(',b'phys.capsule.',b'o.save(',b'vehicle.at(']:
        assert token not in added
    assert added.count(b'ground.plan(')==1 and b'e.isTrusted' in added and b'v.prev===v.s' in added
    rr=dict(verified=saved,restoredSource=854,restoredWeb=101,restoredRuntime=120,unchangedDryStep=stable['previous57']['dryStep'],
            wrongDirectionRejected=rb['wrongDirectionsRefused'],negative=negative,style53=sha(src['src/style.css']),style105=result['uiCSS'],
            preservedModel=MODEL,tour108=tour['sha256'],tour=sha(data),entry60onward=sha(contents['assets/index.js']),tourSources=guides,flags=38,effective=55,hooks=result['observed']['hooks'],addedTrackM=0)
    save(receipt/'reversal.json',rr)
    print('restored',saved['back'],negative)
def silver():
    e.silver_run()
    q=e.silver_check()
    import silver
    assert silver.rows(P/'silver')[0]==silver.rows(here/'silver')[0]
    q['sameAs'].append(61)
    save(receipt/'silver.json',q)
    print(q)
if __name__=='__main__':
    for mode in sys.argv[1:]:{'station':station,'web':web,'reverse':reverse,'silver':silver}[mode]()
