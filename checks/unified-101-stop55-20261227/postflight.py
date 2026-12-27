"""Re-derive reports from the closed local runs, then check the isolated archive. Does not launch the game."""
from pack import *
from check_private import check
def run(p,logs,a,b,v,c53,m52,b1,extract,old):
    game=p/'merge/candidate';drivers=p/'drivers';repro=p/'repro/candidate';baseline=a/'private/merge/candidate'
    assert verify(game)==verify(repro)==j(here/'build.json')
    assert h(old)==ZIP96 and tree(inventory(baseline/'coach'))==BASE and webhash(inventory(baseline/'runner/web'))==WEB
    assert inventory(game/'coach')==inventory(repro/'coach') and inventory(game/'runner')==inventory(repro/'runner')
    back=p/'merge/reverse'
    assert inventory(back/'coach')==inventory(baseline/'coach') and inventory(back/'runner')==inventory(baseline/'runner')
    assert h(p/'merge/delta.local.patch')==h(p/'repro/delta.local.patch')==j(here/'source.json')['delta']
    assert {k:sha(data) for k,data in inventory(drivers).items()}==j(here/'drivers.json')
    assert h(p/'regression.json')==h(here/'regression.json')==h(a/'checks/unified-96-speed53-20261227/regression.json')
    assert h(p/'predicates.json')==h(here/'predicates.json') and h(p/'gates.json')==h(here/'gates.json')
    def py(script,*args):
        return subprocess.check_output([sys.executable,'-B',script,*args],timeout=140)
    compared={};guards={}
    with TemporaryDirectory(dir=p,prefix='postflight-') as tmp:
        temp=Path(tmp)
        for k in ['build.json','reverse.json','source.json','moving.json','drivers.json']:
            put(temp/k,(here/k).read_bytes())
        py(here/'export_north.py',p,b,temp)
        py(here/'export_touch.py','tools',v,temp)
        py(here/'export_touch.py','export',p,v,m52/'walk',logs/'touch-guard.log',temp)
        py(drivers/'audit_web.py',p/'wide',drivers,c53,temp)
        put(temp/'silver.json',py(here/'compare_silver.py',p,b1,game,a,extract))
        def node(script):return subprocess.check_output(['node',temp/script])
        put(temp/'touch-check.json',node('verify-touch.mjs'))
        assert node('negative-touch.mjs')==(logs/'negative-touch.log').read_bytes()
        put(temp/'rim.json',py(temp/'rim.py'))
        for k,val in sorted(inventory(temp).items()):
            if k in ['build.json','reverse.json','source.json','moving.json','drivers.json']:continue
            assert val==(here/k).read_bytes(),k
            compared[k]=sha(val)
    for case,script in [('touch','again.mjs'),('wide','web.mjs')]:
        lines=[json.loads(q) for q in (logs/(case+'-guard.log')).read_text().splitlines() if q.startswith('{')]
        assert lines[0]['driver']==h(drivers/script) and lines[1]['state']=='idle-start' and lines[1]['markers']==0
        assert lines[-1]['state']=='closed' and lines[-1]['status']==0
        guards[case]=dict(driver=lines[0]['driver'],start=lines[1]['unix'],closed=lines[-1]['unix'],status=0)
    assert guards['touch']['closed']<guards['wide']['start']
    rec=j(here/'zip-receipt.json')
    assert check(p/'package'/rec['archive'])==rec['sha256']
    assert h(old)==ZIP96 and h(game/'runner/play.mjs')==LAUNCHER
    return dict(status='PASS',source=SRC,web=NEW,launcher=LAUNCHER,reverseSource=BASE,reverseWeb=WEB,original96=ZIP96,
         rebuiltSame=True,reducedAgain=compared,guards=guards,controllerIdenticalTo101=h(p/'regression.json'),
         bundle=rec['sha256'],scope='Prior closed runs only. No repeated route or new browser sample.')
if __name__=='__main__':print(json.dumps(run(*(Path(x).resolve() for x in sys.argv[1:])),indent=2))
