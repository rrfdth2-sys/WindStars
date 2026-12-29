"""Create an isolated source delta from the exact Four installation. Never writes the game."""
from pathlib import Path
import difflib,hashlib,json,sys
assert __debug__
D=Path(__file__).resolve().parent
A=Path(sys.argv[1]).resolve()
Z=Path(sys.argv[2]).resolve()
assert Z!=A and A not in Z.parents
def sha(s):return hashlib.sha256(s.encode()).hexdigest()
mods=json.loads((D/'changes.json').read_bytes())
new='src/cartography/bore-shell128.ts'
assert not (A/new).exists()
before={f:(A/f).read_text()for f,_,_ in mods}
assert {f:sha(s)for f,s in before.items()}=={
 'src/cartography/m02-return-shared-mesh.ts':'9b48d6c53aa5f04910771e490c2c3e567be75f0d03fd4ac2b2fc4ddbcee1d4e8',
 'src/cartography/m02-return-unified-closed.ts':'308217a8ac2857623f5c7e6caf79caa2aac6cdd8d5c11a16ca046f5706832df8'}
after=before.copy()
for f,a,b in mods:
 assert after[f].count(a)==1
 after[f]=after[f].replace(a,b)
back=after.copy()
for f,a,b in reversed(mods):
 assert back[f].count(b)==1
 back[f]=back[f].replace(b,a)
assert before==back
after[new]=(D/'bore-shell128.ts').read_text()
delta=''
for f,s in after.items():
 delta+=f'diff --git a/{f} b/{f}\n'
 if f==new:delta+='new file mode 100644\n'
 delta+=''.join(difflib.unified_diff(before.get(f,'').splitlines(True),s.splitlines(True),
   '/dev/null'if f==new else 'a/'+f,'b/'+f,n=2))
report={f:dict(before=sha(before[f])if f in before else None,applied=sha(s),
               reversed=sha(back[f])if f in back else None)for f,s in after.items()}
for k,s in [('candidate.patch',delta),('reversal.json',json.dumps(report,indent=2)+'\n')]:
 with (Z/k).open('x')as t:t.write(s)
print('verified reversible in-memory delta',sha(delta))
