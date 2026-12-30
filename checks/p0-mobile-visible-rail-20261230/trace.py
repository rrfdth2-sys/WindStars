"""Read-only offline rail census. Run with the prior audit directory, same four input roots and a new private directory."""
import sys,hashlib
from pathlib import Path
assert __debug__ and len(sys.argv)==7
prev=Path(sys.argv.pop(1)).resolve()
def prior(file,digest):
 data=(prev/file).read_bytes()
 assert hashlib.sha256(data).hexdigest()==digest
 return data.decode()
# Reuse the checked scene loader and renderer source checks only. No prior experimental filter or A/B hooks.
loader=prior('replay.py','11864ac3b4fcfd60e8b0b0090506c5aa027957e246bc1ed3cf3def153c4163d0')
walk=prior('walk.mjs.in','877d5e64d46c5d9cd0fe62c217180cf03ac14e047b39f7be872bdab45f450172')
lists=prior('lists.mjs.in','089395a7b782b73c51197673bf8adf1c775ebccdc1d88c7fb59d6dc529e9bec9')
exec(compile(loader.split("s=s.replace('importedBodyPlaceholder'")[0],'prior-pinned-loader','exec'))
def once(code,old,new):
 assert code.count(old)==1,old
 return code.replace(old,new)
walk=once(walk,' const finishPair=comparisons(scene,renderer,camera,ctx)',' installObservers(scene)')
walk=once(walk,' finishPair()',' finishRail()')
s=once(s,'    const mod=name=>','    fixSite=e=>vite.ssrFixStacktrace(e)\n    const mod=name=>')
s=once(s,'importedBodyPlaceholder',walk)+lists
s=once(s,'owners.set(x,at)','{owners.set(x,at);if(at==="rail"&&x.isMesh)observeFirst(x)}')
s=once(s,'if(!hit)data.rejected++;','observeCull(o,pass,hit);if(!hit)data.rejected++;')
s=once(s,'const list=api.project','openPass(view);const list=api.project')
s=once(s,'_this.auditor?.advance();','closePass();')
s=once(s,"view='shadow'","view='shadow';openPass(view)")
s=once(s,'finally{shadow.getFrustum=get}','finally{closePass();shadow.getFrustum=get}')
s=once(s,'geometry.inspect(row,o,g,src,cam);rows.push(row)','geometry.inspect(row,o,g,src,cam);if(row.owner==="rail")inspectRail(row,o,g,src,cam);rows.push(row)')
s=once(s,'geometry.begin();step=n;', 'startRail(n,world);geometry.begin();step=n;')
s=once(s,"flush('rows-'+step+'.json',rows);","saveRail(step);flush('rows-'+step+'.json',rows);")
s+=(here/'census.mjs.in').read_text()+'\nawait withHost(null,null,run,"tour")\n'
assert not any(x in s for x in ['comparisons(','finishPair(','tree.mjs'])
out.mkdir(parents=True)
(out/'node_modules').symlink_to(src/'node_modules',target_is_directory=True)
for k in ['bindings.ts','mounted.private.ts']:(out/k).symlink_to(native/k)
(out/'host.mjs').write_text(s)
(out/'refs.json').write_text(json.dumps({a['steps']:dict(p=a['p'],**a['renderer']) for a in read(bower/'web.json')['path']}))
(out/'identity.json').write_text(json.dumps(dict(release=mobileID,four=joinedID,delta=delta,web=wid,r180=pinned),indent=1)+'\n')
subprocess.run(['node','--check',out/'host.mjs'],check=True)
subprocess.run(['node','--max-old-space-size=4096',out/'host.mjs',out],cwd=tree,env=dict(os.environ,GOMAXPROCS='1'),check=True,timeout=165)
assert digest(src)==mobileID and digest(tree)==joinedID
