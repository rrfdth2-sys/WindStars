"""Keep R8-101 resource limits, use the extracted package directly and replace the station fixture with a clean start."""
from pack import *
def run_launch(t,game,other,old,folder,binary,dest):
    record=j(here/'zip-receipt.json')
    z=folder/record['archive']
    assert h(z)==record['sha256'] and h(folder/(z.name+'.sha256'))==record['sidecar']
    receipt,members=records(game,other,old)
    assert webhash(members)==record['inventory'] and receipt=={k:record[k] for k in receipt}
    script=pin(t/'run.py','2c625f6e63df1882d9041f2e3d5e01af0281713b6325c9e39fb5044a53d93965').decode()
    script=sub(script,"game/'runner/play.mjs'","game/'play.mjs'")
    script=sub(script,"assert h(walk/'checkpoint.local.json')==j(walk/'walk.json')['slot']",
       "assert game==walk and h(game/'web.manifest.json')=='"+NEW+"'")
    guard={'__name__':'package_only'}
    exec(compile(script,'offline-resource-guard','exec'),guard)
    with TemporaryDirectory(dir=folder,prefix='launch-') as temp:
        root=unpack(z,members,temp)
        assert inspect_launch(root)==record['verifiedBeforeAndAfterMutations']
        guard['launch'](here/'first-launch.mjs',root,root,binary,dest,'576')
        assert inventory(root)==members and h(z)==record['sha256']
        data=j(dest/'first.json')
        assert data['status']=='PASS' and data['fresh'] and not data['errors']
        for k,d in data['screens'].items():assert h(dest/(k+'.png'))==d
        audit=data|dict(driver=h(here/'first-launch.mjs'),archive=h(z),resourceGuard=sha(script.encode()),extractionUnchanged=True)
        save(here/'first-launch.json',audit)
if __name__=='__main__':run_launch(*(Path(s).resolve() for s in sys.argv[1:]))
