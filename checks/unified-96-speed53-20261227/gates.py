"""Validate the real private builder gates and compare config, storage and fixed files."""
from derive import *
def run(work,m52,c52):
    on=work/'candidate';reverse=work/'reverse';code=on/'coach'
    a,b=[inventory(k/'coach') for k in [reverse,on]]
    assert tree(a)==S96 and tree(b)==SOURCE
    original,compiled=[j(k/'result.json') for k in [reverse,on]]
    assert original['web']==W96 and compiled['web']==CANDIDATE
    assert compiled['observed']['effective']==original['observed']['effective']|{'VITE_'+KEY:'1'}
    frozen=['src/main.ts','src/physics.ts','src/controls.ts','src/render.ts','src/core/save.ts','src/core/u01-v2-copy.ts',
        'src/cartography/m02-dual-entry.ts','src/cartography/m02-transfer-native-fixture.ts',
        'src/cartography/m02-coach-service.local.ts','src/cartography/m02-s43-carrier.ts','src/cartography/rail-cart.ts',
        'src/cartography/rail-hold.ts','src/preview/m04-tour/guide.ts','src/preview/m04-tour/paths.ts','src/world/p0-motion83.ts',
        'src/world/p0-coach67.ts','src/world/local-index.ts','src/animation/actions.ts','src/animation/powerGrip.ts',
        'tools/m04-ab.mjs','vite.m02-world.config.ts']
    assert all(a[k]==b[k] for k in frozen)
    catch=[]
    for value,coach,android,reason in [('bad',True,False,'Invalid rider speed option'),
             ('1',False,False,'Private 69 Web only'),('1',True,True,'Private 69 Web only')]:
        sandbox=env(on)|{KEY:value}
        if coach:sandbox['VITE_WS_PRIVATE_M02_R8_COACH']='1'
        if android:sandbox['WS_ANDROID_RAIL_PREVIEW']='yard'
        dst=work/'unexpected-output'
        args=['node',TOOL,m52/'base/inputs/field-habitat-v1',work/'public/v01f/return-closed.json',work/'public/v01f/ridge-tide-site.json',
              m52/'base/inputs/flora.json',dst]
        p=subprocess.run(args,cwd=code,env=sandbox,capture_output=True)
        assert p.returncode and reason in p.stderr.decode() and not dst.exists()
        catch.append([value,coach,android,reason])
    lockEnv=env(on)|j(on/'flags.json')|dict(WS_M04_69='1',WS_M02_UNIFIED='1',
             WS_M02_DISTRICT_SHA256=h(m52/'base/inputs/field-habitat-v1/districts.json'),WS_U01_FLORA_SHA256=h(m52/'base/inputs/flora.json'),
             WS_M02_SHAFT_PIN=h(work/'public/v01f/ridge-tide-site.json'))
    call=['node','--input-type=module','-e','import {tour69} from "./tools/m04-69.mjs";tour69(process.env)']
    subprocess.run(call,cwd=code,env=lockEnv,check=True)
    fail=[]
    for key,value in [(KEY,None),(KEY,'0'),('VITE_WS_PRIVATE_P0_CABIN_85','0'),('VITE_WS_PRIVATE_P0_MOTION_83','0'),('VITE_WS_PRIVATE_UNREVIEWED','1')]:
        trial=lockEnv|{key:value}
        if not value:trial.pop(key)
        p=subprocess.run(call,cwd=code,env=trial,capture_output=True)
        assert p.returncode and 'AssertionError' in p.stderr.decode() and key in p.stderr.decode()
        fail.append([key,value])
    assert inventory(code)==b
    s=inventory(on/'runner/web');t=inventory(reverse/'runner/web')
    assert webhash(s)==CANDIDATE and webhash(t)==W96
    freq={k:len(normalize(s)[k])-len(normalize(t)[k]) for k in compiled['contentChanges']}
    assert freq=={'assets/index.css':1771,'assets/m02-dual-entry.js':2697}
    print(json.dumps(dict(status='PASS',reference=S96,candidate=SOURCE,unchanged={k:sha(a[k]) for k in frozen},
         changedBytes=freq,wrapperDenials=catch,buildLockDenials=fail,
         marks='Build gate and pinned files only. No live route or Android in this check.'),indent=2))
if __name__=='__main__':run(*(Path(s).resolve() for s in sys.argv[1:]))

