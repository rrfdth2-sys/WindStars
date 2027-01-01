"""Read only: verify both installations, same five observation gates and original art. No UI claims."""
from pathlib import Path
import hashlib,json,sys
if not __debug__:raise SystemExit('enable assertions')
base,change=[Path(x).resolve() for x in sys.argv[1:]]
here=Path(__file__).resolve().parent
def digest(b):return hashlib.sha256(b).hexdigest()
def h(p):return digest(p.read_bytes())
def read(p):return json.loads(p.read_bytes())
def inspect(p,name):
 launcher=p/name
 files={f.relative_to(launcher).as_posix():h(f)for f in launcher.rglob('*')if f.is_file()}
 assert len(files)==121 and files==read(p/'files.json')
 assert sum(k.startswith('web/')for k in files)==101
 d=read(p/'build.json')
 assert files['web/'+d['index']]==d['indexSHA']
 code=(launcher/'web'/d['index']).read_text()
 src=p/'source/coach'
 g=hashlib.sha256()
 paths={f.relative_to(src).as_posix():f for f in src.rglob('*')if f.is_file() and f.relative_to(src).parts[0]!='node_modules'}
 for k,f in sorted(paths.items()):
  assert not f.is_symlink()
  g.update(k.encode()+b'\0'+f.read_bytes()+b'\0')
 assert g.hexdigest()==d['source']
 return files,d,code,src
old,a,oldJS,A=inspect(base,'WindStars-DryBank-Complete-Terrain-20270101')
new,b,newJS,B=inspect(change,'WindStars-Journal-Straight-20270101')
s=read(here/'source.json')
assert (a['source'],a['manifest'],b['source'])==(s['oldSource'],s['oldWeb'],s['source'])
assert b==read(here/'build.json') and read(change/'launcher.json')==read(here/'launcher.json')
for k,v in s['retained'].items(): assert h(A/k)==h(B/k)==v
for k in old:
 if k.startswith('runtime/') or k in ('Play-High.cmd','desktop-save.mjs','web/'+a['css']):assert old[k]==new[k]
art={v.relative_to(base/'public').as_posix():h(v)for v in (base/'public').rglob('*') if v.is_file()}
assert len(art)==70 and all(old['web/'+k]==new['web/'+k]==v for k,v in art.items())
pre='src/preview/m04-tour/'
note=(B/pre/'notes.ts').read_text()
tea=(B/pre/'tea.ts').read_text()
assert tea.count('note("')==5 and tea.count('fieldNotes(visits,save)')==1
assert 'book.data.visits,()=>{if(!canWrite||lens||!book.writable)return false;save();return book.writable}' in (B/'tools/m04-69.mjs').read_text()
prefix='windstars.base.journal.'
assert prefix not in oldJS and newJS.count(prefix)==1
assert '小记未确认保存' in newJS and '再访 · 'in newJS and '到访记录已满'in newJS
proof={}
for key,layer,name,start,again,stamped in [
 ('windward','L+1','风写在松梢','沿金环看偃松','重访风栖坡','recorded'),
 ('cascade','L-2','一滴过双檐','沿北壁寻露','再访双檐','stamped'),
 ('roost','L0','月耳菌上的夜哨','沿林径看双鸮','再看林鸮','seen'),
 ('aerie','L+2','云环逐隼','看金隼穿环','重访云环','stamped'),
 ('brook','L0','芦汀见鹿','去溪边观鹿','重访芦汀','recorded')]:
 f=pre+key+'.ts'
 x,y=(A/f).read_text(),(B/f).read_text()
 dataset='m04'+key.title()
 assert oldJS.count(dataset)==newJS.count(dataset)==1
 assert all(w in m for w in [name,start,again,'已收录 · ']for m in (oldJS,newJS))
 assert all(w in m for w in [dataset,start,again,layer]for m in (x,y))
 assert '已收录 · '+name in x and stamped+'=false'in x
 assert key+':"'+name+'"' in note and 'entry.collected'in y and 'entry.badge'in y
 assert any('make'+key.title()+'(' in r and 'note("'+key+'")'in r for r in tea.splitlines())
 assert y.count('entry.finish()')==1 and x.count(stamped+'=true')==1
 def step(t):
  return t[t.index('function step('):t.index('function hint(')]
 prior=step(x)
 # Map only the former local completion write and toast to the shared helper.
 prior=prior.replace(stamped+'=true;stop();toast("已收录 · '+name+'")','stop();toast(entry.finish())')
 prior=prior.replace(stamped+'=true;stop()\n      toast("已收录 · '+name+'")','stop();toast(entry.finish())')
 prior=prior.replace(stamped+'=true','entry.finish()')
 assert prior==step(y),key
 assert 'entry.finish()'in prior
 proof[key]={'level':layer,'first':start,'collected':'已收录 · '+name,'returnButton':again,'visit':prefix+key,'panel':dataset,'stepThroughObservationSHA':digest(prior.encode())}
print(json.dumps(dict(scope='static source and compiled menus, not proof of playing all five routes',oldSource=a['source'],newSource=b['source'],oldMain=a['indexSHA'],newMain=b['indexSHA'],retainedAssets=len(art),identicalStyle=b['cssSHA'],launcherEntries=len(new),launcherTable=h(change/'files.json'),sameStepAndObservationExceptCompletion=True,menus=proof),ensure_ascii=False,indent=1))
