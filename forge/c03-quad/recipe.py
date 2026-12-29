"""Derive all four inputs from pinned clean Four D. No writes to the donor."""
from pathlib import Path
from hashlib import sha256
import argparse
import difflib
import importlib.util
import json
import shutil
import tempfile

if not __debug__:
    raise RuntimeError('Run without -O')

ROOT=Path(__file__).resolve().parents[2]
def sha(b): return sha256(b).hexdigest()
base_path=ROOT/'forge/c03-combo/recipe.py'
assert sha(base_path.read_bytes())=='2d3f065884717c877b4beb47e6bad88ac106b3862f3ad73fa97169cbc5425e4f'
spec=importlib.util.spec_from_file_location('three_inputs',base_path)
base=importlib.util.module_from_spec(spec)
spec.loader.exec_module(base)
M,G,P='src/main.ts',base.GAME,base.PROOF
paths=(M,G,P)
flags={**{k:v[0] for k,v in base.PATCHES.items()},8:'TapAim'}
names={'Cue':'cue','Corner2':'corner2','WallJump':'wall-jump','TapAim':'tap-aim'}
def diff(a,b):
    return ''.join(''.join(difflib.unified_diff(a[k].decode().splitlines(True),b[k].decode().splitlines(True),
                    'a/'+k,'b/'+k,n=1)) for k in paths).encode()

def derive(clean):
    assert base.digest(clean)==base.SOURCE
    pins=base.check_pins(clean)
    assert pins[G]==base.ORIGINAL and pins[M]=='95f0230173cc990f558b3af24f7fdd143d7f13860d090be018577afee9b47d89'
    old=json.loads((ROOT/'checks/c03-combo-20261229/source.json').read_bytes())['versions']
    raw,mods={},{}
    for flag,(_,link,expected,_) in base.PATCHES.items():
        raw[flag]=(ROOT/link).read_bytes()
        assert sha(raw[flag])==expected
        mods[flag]=base.edits(raw[flag],clean[G].decode().splitlines(True))
    raw[8]=(ROOT/'forge/c03-longframe/TapAim.patch').read_bytes()
    assert sha(raw[8])=='6156632da1daa0205ac38e5668f0db414022c72ebd588a54d36cdfed07903f5e'
    marker=b'--- a/src/game.ts\n'
    assert raw[8].count(marker)==1
    a,b=raw[8].split(marker)
    aiming=base.edits(marker+b,clean[G].decode().splitlines(True))
    controls=base.edits(a,clean[M].decode().splitlines(True))
    # Changes are indexed on D. Never use offsets in a previously modified file.
    assert [(lo+1,hi) for lo,hi,_ in aiming]==[(773,773),(818,818),(830,830)]
    assert len(controls)==8
    for lo,hi,_ in aiming:
        for edits in mods.values():
            assert all(stop<=lo or start>=hi for start,stop,_ in edits)
    main=clean[M].decode().splitlines(True)
    for lo,hi,new in sorted(controls,reverse=True):
        main[lo:hi]=new
    main=''.join(main).encode()
    assert sha(main)=='48570c292624e977196f3fa72158295f4adf6c51ead722f1b31a8c1bb9b7d25e'
    # Reuse only the published Corner2 / WallJump resolution on D. Add the three
    # disjoint substitutions before assembly. The prior recipe never mutates D.
    variants={}
    summaries={}
    for mask in range(16):
        active=mask&7
        rules={k:(v[:] if active&k else []) for k,v in mods.items()}
        if mask&8:
            rules[1].extend(aiming)
        # The published recipe selects flag 1 to deliver its list. That list
        # contains Cue only if active, plus action-direction edits when selected.
        v=base.assemble(clean,rules,active|1)
        v[M]=main if mask&8 else clean[M]
        v[P]=v[P].replace(pins[M].encode(),sha(v[M]).encode())
        state={**clean,**v}
        after=base.check_pins(state)
        assert {k for k in pins if after[k]!=pins[k]}=={k for k in (G,M) if v[k]!=clean[k]}
        digest=base.digest(state)
        if mask<8:
            assert digest==old[str(mask)]['source']
        if mask==8:
            assert digest=='4b4d6c91aa8a58e07e40954b98c419afa43ede81d619cbd92213dd57706e30c1'
        if mask&8:
            # Independent second derivation. Replacing only these three
            # statements in the lower mask must give the same game module.
            other=variants[active][G].decode()
            for lo,hi,new in aiming:
                stmt=''.join(clean[G].decode().splitlines(True)[lo:hi])
                assert other.count(stmt)==1
                other=other.replace(stmt,''.join(new))
            assert other.encode()==v[G]
        variants[mask]=v
        summaries[mask]=dict(name='+'.join(label for k,label in flags.items() if mask&k) or 'D',source=digest,
                             game=sha(v[G]),main=sha(v[M]),proof=sha(v[P]))
    assert diff(variants[0],variants[8])==raw[8]
    assert sha(diff(variants[0],variants[7]))=='2d9d4b3ca687baaeb3e12f9340694ce45afe61f16dab25574fb440f06c993d86'
    return variants,summaries,raw

