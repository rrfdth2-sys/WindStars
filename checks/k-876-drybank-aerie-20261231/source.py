"""Read sealed production inputs and the archived source without extracting or running gameplay.
python3 -B source.py DRYBANK_ZIP
"""
import io,zipfile,subprocess,os,sys,hashlib,json,tempfile,re,math
from pathlib import Path
assert __debug__
os.umask(0o077)
here=Path(__file__).resolve().parent
root='34267cc88a3c14bd32276e876be7d350b503556814c215638df50d0540e6d145'
web='574e2a40605c3647f4a923c9104b78c85f83a2d3c0a764126ae6c4fca6fe28ee'
prior='9040000a2119be6af4e44487781c897398890d60aab8d9d20800bdeac1a523b3'
oldweb='df1be56ee50f45b8656c6f781482c472be0a85fb7af144b202ec68acb158e72e'
digest='45ecc5a4fc16d823e3a4f71c67a9f10356fd06cd56e97d6656484553a489b7ef'
port='windstars.base.network.constellation-1'
sha=lambda b:hashlib.sha256(b).hexdigest()
read=lambda p:json.loads(p.read_bytes())
key=lambda s:sha(s.encode())
def hashfile(p):
 with p.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
def tree(x):
 d=hashlib.sha256()
 for k,v in sorted(x.items()):d.update(k.encode()+b'\0'+v+b'\0')
 return d.hexdigest()
def manifest(x):
 return sha(json.dumps([dict(name=k,bytes=len(v),sha256=sha(v))for k,v in sorted(x.items())],ensure_ascii=False,separators=(',',':')).encode())
def inspect(p):
 assert hashfile(p)==digest
 with zipfile.ZipFile(p)as z:
  assert len(set(z.namelist()))==len(z.namelist())==129
  get=lambda k:z.read('WindStars-K876-DryBank-Private-20261231/'+k)
  inv=json.loads(get('Recovery/inventory.json'))
  assert inv['source']==root and inv['manifest']==web
  player={n:get(n)for n in inv['player']}
  assert len(player)==120 and all(sha(b)==inv['player'][n]for n,b in player.items())
  game={n[4:]:b for n,b in player.items() if n.startswith('web/')}
  fixed={n:b for n,b in game.items() if not n.startswith('assets/')and n!='index.html'}
  assert len(game)==101 and manifest(game)==web and len(fixed)==70
  assert manifest(fixed)=='b2997732e85a4262860b20f54244222073d1f97d52fcbb3eb4178c9ba604e091'
  with zipfile.ZipFile(io.BytesIO(get('Recovery/DryBank-Inputs.zip')))as a,zipfile.ZipFile(io.BytesIO(get('Recovery/Offline-Inputs.zip')))as b:
   src=lambda f:{k[16:]:f.read(k)for k in f.namelist() if k.startswith('candidate/coach/')}
   old,new=src(b),src(a)
   assert len(old)==len(new)==876 and old.keys()==new.keys() and tree(old)==prior and tree(new)==root
   assert [k for k in new if old[k]!=new[k]]==['src/perf-travel.ts']
   platform=b.read('base/node_modules/typescript/lib/typescript.js')
   assert sha(platform)=='3ae902c92cc44dace175c0e69e13a4b0899f6983c6121d76b9ab8dd5795e7675'
   prod=json.loads(a.read('expected/production.json'))
   assert prod['pins']==102 and prod['typecheck'] and prod['effective']==57 and prod['identicalAssets']==70
   assert sha(player['play.mjs'])==prod['isolatedLauncher']=='24ac29280b68077f01d4e621daecaa17e1d00527f40514b65349ecbab313cb50'
 common='src/preview/m04-tour/'
 modules={x:common+x+'.ts'for x in ('roost','windward','cascade','aerie','brook','tea')}
 modules.update(save='src/core/save.ts',world='src/world/world.ts',hooks='tools/m04-69.mjs',way='src/exploration/wayfinding.ts',entry='src/main.ts')
 units={k:new[v].decode() for k,v in modules.items()}
 pinned={m:sha(new[v])for m,v in modules.items()}
 for name in ('roost','windward','cascade','aerie','brook'):
  for suff in ('.ts','-art.ts','-forge.json'):
   f=common+name+suff
   assert f in new and sha(new[f]) in units['hooks']
 assert 'if (array.includes(id)) return false;' in units['save']
 assert 'JSON.stringify({ target: this.target?.id ?? null, signs: this.signs })' in units['way']
 assert 'windstars.u01-g-copy-v2.wayfinding.1' in units['way']
 assert 'wayfinding.select();stopTracking();' in units['entry']
 with tempfile.TemporaryDirectory(prefix='ws-journal-source-') as d:
  env=dict(PATH=os.environ['PATH'],HOME=d,TMPDIR=d,LANG='C.UTF-8')
  ts=Path(d)/'typescript.cjs';ts.write_bytes(platform)
  data=json.loads(subprocess.check_output(['node',here/'closures.mjs',ts],input=json.dumps(units).encode(),env=env,cwd=d))
 assert len(data['journal'])==5
 for name,q in data['journal'].items():
  chunks=[k for k,v in game.items() if k.endswith('.js') and all(q[f].encode() in v for f in ('stamp','start','again','cancel'))]
  assert len(chunks)==1,(name,chunks)
  q['webChunk']=chunks[0];q['chunkSHA256']=sha(game[chunks[0]])
 assert hashfile(p)==digest
 data.update(zip=digest,source=root,web=web,oldSource=prior,oldWeb=oldweb,files=876,onlySourceChange='src/perf-travel.ts',launchFiles=120,
  gameFiles=101,public=len(fixed),publicManifest=manifest(fixed),sha256SourceFiles=pinned,protectedModules=15,launch=sha(player['play.mjs']),
  effective=57,sourcePins=102,typesFromArchive=sha(platform),guidePrefKeyHash=key('windstars.u01-g-copy-v2.wayfinding.1'),
  visitID=port,visitHash16=key(port)[:16],noRuntimeMutations=True)
 return data
if __name__=='__main__':
 assert len(sys.argv)==2
 print(json.dumps(inspect(Path(sys.argv[1])),sort_keys=True,indent=1,ensure_ascii=False))
