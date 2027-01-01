"""Reopen the specific, anonymous, game-written five-note CPU fixture in the unified build.
Only the closed QA database with the exact last-session proof is allowed as input.
The copy is private and its separate SQLite WAL is read by Node from the copy only.
"""
import hashlib,json,os,sys,subprocess,math
from pathlib import Path
assert __debug__
os.umask(0o077)
case,prior,helpers,base,merged,destination=[Path(x).resolve()for x in sys.argv[1:]]
here=Path(__file__).resolve().parent
sha=lambda b:hashlib.sha256(b).hexdigest()
def hashfile(p):
 assert not p.is_symlink()and p.is_file()
 return sha(p.read_bytes())
def get(p):return json.loads(p.read_bytes())
def store(name,data):
 with (destination/name).open('x')as f:print(json.dumps(data,ensure_ascii=False,indent=1),file=f)
def log(p):return [json.loads(l)for l in p.read_bytes().splitlines()]
assert not destination.exists()and not any(destination.is_relative_to(x)for x in [case,prior,helpers,base,merged])
assert hashfile(case/'B2/route.jsonl')=='a1f7b84ce4b59386968f36bd15b0aa6b89e5860bd582fee6f79f66bc5dd4d722'
assert hashfile(prior/'route.jsonl')=='bf5279a9b24d84fb25b3a4d93427ac06786eaa51fa55ffafb9cec3b32d003ab3'
pin=get(prior/'pin.json')
old=log(prior/'route.jsonl')
assert old[0]['pin']==pin and old[-1]['event']=='exit'and old[-1]['mode']=='restart'
assert pin['source']=='2c70af1782e3f8b29d75767b9ff8cb3a83ae0d2c189b2fd5dc6d90936ab0e38e'
assert pin['manifest']=='94f373cf6d12dc75ce3d63a56b2d94620ac70d517abde264e088aee502eb632b'
assert pin['driver']==hashfile(helpers/'four.mjs')=='d58429379348858ad08a2fa248fee998dc6118dc1f96792eab072dc4f507575d'
assert all(hashfile(prior/(k+'.mjs'))==pin[k]for k in ['env','lists'])
last=old[-1]['storage']
assert last['sha']=='0bf1168c287a072e16404739175b0f16e1f398d79715d166e689ac9529fae09f'
keys=['windward','aerie','cascade','roost','brook']
def notes(data):return [t.rsplit('.',1)[1]for t in data['visits']if t.startswith('windstars.base.journal.')]
assert notes(last)==keys
match={'journal.sqlite':'7379c1023b11ffdbe9ee1e7f063a51f310cb068d6eb8a53969cd9e729dafb5b5','journal.sqlite-wal':'1046046e6bd7df045a4274cf7556a52ef148428ee2522f3e985ec299e749c34d'}
assert all(hashfile(case/k)==v for k,v in match.items())
destination.mkdir()
for k,v in match.items():
 data=(case/k).read_bytes()
 assert sha(data)==v
 with (destination/k).open('xb')as f:f.write(data)
 assert hashfile(destination/k)==v and not (case/k).samefile(destination/k)
app=merged/'WindStars-Journal-Straight-20270101'
build=get(merged/'build.json')
assert build==get(here/'build.json')and build['manifest']=='b571493a29fe120239530cf64058295e7b2cf7554e58e7fbf815bd73e974c9e1'
assert hashfile(app/'web'/build['index'])==build['indexSHA']
subprocess.run([sys.executable,'-B',here/'dom.py',app/'web/index.html',destination/'dom.json'],check=True)
dom=hashfile(destination/'dom.json')
assert dom=='8b115854ee34282e9bc612eabb367330a741387d04e547d08ad6fa30e416046f'
store('pin.json',pin|{k:build[k]for k in ['index','indexSHA','manifest','source']}|{'dom':dom})
store('prior.json',last)
libs=base/'node_modules'
env=dict(PATH=os.environ['PATH'],HOME=str(destination),TMPDIR=str(destination),LANG='C.UTF-8',NODE_PATH=str(libs),NODE_ENV='production',UV_THREADPOOL_SIZE='1',OMP_NUM_THREADS='1',OPENBLAS_NUM_THREADS='1',RAYON_NUM_THREADS='1')
assert subprocess.check_output(['node','play.mjs','--verify'],cwd=app,env=env,text=True).strip()=='OK 101 '+build['manifest']
cmd=['node','--experimental-webstorage','--localstorage-file='+str(destination/'journal.sqlite'),'--max-old-space-size=3100','--v8-pool-size=1',helpers/'four.mjs',destination,libs/'three',prior,destination/'route.jsonl',app,'restart']
with (destination/'host.log').open('x')as f:
 subprocess.run(cmd,input='guide brook read\nfinish\n',text=True,env=env,stdout=f,stderr=subprocess.STDOUT,cwd=destination,timeout=155,check=True)
rows=log(destination/'route.jsonl')
samples=[r for r in rows if r['event']=='sample']
panels=[r for r in rows if r['event']=='panel']
assert rows[0]['storage']==last and rows[-1]['event']=='exit'and len(panels)==1
panel=panels[0]
assert panel['heading']=='已收录 · 芦汀见鹿'and any('重访芦汀'in s for s in panel['buttons'])
after=rows[-1]['storage']
assert all(last[k]==after[k] for k in ['visits','mirror','stars','quests','items','unlocked','layer','region','keys'])
assert notes(after)==keys and len(samples)==4 and samples[-1]['ground']
assert all(s['q']==2 and not s['adaptive']and s['locked']and all(s['buffers'])and s['steps']==s['restored']for s in samples)
oldPose=[f['p']for f in old if f['event']=='sample'][-1]
assert math.dist(oldPose,samples[-1]['p'])<.18
assert all(hashfile(case/k)==v for k,v in match.items())
store('resume.json',dict(scope='One already-closed CPU journey, earned by original gameplay, same host. Four callbacks. Private DB copy only.',priorWeb=pin['manifest'],web=build['manifest'],driver=pin['driver'],priorLog=hashfile(prior/'route.jsonl'),privateSlotMatched=True,originalDatabaseUnchanged=True,initial=notes(last),exit=notes(after),otherProgressAndMirrorUnchanged=True,sourcePose=oldPose,gapM=math.dist(oldPose,samples[-1]['p']),panel=panel,samples=samples))
print('reopened',len(samples),panel['heading'],notes(after))