def validate(out,variants,raw):
    count=0
    with tempfile.TemporaryDirectory(dir=out) as tmp:
        work=Path(tmp)
        def put(v):
            for k in paths:
                p=work/k
                p.parent.mkdir(exist_ok=True,parents=True)
                p.write_bytes(variants[v][k])
        def expect(v):
            assert all((work/k).read_bytes()==variants[v][k] for k in paths)
        put(0)
        for key,patch in raw.items():
            base.apply(work,patch)
            expect(key)
            base.apply(work,patch,'--reverse')
            expect(0)
        for mask in range(16):
            for flag in flags:
                if mask&flag: continue
                put(mask)
                pair=mask|flag
                patch=diff(variants[mask],variants[pair])
                base.apply(work,patch)
                expect(pair)
                base.apply(work,patch,'--reverse')
                expect(mask)
                count+=2
        assert count==64
    return count

def main():
    ap=argparse.ArgumentParser()
    ap.add_argument('clean',type=Path)
    ap.add_argument('out',type=Path)
    ap.add_argument('--stage',action='store_true')
    args=ap.parse_args()
    d,out=args.clean.resolve(),args.out.resolve()
    assert not out.exists() and d not in out.parents
    clean=base.inventory(d)
    variants,versions,raw=derive(clean)
    out.mkdir(mode=0o700)
    edges=validate(out,variants,raw)
    v=variants[15]
    patches={'quad.patch':diff(variants[0],v)}
    for flag,label in flags.items():
        patches['drop-'+names[label]+'.patch']=diff(v,variants[15^flag])
    for name,patch in patches.items():
        (out/name).write_bytes(patch)
    if args.stage:
        work=out/'coach'
        for k,body in clean.items():
            (work/k).parent.mkdir(parents=True,exist_ok=True)
            (work/k).write_bytes(body)
        patch=patches['quad.patch']
        base.apply(work,patch,'--check')
        base.apply(work,patch)
        assert base.inventory(work)=={**clean,**v}
        base.apply(work,patch,'--check',ok=False)
        for flag,label in flags.items():
            change=patches['drop-'+names[label]+'.patch']
            base.apply(work,change)
            assert base.inventory(work)=={**clean,**variants[15^flag]}
            base.apply(work,change,'--reverse')
            assert base.inventory(work)=={**clean,**v}
        base.apply(work,patch,'--reverse')
        assert base.inventory(work)==clean
        base.apply(work,patch)
        assert base.inventory(work)=={**clean,**v}
        (work/'node_modules').mkdir()
        for k in (d/'node_modules').iterdir():
            if not k.name.startswith('.'):
                (work/'node_modules'/k.name).symlink_to(k.resolve(),target_is_directory=True)
        shutil.copyfile(d.parent/'flags.json',out/'flags.json')
    assert base.inventory(d)==clean
    report=dict(variant='Quad',parent=base.SOURCE,source=versions[15]['source'],patch=sha(patches['quad.patch']),
                patches={k:sha(v) for k,v in patches.items()},inputHashes={k:sha(v) for k,v in raw.items()},
                changed={k:[sha(clean[k]),sha(v[k])] for k in paths},versions=versions,
                files=len(clean),unchanged=len(clean)-3,pins=83,directedEdges=edges,
                gameDLines=[773,818,830],stageVerified=args.stage)
    (out/'source.json').write_text(json.dumps(report,indent=2)+'\n')
    print(report['source'],report['patch'],versions[15]['game'],edges)

if __name__=='__main__': main()
