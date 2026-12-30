"""Reconstruct from the unmodified 437291b Mirror tree. No branch operations or asset writes."""
import difflib, json, os, subprocess, sys
from pathlib import Path
if not __debug__: raise RuntimeError('Assertions required')
os.umask(0o077)
T=Path(__file__).resolve().parent
ROOT=T.parents[1]
sys.path.insert(0,str(T.parent/'c03-mirror-nudge'))
from replay import sha, check, source, digest, MOBILE, MAIN
assert sha((T.parent/'c03-mirror-nudge/replay.py').read_bytes())=='e63b6592927d577c9fdcd7e6dcd3dddfe124495f9781a1ccb44e4c6d48f8594b'
src,dest=map(lambda p:Path(p).resolve(),sys.argv[1:3])
source(src,dest)
p=dest/'coach'
main='src/main.ts'
pin='tools/m04-69.mjs'
base=check(p)
assert digest(base)==MOBILE and sha(base[main])==MAIN
def apply(patch,*args,ok=True):
    proc=subprocess.run(['git','apply','--no-index','--whitespace=error',*args,patch],cwd=p,capture_output=True)
    assert (proc.returncode==0)==ok,proc.stderr[:150]
    return proc.stderr
def verify(obj):
    assert sorted(k for k in obj if obj[k]!=base[k])==[main,pin]
    assert base[pin].replace(MAIN.encode(),sha(obj[main]).encode())==obj[pin]
def edits(obj):
    lines=base[main].decode().splitlines(keepends=True)
    alt=obj[main].decode().splitlines(keepends=True)
    return {(a,b):alt[i:j] for code,a,b,i,j in difflib.SequenceMatcher(None,lines,alt,autojunk=False).get_opcodes() if code!='equal'}
def diff(name,start,result):
    data=''.join(''.join(difflib.unified_diff(start[k].decode().splitlines(keepends=True),
         result[k].decode().splitlines(keepends=True),fromfile='a/'+k,tofile='b/'+k,n=2)) for k in (main,pin))
    f=dest/(name+'.patch')
    f.write_text(data)
    return f
patches=[ROOT/'forge/c03-mirror-touch/dodge.patch',ROOT/'forge/c03-mirror-nudge/nudge.patch']
provenance=['cdbf71862b871d317a930a8564447bc178daccb5','171350ff95565aea9689d24f15426d5d536fb430']
hashes=[sha(f.read_bytes()) for f in patches]
assert hashes==['c89b96fd7860db96ad254a683c663be4da129a559ba907f9397613a76ac5ecbc',
                'fdffc8fcdd7e5e5ea14d82ba8771c037e0801452e242404426481c1f4554a296']
single=[]
for i,patch in enumerate(patches):
    apply(patch)
    one=check(p)
    verify(one)
    single.append(one)
    conflict=apply(patches[1-i],'--check',ok=False)
    assert main.encode() in conflict and pin.encode() in conflict
    apply(patch,'--reverse')
    assert check(p)==base
assert [digest(i) for i in single]==['adda7034a25558ae3ae66ee8b39e7616b1403cd40faf0f437217db250e72800f',
                                     '1a5d9a7dbb1d3d988073c14ef3bc84501efa01035350ab4fd3cc15a1f2709086']
d,n=map(edits,single)
assert len(d)==8 and len(n)==7 and d.keys()&n.keys()=={(865,865),(987,987),(992,993)}
changes=d|n
# Both reset and stick motion keep their respective cleanup. Share the owner
# test and centerStick() once on release. Preserve the original press edge.
for k in [(865,865),(987,987)]:changes[k]=d[k]+n[k]
k=(992,993)
assert d[k][0]==n[k][0] and d[k][-1]==n[k][-1] and len(d[k])==3
changes[k]=d[k][:-1]+n[k][1:]
# Before any fallback axes, the original queued dodge gets exclusive use.
k=(1023,1023)
assert changes[k][0]=='    if(nudge){\n'
changes[k]=['    // A queued dodge owns this gesture, even if it falls back to live input.\n',
            '    if(tap)forgetNudge();\n','    else if(nudge){\n']+changes[k][1:]
lines=base[main].decode().splitlines(keepends=True)
for (a,b),replacement in sorted(changes.items(),reverse=True):
    lines[a:b]=replacement
joint=base.copy()
joint[main]=''.join(lines).encode()
joint[pin]=base[pin].replace(MAIN.encode(),sha(joint[main]).encode())
verify(joint)
patch=diff('pair',base,joint)
if len(sys.argv)==4:assert patch.read_bytes()==Path(sys.argv[3]).read_bytes()
apply(patch,'--check')
apply(patch)
assert check(p)==joint
apply(patch,'--check',ok=False)
restore={}
for index,name in enumerate(['drop-nudge','drop-dodge']):
    f=diff(name,joint,single[index])
    apply(f)
    assert check(p)==single[index]
    apply(f,'--reverse')
    assert check(p)==joint
    restore[name]=dict(patch=sha(f.read_bytes()),source=digest(single[index]))
apply(patch,'--reverse')
assert check(p)==base==check(src/'coach')
apply(patch)
assert check(p)==joint
receipt=dict(parent=MOBILE,sources=provenance,patches=hashes,individual=list(map(digest,single)),
             conflictingDirectOrders=2,edits=[len(d),len(n)],sharedBaseLines=[866,988,993],
             changed=[main,pin],pinCount=87,mainBefore=MAIN,mainAfter=sha(joint[main]),
             files=len(base),source=digest(joint),patch=sha(patch.read_bytes()),rollback=digest(base),
             individualRestore=restore,duplicateRejected=True,verifiedReapply=True)
(dest/'delta.json').write_text(json.dumps(receipt,indent=2)+'\n')
print(receipt)
