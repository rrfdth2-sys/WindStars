"""Check the tiny private delta against the exact separately held DryBank ZIP, without building or writing into the original."""
from pathlib import Path
import hashlib,io,json,zipfile,sys,subprocess,os
assert __debug__
os.umask(0o077)
here=Path(__file__).resolve().parent
base,out=[Path(v).resolve()for v in sys.argv[1:]]
assert not out.exists()
h=lambda b:hashlib.sha256(b).hexdigest()
b=json.loads((here/'build.json').read_bytes())
assert h(base.read_bytes())==b['archive']=='45ecc5a4fc16d823e3a4f71c67a9f10356fd06cd56e97d6656484553a489b7ef'
p='WindStars-K876-DryBank-Private-20261231/Recovery/DryBank-Inputs.zip'
with zipfile.ZipFile(base)as z,zipfile.ZipFile(io.BytesIO(z.read(p)))as src:
 prefix='candidate/coach/'
 a={k[len(prefix):]:src.read(k)for k in src.namelist()if k.startswith(prefix)}
assert len(a)==876
def source(rows):
 m=hashlib.sha256()
 for k,v in sorted(rows.items()):m.update(k.encode()+b'\0'+v+b'\0')
 return m.hexdigest()
assert source(a)==b['base']=='34267cc88a3c14bd32276e876be7d350b503556814c215638df50d0540e6d145'
delta=(here/'rise.patch').read_bytes()
pin=(here/'build-pin.patch').read_bytes()
assert h(delta)==b['patch']=='e19223730ce5b10f2b515ea543ba067944334642dd8649f32588028903ab6eee'
assert h(pin)==b['pinPatch']=='1a4caf9c8ed2339ebc78c3bb52984b2f3420a34ea6e7a1306f66bb6d3ac1f7b0'
out.mkdir()
keys=['src/main.ts','tools/m04-69.mjs']
for k in keys:
 f=out/k;f.parent.mkdir();f.write_bytes(a[k])
def apply(*args,ok=True):
 x=subprocess.run(['git','apply','--no-index','--whitespace=error',*args,'-'],input=delta+pin,cwd=out,capture_output=True)
 assert (not x.returncode)==ok
def tree():return a|{k:(out/k).read_bytes() for k in keys}
apply('--check');apply()
recovered=tree()
assert source(recovered)==b['source']=='b3086ab6c10fe5ea023a94eb9ebd0266036d624c38b033d17b0dcc24f81594dc'
assert recovered[keys[1]]==a[keys[1]].replace(h(a[keys[0]]).encode(),h(recovered[keys[0]]).encode())
apply('--check',ok=False);apply('-R','--check');apply('-R')
assert tree()==a
print(json.dumps(dict(before=source(a),after=source(recovered),undo=source(tree()),entries=len(a),duplicateRejected=True,onlyBuildPin=True),indent=1))
