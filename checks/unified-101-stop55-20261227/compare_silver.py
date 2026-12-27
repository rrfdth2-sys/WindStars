"""Verify 5063 steps against both B1 and 101. Pin both src/main.ts versions, leaving every row check intact."""
from north import *
def compare(work,ref,game,a,x):
    verify(game)
    script=pin(work/'silver.py','5791fddbf52ddb94c186ccda9ee4f86b17f14e24df3a459cd0dc58f3669bb5bf').decode()
    check="""assert u['main']==h(game.parent/'reverse/coach/src/main.ts')=='f00620bc84832c8274f7cbc38c85ebf0d11499a0c336833b38d3a0db1eec1607'
    assert s['main']==h(game/'coach/src/main.ts')=='95f0230173cc990f558b3af24f7fdd143d7f13860d090be018577afee9b47d89'
    expected=u|dict(main=s['main'])
    assert all(s[k]==expected[k] for k in s if k not in ('inputs','audit','pins'))"""
    code=sub(script,"assert all(s[k]==u[k] for k in s if k not in ('inputs','audit','pins'))",check)
    driver={}
    exec(compile(code,'private-silver-check','exec'),driver)
    result=driver['verify'](ref,game,work/'silver',x)
    prev=a/'private/native';old=j(a/'checks/unified-96-speed53-20261227/native.json')
    assert old['source']==BASE and old['web']==WEB and old['steps']==5063
    assert h(prev/'complete.local.json')=='1251a3105efd8cdaaf343d392a126ded43e507cae89f43244fc556e9d105c81e'
    old_hash,base=driver['rows'](prev)
    new_hash,actual=driver['rows'](work/'silver')
    assert old_hash==old['raw'] and new_hash==result['raw']
    driver['validate'](actual,base)
    assert old['stableRowsDigest']==result['stableRowsDigest']
    for k in ('clicks','inputCount','motion','coach','trips','walkingSteps','support','integrity','legacyEveryStep','finalGround','stepProbes'):
        assert result[k]==old[k],k
    result['crossCheck']=dict(source101=BASE,web101=WEB,raw101=old_hash,baseMain=h(a/'private/merge/candidate/coach/src/main.ts'),
        candidateMain=h(game/'coach/src/main.ts'),adapter=h(work/'silver.py'),checker=sha(code.encode()),sameStepsExceptTimeVs101=len(actual),
        wholeSummaryChange='Main module digest pinned separately. Source identity, web inputs, driver proof and run timing are per build.')
    print(json.dumps(result,indent=2))
if __name__=='__main__':compare(*(Path(v).resolve() for v in sys.argv[1:]))
