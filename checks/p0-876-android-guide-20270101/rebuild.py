"""Rebuild exactly one Android project SOURCE. No Gradle, signing, installing or desktop build."""
from bind import *
import bind,guide
import interfaces,guide_interfaces
def receipt(path,name):
    v=HERE/(name+'.json')
    assert path.read_bytes()==v.read_bytes(),name
def check(root,stage,archive,label,parent=None):
    r,proj=load(root)
    assert label in ('a04','a05')
    dest=stage/'handoff'
    items=r.by(dest/'AndroidProject')
    assert len(items)==107
    for file,key in [('source.json','source'),('mobile.json','mobile'),('handoff/android.json','android')]:
        receipt(stage/file,label+'-'+key)
    stamp=r.read(dest/'android.json')
    assert stamp['recorder']=='D876-'+label.upper()
    assert r.dig(items)==stamp['sha256Tree']and r.manifest(items)==stamp['sha256Manifest']
    web=r.by(dest/'AndroidProject/app/src/main/assets')
    assert r.manifest(web)==stamp['web'] and len(web)==101 and web==r.by(stage/'mobile/build/web')|r.by(root/'job/public')
    assert len(r.by(stage/'mobile/observer'))==4
    assert r.dig(r.by(stage/'job/brook/coach'))==stamp['source']
    assert fingerprint(archive)==JZIP
    if label=='a05':
        assert fingerprint(stage/'guide-mobile.patch')=='50320499fd775074ec1b92b645f899866a68981e807148084b463dce1e852af3'
        actual=r.read(stage/'proof.json')
        result=actual['proof']
        assert result['hit']and result['probe']==0 and result['poses']==guide.KNOWN_POSES
        old=r.read(HERE/'cached.json')['proof']
        assert {k:v for k,v in result.items()if k!='queryValidationMs'}=={k:v for k,v in old.items()if k!='queryValidationMs'}
    if parent:
        # The private supplement is a witness, not a substitute for verified input or compilation.
        tracked=r.by(parent/label/'project')
        assert len(tracked)==6 and tracked=={k:v for k,v in items.items()if not k.startswith(proj.FILES)}
        assert r.by(parent/label/'observer')==r.by(stage/'mobile/observer')
        for k in ['android.json','source.json','mobile.json']:
            assert (parent/label/k).read_bytes()==(dest/k if k=='android.json'else stage/k).read_bytes()
    return stamp
def main(args):
    if len(args)<2 or args[0]not in ('a04','a05'):raise SystemExit('rebuild.py a04|a05 DRYBANK A01 P1 DRIVE INTEGRATED NEW [API35 ECJ] or replace first four archives with --prepared PREPARED_ROOT')
    label=args[0]
    reuse=args[1]=='--prepared'
    paths=[Path(p).absolute()for p in args[2 if reuse else 1:]]
    if reuse:
        root,archive,out,*jars=paths
        load(root)
    else:
        dry,a01,p1,drive,archive,out,*jars=paths
        root=out/'base'
        for k,v in zip(ref.LOCK,[dry,a01,p1,drive]):ref.verify_input(k,v)
    assert len(jars)in (0,2) and fingerprint(archive)==JZIP
    assert not out.exists()and not out.is_symlink()and out.parent.is_dir()and not out.parent.is_symlink()
    assert not out.resolve().is_relative_to(HERE.resolve())
    assert shutil.disk_usage(out.parent).free>(130 if reuse else 600)*1024**2
    if reuse:assert not out.resolve().is_relative_to(root.resolve())
    out.mkdir()
    if not reuse:a.init(root,[dry,a01,p1,drive])
    stage=out/'candidate'
    witness=HERE.parent.parent/'inputs'
    if not witness.exists():witness=None
    if label=='a04':
        bind.run(root,archive,stage)
    else:
        if witness:
            table=witness/'guides/mobile.table'
            assert fingerprint(table)=='972f9c434801c386e51e83a4ccc2865b0a53284cbb7377ff296c938ff43e6153'
        else:
            guide.run(root,archive,out/'seed',None)
            table=out/'seed/mobile.table'
        guide.run(root,archive,stage,table)
    note=check(root,stage,archive,label,witness)
    if jars:
        tests=interfaces if label=='a04'else guide_interfaces
        tests.check(root,stage,stage/'handoff',out/'interfaces',*jars)
        if witness:assert load(root)[0].by(witness/label/'reader')==load(root)[0].by(out/'interfaces/reader')
    print(label,note['source'],note['sha256Tree'],'SOURCE_ONLY VERIFIED')
if __name__=='__main__':main(sys.argv[1:])
