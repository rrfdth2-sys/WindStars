"""Keep the 52 truth table and the exact 101/B1 path. Adapt identities and the additional define."""
from north import *
def run(t,c52,game,m52,b1,seed,temp):
    meta=verify(game)
    code=game/'coach';base=game.parent/'reverse/coach';work=game.parent
    old=inventory(base);changedFiles=inventory(code)
    assert tree(old)==BASE and tree(changedFiles)==SRC
    assert changed(old,changedFiles)==sorted(FILES+[DRY,LOCK])
    script=pin(c52/'predicates.mjs','c0b0fcd69de62d30bb3fb6c091c8ab15dec0de7bc79c21721c2c0f7b13dc47ef').decode()
    # The previous whole-file hash intentionally rejects every new overlay. Check both sides.
    assert h(base/RIDE)=='8b1f7e4df88c020b7166c9c3af9ae254a3ae014d855673188762ed1741bc498b'
    js=sub(script,h(base/RIDE),h(code/RIDE))
    put(temp/'predicates.mjs',js.encode())
    command=lambda script,d:json.loads(subprocess.check_output(['node',script,d],env=env(temp)))
    a=command(c52/'predicates.mjs',base.parent)
    b=command(temp/'predicates.mjs',game)
    assert b==a|{'hash':h(code/RIDE)} and b['status']=='PASS'
    save(temp/'predicates.json',b)
    lock=env(temp)|j(game/'flags.json')|dict(WS_M04_69='1',WS_M02_UNIFIED='1',
             WS_M02_DISTRICT_SHA256=h(m52/'base/inputs/field-habitat-v1/districts.json'),WS_U01_FLORA_SHA256=h(m52/'base/inputs/flora.json'),
             WS_M02_SHAFT_PIN=h(work/'public/v01f/ridge-tide-site.json'))
    call=['node','--input-type=module','-e','import {tour69} from "./tools/m04-69.mjs";tour69(process.env)']
    subprocess.run(call,cwd=code,env=lock,check=True)
    denied=[]
    for key,value in [(FLAG,None),(FLAG,'0'),(FLAG,'yes'),(KEY,None),(KEY,'0'),('VITE_WS_PRIVATE_P0_CABIN_85','0'),
                      ('VITE_WS_PRIVATE_P0_MOTION_83','0'),('VITE_WS_PRIVATE_UNREVIEWED','1'),('WS_ANDROID_RAIL_PREVIEW','yard')]:
        trial=lock|{key:value}
        if not value:trial.pop(key)
        p=subprocess.run(call,cwd=code,env=trial,capture_output=True)
        assert p.returncode and 'AssertionError' in p.stderr.decode() and key in p.stderr.decode(),(key,p.stderr[:180])
        denied.append([key,value])
    assert inventory(code)==changedFiles and inventory(base)==old
    save(temp/'gates.json',dict(status='PASS',lockRefused=denied,source=SRC,base=BASE,sameSpeedTruthTableExceptFileHash=True,
        minSourceChecks={'CSS':h(code/CSS),'speedChoice':h(code/CHOICE),'dry':h(code/DRY),'main':h(code/MAIN),'ride':h(code/RIDE)},
        originalPredicates=h(c52/'predicates.mjs'),adaptedPredicates=h(temp/'predicates.mjs')))
    native=pin(t/'native.py','00a553cc02642fc5be6f6ba01fc6b4ba4bdf80abe974340d02711f846b06bafb').decode()
    native=sub(native,'from derive import *','from derive import *\nSOURCE="'+SRC+'"\nCANDIDATE="'+NEW+'"')
    native=sub(native,'==37 and len(audit','==38 and len(audit')
    native=sub(native,"['effective'])==54","['effective'])==55")
    native=sub(native,"{'VITE_'+KEY:'1'}","{'VITE_'+KEY:'1','VITE_"+FLAG+"':'1'}")
    native=sub(native,"{KEY:'1'}","{KEY:'1','"+FLAG+"':'1'}")
    native=sub(native,"M02_UNIFIED_RIDER_SPEED: '1',","M02_UNIFIED_RIDER_SPEED: '1', M02_PRIVATE_DRY_GROUND: '1',")
    native=sub(native,'[TOOL,RIDE,CHOICE,CSS,LOCK]',repr([TOOL,RIDE,CHOICE,CSS,LOCK,CONFIG,MAIN,DRY]))
    put(temp/'silver.py',native.encode())
    assert h(seed)=='c64ae69d60628d943c991247f6f513e050419756c9abcebb6309933e3f856ed0'
    assert h(b1/'yard.mjs')=='0c7e3cf9d843d37bf99bd7296421ac3ef39a27a060c56e1323c90e921188ea83'
    sys.path.insert(0,str(temp));import silver
    files,pins=silver.prepare(b1,game)
    print('GATES',len(denied),'PREPARED',pins['driver'])
if __name__=='__main__':run(*(Path(s).resolve() for s in sys.argv[1:]))
