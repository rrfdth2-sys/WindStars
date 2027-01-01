from bind import *
from export import pack
from rebuild import check
h,root,archive=map(Path,sys.argv[1:])
r,pr=load(root)
items={}
for label,sub,logs in [('a04','a04','interfaces'),('a05','guide','test-guide')]:
    t=h/sub
    ident=check(root,t,archive,label)
    top='inputs/'+label+'/'
    for k,v in r.by(t/'handoff/AndroidProject').items():
        if not k.startswith(pr.FILES):items[top+'project/'+k]=v
    for n,src in [('observer',t/'mobile/observer'),('reader',h/logs/'reader')]:
        for k,v in r.by(src).items():items[top+n+'/'+k]=v
    for k in ['source.json','mobile.json','handoff/android.json']:items[top+Path(k).name]=(t/k).read_bytes()
for k,p in [('mobile.table','seed/mobile.table'),('guide-mobile.patch','guide/guide-mobile.patch'),('guide-seed.patch','seed/guide-seed.patch')]:items['inputs/guides/'+k]=(h/p).read_bytes()
for path,names in [(ref.HERE,'prepare.py validate.py read-trace.mjs save-menu.mjs compiled.mjs metric-tests.mjs preview.patch contract.json'),(PRE,'assemble.py fixture.mjs sha256.mjs reader.mjs terrain.patch directions.patch mounts.patch use.mjs fixed-mounts.d.mts lists.mjs'),(HERE,'bind.py guide.py interfaces.py guide_interfaces.py rebuild.py target.py a04-android.json a04-mobile.json a04-source.json a05-android.json a05-mobile.json a05-source.json cached.json')]:
    for k in names.split():items['checks/'+path.name+'/'+k]=(path/k).read_bytes()
items['README.zh-CN.md']=(HERE/'REPLAY.zh-CN.md').read_bytes()
items['inputs.json']=(json.dumps(ref.LOCK|{'Integrated':[88349438,JZIP]},indent=1)+'\n').encode()
items['SHA256SUMS']=''.join(sha(v)+'  '+k+'\n'for k,v in sorted(items.items())).encode()
name='WindStars-DryBank-Terrain-Android-Source-A04-A05'
package=pack(h/(name+'.zip'),{name+'/'+k:v for k,v in items.items()})
assert package['bytes']<200000
for key,sub in [('unsealed','seal'),('stamped','recheck')]:
    put(HERE/(sub+'.json'),(h/key/'target.json').read_bytes())
emit(HERE/'package.json',dict(package=package,patches={k:sha(v)for k,v in items.items()if k.startswith('inputs/guides')},projects=['a04','a05'],artifact='Small source supplement only. No SDK, game assets, player profile or APK.'))
print(package)
