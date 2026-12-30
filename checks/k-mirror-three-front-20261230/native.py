"""One CPU host with the two approved adapters. No writes to game sources or app profiles."""
from pathlib import Path
import json,os,sys,subprocess,gzip,re
from merge import checked,setup
assert __debug__
os.umask(0o077)
here=Path(__file__).resolve().parent
e,w,f,tr,prior,control,m04,web3,out=map(lambda v:Path(v).resolve(),sys.argv[1:])
lib=setup(e)
read,digest,inventory,sha=lib.read,lib.digest,lib.inventory,lib.sha
comp=read(here/'source.json')
tree=inventory(tr)
assert digest(tree)==comp['states']['combined'] and len(lib.verify(tree)['files'])==96
assert digest(inventory(w/'coach'))==comp['states']['stock']
assert not out.exists() and not out.is_relative_to(tr) and not out.is_relative_to(w)
host=(prior/'host.mjs').read_text().split(' const evidence={scope:')[0]
host=re.sub(r'^  const base=\{"disk".+$','  const base=INPUTS;',host,flags=re.M)
pin=sha(host.encode())
assert pin=='abe27df2849c9412b506f6df217d22fd115473464d7d1c8d8523543b9c5482a2'
assets=w/'web1/runner/web'
assert sha((assets/'liora.glb').read_bytes())==comp['model']
assert subprocess.check_output(['node','play.mjs','--verify'],cwd=assets.parent,text=True).strip()=='OK 101 '+comp['originalManifest']
settings=read(w/'web1/observed.json')
flags=json.loads(re.search('^const flags=(.+);$',host,re.M).group(1))
assert len(flags)==57 and flags==settings['effective']
config=read(control/'config.json')
bind=(control/'bindings.ts').read_text()
assert sha(bind.encode())==config['bindings']=='9984e30d17e632ed5103247d3607bea9c99083076b85a85748a729aef6803681'
assert config['source']==comp['states']['front']
assert config['game']==sha(tree['src/game.ts']) and config['main']==sha(tree['src/main.ts'])
main=tree['src/main.ts'].decode()
def span(text,start,end):
 i=text.index(start)
 return text[i:text.index(end,i+len(start))]
handlers=span(main,'  const commands: Record','    world.tick(p);')
frames=span(main,'    let dt = clamp((now - last) / 1000, 0, 0.1);','    let region = area(p.x, p.z, p.y),')
assert handlers in bind and sha(handlers.encode())==config['input']
assert frames.replace('import.meta.env.', 'flags.') in bind and sha(frames.encode())==config['frame']
assert span(main,'    hero.root.rotation.y = ','    phys.draw(acc / step);').strip()=='hero.root.rotation.y = modelYaw();'
assert 'hero.root.rotation.y = modelYaw();' in bind
checked('checks/c03-front-web-20261230/web.json.gz',web3/'web.json.gz')
checked('checks/m04-three-journals-20261230/entry.mjs',m04/'entry.mjs')
checked('checks/k-mirror-three-landing-20261230/adapter.json',e/'adapter.json')
raw=json.loads(gzip.decompress((web3/'web.json.gz').read_bytes()))
assert raw['fresh'] and not raw['errors'] and not raw['failure'] and len(raw['events'])==17
assert all(t['trusted'] and t['source']=='touch' for t in raw['events'])
tape=[]
for t in raw['events']:
 start=next(x for x in raw['events'] if x['step']==t['step'])
 tape.append([t['step'],t['at']-start['at'],t['key'],t['id'],t['type'],t['x'],t['y'],t['source'],t['primary']])
