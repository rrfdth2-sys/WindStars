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
new='src/world/stable-hits128.ts'
assert not (A/new).exists()
before={f:(A/f).read_text()for f,_,_ in mods}
assert {f:sha(s)for f,s in before.items()}=={
 'src/physics.ts':'7beee52c5558f34252a57da25db0ddc16fcb5590850c75c1696ec313ec8fb89c',
 'src/cartography/m02-world-ride.ts':'cd88bfde96f255744019171462991b3a99f5e406fbd6786595fac4e801f709f3'}
after=before.copy()
for f,a,b in mods:
 assert after[f].count(a)==1
 after[f]=after[f].replace(a,b)
back=after.copy()
for f,a,b in reversed(mods):
 assert back[f].count(b)==1
 back[f]=back[f].replace(b,a)
assert before==back
after[new]=(D/'stable-hits128.ts').read_text()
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
