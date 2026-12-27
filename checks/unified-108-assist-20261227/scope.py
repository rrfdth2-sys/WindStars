"""Use the exact 108 tree and original delivery hashes. Do not write to any of them."""
from integrate import *
folder=Path(__file__).resolve().parent
def scope(a,b,ui,p):
    original=b/'private/candidate';candidate=p/'candidate';reverse=p/'reverse'
    prev=b/'checks/unified-103-stop57-20261227'
    checks=json.loads(pin(prev/'scope.json','4c8af86f28713f3acc1ccf1f2d19b15deb88d3c1dda96ed8ff6301b9816d4d31'))
    old=j(prev/'build.json');new=j(folder/'build.json');back=j(folder/'reverse.json')
    assert old==j(original/'result.json') and new==j(candidate/'result.json') and back==j(reverse/'result.json')
    src=inventory(original/'coach');game=inventory(candidate/'coach');rev=inventory(reverse/'coach')
    assert len(src)==len(game)==854 and src==rev and tree(src)==old['source']==back['source']==new['baseSource']
    assert changed(src,game)==[RIDE,LOCK] and summary(src,game)==new['sourceDiff'] and tree(game)==new['source']
    assert len(checks['sameSource'])==35 and all(sha(game[k])==v for k,v in checks['sameSource'].items())
    dry='src/cartography/m02-dry-step.ts'
    assert sha(game[dry])==checks['previous57']['dryStep']==j(folder/'moving.json')['source']
    assert len(proof(game)[1]['files'])==73 and proof(src)[1]['flags']==proof(game)[1]['flags']
    assert src[LOCK].replace(sha(src[RIDE]).encode(),sha(game[RIDE]).encode())==game[LOCK]
    def segment(start,end):
        a=src[RIDE].index(start)
        part=src[RIDE][a:src[RIDE].index(end,a)]
        assert part in game[RIDE]
        return sha(part)
    same=dict(guards=segment(b'  const ground=import.meta.env.',b'  function beginStep('),
              exit=segment(b'    if(ground&&!stationAt()&&trip===',b'  key("auto").onclick='),
              transfer=segment(b'    }else if(crossing&&ground){',b'  function updateUI('),
              cruise=segment(b'  const autoMode=button(',b'  for(const [id,sign]'),
              manualCue=segment(b'    // These hints never',b'    if(ground&&crossing)output.textContent='))
    assert same['guards']==checks['unchangedSafety']['ready']
    delta=(folder/'assist.patch').read_bytes()
    assert sha(delta)==new['patch']==back['patch']
    adds=b'\n'.join(line for line in delta.splitlines() if line.startswith(b'+') and not line.startswith(b'+++'))
    for token in [b'beginStep(',b'.setTranslation(',b'game.p.',b'vehicle.step(',b'vehicle.input(',b'localStorage',b'stopControl.choose(',b'ground.advance(',b'.warp(',b'.setRotation(',b'phys.capsule.',b'o.save(',b'vehicle.at(']:
        assert token not in adds,token
    assert adds.count(b'ground.plan(')==1 and b'e.isTrusted' in adds and b'v.prev===v.s' in adds
    for root,flag in [(candidate,[]),(original,['--reverse'])]:
        check=subprocess.run(['git','apply','--no-index','--check',*flag,'-'],cwd=root/'coach',env=env(p),input=delta,stdout=subprocess.PIPE,stderr=subprocess.PIPE)
        assert check.returncode and b'patch does not apply' in check.stderr
    for dest,meta in [(candidate,new),(original,old),(reverse,back)]:
        runner=dest/'runner';web=inventory(runner/'web')
        assert len(web)==101 and h(dest/'manifest.json')==webhash(web)==meta['web']
        assert inventory(runner/'runtime')==inventory(original/'runner/runtime') and len(inventory(runner/'runtime'))==17
        assert h(runner/'play.mjs')==meta['launcher']
        assert subprocess.check_output(['node',runner/'play.mjs','--verify'],env=env(p),text=True).strip()==meta['verified']
    assert (reverse/'manifest.json').read_bytes()==(original/'manifest.json').read_bytes()
    assert inventory(reverse/'runner')==inventory(original/'runner')
    baseline=normalize(inventory(original/'runner/web'));web=normalize(inventory(candidate/'runner/web'))
    assert changed(baseline,web)==['assets/m02-dual-entry.js']
    tour=checks['tour'];tour_bytes=web['assets/index.js'][tour['offset']:tour['endExclusive']]
    assert sha(tour_bytes)==tour['sha256'] and all(x.encode() in tour_bytes for x in tour['labels'])
    assert h(ui/'private/readback/WindStars-R8-103-Unified-D-Web-Private.zip')==old['uiZip']
    prior=a/'private/merge/candidate';assert tree(inventory(prior/'coach'))==old['baseSource']
    assert webhash(inventory(prior/'runner/web'))==old['baseWeb']
    assert old['observed']==new['observed']==back['observed']
    result=dict(status='PASS',exact108=True,original108=old['source'],originalWeb108=old['web'],source=new['source'],web=new['web'],
        original103=old['baseSource'],originalWeb103=old['baseWeb'],deliveredZip=old['uiZip'],exactFilesReversed=854,
        identicalRuntime=17,exactWebReversed=101,verifiedLaunchers=3,wrongDirectionsRejected=2,lockUpdates=1,
        unchangedChecks=35,unchangedDryStep=sha(game[dry]),unchangedBlocks=same,tourHash=tour['sha256'],
        preservedModel=sha(web['liora.glb']),style53=sha(game['src/style.css']),style105=new['uiCSS'],
        observations=old['observed']['hooks'],unmodifiedGameSources=852,normalizedUnchangedWeb=100,addedTrackM=0)
    save(p/'scope.json',result);print(json.dumps(result,indent=2))
if __name__=='__main__':scope(*(Path(x).resolve() for x in sys.argv[1:]))