assert sorted(set(x[0]for x in tape))==[72,132,180]
out.mkdir()
(out/'node_modules').symlink_to(tr/'node_modules',target_is_directory=True)
(out/'gestures.json').write_text(json.dumps(tape,separators=(',',':'))+'\n')
(out/'bindings.ts').write_text(bind)
entry=(m04/'entry.mjs').read_text()+'\nwrite(out+".private.ts",body,{flag:"wx"})\n'
(out/'extract.mjs').write_text(entry)
env=dict(PATH=os.environ['PATH'],HOME=str(out),NODE_ENV='production',LANG='C.UTF-8',GOMAXPROCS='1',RAYON_NUM_THREADS='1',UV_THREADPOOL_SIZE='1',OMP_NUM_THREADS='1',OPENBLAS_NUM_THREADS='1')
subprocess.run(['node',out/'extract.mjs',tr,f/'inputs',assets,out/'mounted'],cwd=tr,env=env,timeout=55,check=True)
transform=read(out/'mounted')
baseline=read(e/'adapter.json')['transform']
assert {k for k in transform if transform[k]!=baseline[k]}=={'main','transformed','compiled'}
assert transform['main']==config['main'] and transform['transformed']=='6cbad8862393df5c01761ebdd5f434461f92e182f3dad54e60fbc6ea8b7602f2'
mounted=(out/'mounted.private.ts').read_text()
assert sha(mounted.encode())==transform['transformed']
foot=span(bind,' const tideFoot=','\n return {').strip().replace('const tideFoot=', 'readTideFoot=')+';'
assert mounted.count('  '+foot+'\n')==1
assert handlers in mounted.replace('  '+foot+'\n','') and frames in mounted
def sub(a,b):
 global host
 assert host.count(a)==1,a
 host=host.replace(a,b)
paths=dict(web=str(assets),disk=str(f/'inputs/field-habitat-v1/districts.json'),flora=str(f/'inputs/flora.json'))
sub('const base=INPUTS;','const base='+json.dumps(paths)+',{web,disk,flora}=base;browserAdapter(web);')
sub('getBoundingClientRect(){return {width:844,height:390,left:0,top:0}}','getBoundingClientRect(){return this===document.getElementById("stick")?{width:110,height:110,left:32,top:248}:{width:844,height:390,left:0,top:0}}')
sub('controls=makeControls({game,','controls=makeControls({canvas,step:(await mod("physics")).step,game,')
sub('hero.root.rotation.y=game.yaw','io.drawRoot(hero)')
sub('rail.updateUI();tick(10)','rail.updateUI()')
sub("const {default:bind}=await import('./bindings.mjs')","const {default:bind,scheduler}=await import('./bindings.mjs')")
host+=(here/'smoke.mjs').read_text()
assert all(x not in host for x in ['game.warp(','game.p.set(','game.p.copy(','setNextKinematic','setTranslation(','setEnabled(','setVelocity(','shaft.request('])
(out/'host.mjs').write_text(host)
p=dict(source=comp['states']['combined'],host=pin,bindings=config['bindings'],rawControls=config['input'],accumulator=config['frame'],
 flags=len(flags),transform=transform,gestures=sha((out/'gestures.json').read_bytes()),script=sha((here/'smoke.mjs').read_bytes()))
(out/'control.json').write_text(json.dumps(p,indent=2)+'\n')
subprocess.run(['node','--check',out/'host.mjs'],cwd=tr,env=env,check=True)
subprocess.run(['node','--v8-pool-size=1',out/'host.mjs',out],cwd=tr,env=env,timeout=165,check=True)
assert inventory(tr)==tree and digest(inventory(w/'coach'))==comp['states']['stock']
r=read(out/'walk.json')
assert r['complete']
rows={x['n']:x for x in r['rows']}
d=[]
for x in raw['rows']:
 y=rows[x['step']]
 d.append([x['step'],x['anim']==y['anim'],max(abs(a-b)for a,b in zip(x['p'],y['p'])),abs(x['modelYaw']-y['body']),abs(x['controlYaw']-y['yaw']),x['grounded']==y['ground']])
p['webComparison']=dict(scope='Prior 5ecdb49 Web versus new CPU only, not a browser replay.',rows=len(d),sameAction=sum(x[1] for x in d),sameGround=sum(x[5] for x in d),
 maxPosition=max(x[2]for x in d),maxDisplay=max(x[3]for x in d),maxControl=max(x[4]for x in d))
(out/'control.json').write_text(json.dumps(p,indent=2)+'\n')
print(p['webComparison'])
