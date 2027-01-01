"""VM fixture assembled from pinned production slices and the prior approved Android QA menu."""
from build import *
def edit(body,pairs):
 for before,after in pairs:
  assert body.count(before)==1,(before,body.count(before))
  body=body.replace(before,after)
 return body
def witness(path,name,fingerprint):
 assert h(path)==INPUTS[2][2]
 with zipfile.ZipFile(path)as z:
  b=z.read(INPUTS[2][0]+'/checks/p0-876-android-p1-trace-20270101/'+name)
 assert sha(b)==fingerprint
 return b.decode()
def menu(base,zipPath):
 m=load(base/'android.json')
 assert m['source']==SOURCE and m['entrySHA']=='221648900c099d87f2d744e1ef2709c19f53f819657a0df1edf014e115e31e7a'
 old=witness(zipPath,'save-menu.mjs','7d14abe7124fa5f59447cea9b3471de138f5a6e2c95fd286b491e7173937cb55')
 prefix=old[:old.index('const bad=fixture()')]
 prefix=edit(prefix,[
  ('assets/index-CM-Uu2cM.js',m['entry']),('cb70365d12a2bb8c5e959596f1511f0a4d9a8f391d3660bcacded28e8cbdc2e5',m['entrySHA']),
  ('const k3="wind-stars-v1"','const e3="wind-stars-v1"'),('const Fp={ox:','const ur={iron:'),
  ('const rw="windstars.m02-through."','const cw="windstars.m02-through."'),('const Jn=new km','const Jn=new Mm'),
  ('function da(','async function da('),
  ('const Y2=location.origin','const H2=location.origin'),('const ay="https:','const ry="https:'),
  ('dw(L6(localStorage,','hw(L6(localStorage,'),('t=l?.book??new ai(','t=l?.book??new D7('),
  ('manage:iy,decode:jp,slot:hn,back:M3,old:k3,prefix:cw,android:Y2','manage:ay,notes:er,slot:hn,back:u3,old:e3,prefix:dw,android:H2'),
  ('windstars.drybank876.trace2.', 'windstars.drybank877.trace6.'),('.drybank876-trace2','.drybank877-trace6'),
  ("const names=['windstars.drybank876.trace1.'","const names=['windstars.drybank876.trace5.','windstars.drybank876.trace4.','windstars.drybank876.trace3.','windstars.drybank876.trace2.','windstars.drybank876.trace1.'"),
  ('Only the exact A02','Only the exact A06')])
 return prefix
def blank_04(oldProject,archive):
 # A blank v2 envelope via A04's own menu. All storage and the receiving port are in memory.
 assert digest(tree(oldProject))=='e337dae25c95cc54b71539eef14d8b13ed6b2cd1b685007945087dadb2bc8e39'
 prefix=witness(archive,'save-menu.mjs','7d14abe7124fa5f59447cea9b3471de138f5a6e2c95fd286b491e7173937cb55').split('const bad=fixture()')[0]
 prefix=edit(prefix,[('assets/index-CM-Uu2cM.js','assets/index-tzeBknjz.js'),
 ('cb70365d12a2bb8c5e959596f1511f0a4d9a8f391d3660bcacded28e8cbdc2e5','8962c35cd08ecb9aec1f1b0b03dcbf26ae016047b6303bdcb0ea5f6e80b2d242'),
 ('const Fp={ox:','const Tp={ox:'),('const rw="windstars.m02-through."','const cw="windstars.m02-through."'),
 ('const Jn=new km','const Jn=new Mm'),('const ay="https:','const ry="https:'),('dw(L6(localStorage,','hw(L6(localStorage,'),
 ('manage:iy,decode:jp,slot:hn,back:M3,old:k3,prefix:cw,android:Y2','manage:ay,decode:Fp,slot:hn,back:M3,old:k3,prefix:dw,android:Y2'),
 ('windstars.drybank876.trace2.', 'windstars.drybank876.trace4.'),('.drybank876-trace2','.drybank876-trace4'),
 ('Only the exact A02','Only the exact A04')])
 return prefix+"""
const f=fixture(),book=f.begin()
f.send('windstars-export-v1');await f.fire('exportSave')
assert.equal(f.files.length,1)
assert(f.files[0].startsWith('save:')&&f.protectedValues()&&!book.data.visits.length)
const bytes=Buffer.from(f.files[0].slice(5),'base64')
assert.equal(bytes.toString(),await book.export());process.stdout.write(bytes)
"""
if __name__=='__main__':
 base,zipPath,old,oldProject,stage=map(Path,sys.argv[1:])
 assert not stage.exists() and stage.resolve()==stage
 assert old.is_file() and old.resolve()==old and h(old)=='c8babfa6363f5ac2ac3183551a1942b28aa9512bf9e63fe372a0412d3c1c47af'
 put(stage/'menu.mjs',menu(base,zipPath).encode()+(HERE/'menu-tail.mjs').read_bytes())
 put(stage/'previous.mjs',blank_04(oldProject,zipPath).encode())
 blank=run(stage,'node',stage/'previous.mjs',oldProject/ASSETS).stdout
 response=run(stage,'node',stage/'menu.mjs',base/'AndroidProject'/ASSETS,old,stdin=blank)
 print(response.stdout.decode(),end='')
