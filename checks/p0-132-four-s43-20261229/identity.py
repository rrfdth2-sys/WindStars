"""Read-only check of the private Four launcher, bundle and S43 construction."""
import hashlib,json,sys,subprocess,zipfile
from pathlib import Path
assert __debug__
BASE='63de75b59f15aaf1cebbc80daa60313360e010ab'
MANIFEST='c1c06468ed700c272cf44f0e40394842025030c29c1a4ad5dbe8eb8e4fd59e06'
BOOT='647b797d0bbc33dfe15cd4480c93fc97de7715c207150233fbe2c34b4179c749'
RUNTIME='a340a2adca614f8eaf04309fa599d2cf146e21f8521491d1a6d3117af4153a99'
MEMBERS='a77d72eb374630f67ea28bada2033cc24de24a02b37555234f5e91c3985d81df'
ZIP='57ea5f16fb6283ec742c7835789a96ab4fd03ee663e4c52723421d16511c5ec4'
SOURCE='701134f53f37cf41fa780dfdae29f68c993b82c45a9e05a4eceec47e783717ae'
SITE='assets/m02-loaded-field-preview-BLNexv9-.js'
FACTORY='assets/m02-s43-carrier-FSxQ4RXM.js'
HOOK='assets/p0-terrain59-BfYAN64I.js'
THREE='assets/three-C1JZm_Io.js'
PINS={SITE:'f7931df9335212c4c7011b6dd4bf80d9bef2baf84da92e6ce3ab3f4b57a04f9c',
      FACTORY:'de69b0e7f9e2c6a9e413029ed544f3c09431538dd2a909f1dea4cb2974a7e23e',
      HOOK:'5ea1e48dda8b7577bef755ba8ae9d9daeea30af6d9f41e9e50b870496ec172f4',
      THREE:'2791a2f8717234de7534e1269931adebdd13ce4291d9fabab661188d15176673'}
def sha(b):return hashlib.sha256(b).hexdigest()
def digest(p):return sha(p.read_bytes())
def pack(m):return json.dumps(m,ensure_ascii=False,separators=(',',':')).encode()
def listing(root):
    assert root.is_dir()and not root.is_symlink()
    rows=[]
    for p in sorted(root.rglob('*')):
        assert not p.is_symlink()
        if p.is_dir():continue
        assert p.is_file()
        rows.append(dict(name=p.relative_to(root).as_posix(),bytes=p.stat().st_size,sha256=digest(p)))
    return sorted(rows,key=lambda a:a['name'])
def validate_runner(p,manifest):
    rows=listing(p/'web')
    rt=listing(p/'runtime')
    assert len(rows)==101 and len(rt)==17 and sha(pack(rt))==RUNTIME and sha(pack(rows))==manifest
    boot=p/'play.mjs'
    assert not boot.is_symlink()and sha(boot.read_bytes().replace(manifest.encode(),MANIFEST.encode()))==BOOT
    check=subprocess.check_output(['node',str(boot),'--verify'],text=True).strip()
    assert check=='OK 101 '+manifest
    return rows
def original(p,archive=None):
    assert not p.is_symlink()and p.is_dir()
    members=p/'SHA256SUMS'
    assert not members.is_symlink()and digest(members)==MEMBERS
    names={k:h for h,k in (line.split('  ',1)for line in members.read_text().splitlines())}
    assert len(names)==126 and set(names)|{'SHA256SUMS'}==set(x['name']for x in listing(p))
    assert all(digest(p/k)==v for k,v in names.items())
    assert digest(p/'play.mjs')==BOOT and digest(p/'web.manifest.json')==MANIFEST
    receipt=json.loads((p/'web.receipt.json').read_bytes())
    assert receipt['sourceSHA256']==SOURCE and receipt['originalAssets']==70
    assert receipt['runtimeSHA256']==RUNTIME and receipt['entry']['candidateLauncher']==BOOT
    assert set(receipt['components'])=={'handoff','quay','prism','landing'}
    assert all(digest(p/'web'/k)==v for k,v in PINS.items())
    rows=validate_runner(p,MANIFEST)
    assert pack(rows)==(p/'web.manifest.json').read_bytes()
    assert sum(a['name'].startswith('assets/') and a['name'].endswith('.js') for a in rows)==29
    if archive:
        assert digest(archive)==ZIP and archive.stat().st_size==17924106
        with zipfile.ZipFile(archive)as z:
            assert len(z.namelist())==127==len(set(z.namelist()))
            for name in z.namelist():
                key=name.split('/',1)[1]
                assert key in names or key=='SHA256SUMS'
                assert z.read(name)==(p/key).read_bytes()
    site,factory,hook=[(p/'web'/n).read_text() for n in (SITE,FACTORY,HOOK)]
    def find(s,markers):
        assert all(s.count(k)==1 for k in markers)
        v=[s.index(k)for k in markers]
        assert v==sorted(v)
        return v
    offsets=dict(installation=find(site,['m02.return.foothill.s43.turnout','["stock",0','p2=c(y2','{engage:I}=D()']),
      creator=find(factory,['new Ae(V,Q(v))','E.add(B),B}','function H(a,M,w,v,y,B=a.span,d="tool")','r.mesh.position.copy(r.c.translation())','s.mesh.position.copy(s.c.translation())']),
      render=find(hook,['function ae(l,r,s)','v=[],y=J(r),M=l.render','for(const w of y)w.select','v.length=0;for(const R of g)','l.render===S&&(l.render=M)']))
    assert 'Z.color,void 0,y2.span,d+"."+U+"."+Z.y+"."+e2' in site
    assert 'const o=W(a,M,w,v,B),s=T.ColliderDesc.cuboid' in factory
    assert 'K,I,"carrier."+d' in factory and 'o,.028,"real-locking-pin"' in factory
    return dict(base=BASE,web=MANIFEST,launcher=BOOT,runtime=RUNTIME,memberIndex=MEMBERS,archive=ZIP if archive else None,
        checks=126,webFiles=101,runtimeFiles=17,reportedSource=SOURCE,sourceTreeRebuilt=False,code=PINS,offsets=offsets,
        components={k:v['commit']for k,v in receipt['components'].items()},node=subprocess.check_output(['node','-v'],text=True).strip())
if __name__=='__main__':print(json.dumps(original(*[Path(x).resolve()for x in sys.argv[1:]]),indent=2))
