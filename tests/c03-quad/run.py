"""Five fresh, short native cases with real Four controls and the original solver."""
from pathlib import Path
from hashlib import sha256
import importlib.util
import os
import json
import subprocess
import sys

if not __debug__: raise RuntimeError('Run without -O')
T=Path(__file__).resolve().parent
D,Q,W,I,Z=[Path(os.environ[k]).resolve() for k in ['D','Q','W','I','Z']]
def digest(p):return sha256(p.read_bytes()).hexdigest()
def load(p):return json.loads(p.read_bytes())
def module(path,name):
    spec=importlib.util.spec_from_file_location(name,path)
    result=importlib.util.module_from_spec(spec)
    spec.loader.exec_module(result)
    return result
def once(s,a,b):
    assert s.count(a)==1
    return s.replace(a,b)
old=T.parent/'c03-longframe/replay.py'
assert digest(old)=='7e7a0656da984039a33d39b814c477bb786585c20efcf5900719191b2fce8075'
legacy=module(old,'longframe')
defs=module(T.parents[1]/'forge/c03-quad/recipe.py','quad')
assert digest(old.parent/'timeline.mjs')=='ed42c9b4c71d80fae601a475e22fff4485cf9da1d3edc2de57182c1dd6d50b19'
cases={'right':('Quad',102),'left':('Quad',114),'old-cancel':('Combo',196),
       'cancel':('Quad',196),'match':('Quad',315)}

def run(key):
    variant,end=cases[key]
    job=W/key
    main=(W/'Quad' if variant=='Quad' else I/'Combo')
    source=(Z/'TapAim' if variant=='Quad' else D)
    root=main/'coach'
    info=load(main/'build/receipt.json')
    assert info['source']==defs.base.digest(defs.base.inventory(root))
    assert info['web']==('01f37f28c3a75cd0cd1179f24f0bf39033cd682602745a1e5342adce8bacf1ce' if variant=='Quad'
                         else '829d9cb2d36e9c3c6ed9cdea3ffb9c968afa51a8ceea9a4a8beb40bdce084256')
    assert info['model']==digest(main/'review/web/liora.glb')
    for item in ('src/main.ts','src/physics.ts','src/controls.ts'):
        assert (source/'coach'/item).read_bytes()==(root/item).read_bytes()
    # No cached game logic. Reconstruct the exact pinned main.ts segments and
    # use the chosen coach directory for Adventure, solver and world modules.
    derived=W/('adapter-'+key)
    legacy.prepare(derived,Q/'look',D/'coach',source/'coach','steer',True)
    job.mkdir(mode=0o700)
    (job/'node_modules').symlink_to(root/'node_modules')
    bindings=(derived/'bindings.ts').read_bytes()
    (job/'bindings.ts').write_bytes(bindings)
    config=load(derived/'config.json')
    assert config['main']==digest(root/'src/main.ts')
    config.update(profile='cancel' if key=='old-cancel' else key,game=digest(root/'src/game.ts'),
                  variant=variant,source=info['source'],web=info['web'])
    if key=='match':
        oldcase=I/'match'
        assert digest(oldcase/'route.json')=='c04896fb43d4928f9d488fe4dad413e965464187eb8d779d43d50c75fc43c336'
        assert digest(oldcase/'host.mjs')=='d63e6616661bb29e5bb0496b004af617cf705c2205f48cd5f864b470aad72d13'
        route=load(oldcase/'route.json')
        route.update(variant=variant,source=info['source'])
        assert route['end']==315
        (job/'route.json').write_text(json.dumps(route))
        host=once((oldcase/'host.mjs').read_text(),'controls=makeControls({game,',
                  'controls=makeControls({step:(await mod("physics")).step,game,')
        host=once(host,str(I/'Combo/review/web'),str(main/'review/web'))
        result='record.json'
    else:
        host=(derived/'host.mjs').read_text()
        start=host.index(" if(config.profile==='steer'){")
        stop=host.index(' const result={config,initial:beforeArm,rows,events,frames,stages}',start)
        host=host[:start]+(T/'cases.inc').read_text()+host[stop:]
        if config['profile']=='cancel':
            host=once(host,'anim:g.anim,act:g.action,left:g.left','hint:g.feedback,anim:g.anim,act:g.action,left:g.left')
        host=once(host,str(D/'review/web'),str(main/'review/web'))
        config['cases']=digest(T/'cases.inc')
        result='sample.json'
    (job/'host.mjs').write_text(host)
    config['hostUsed']=digest(job/'host.mjs')
    (job/'config.json').write_text(json.dumps(config))
    env=dict(HOME=str(job),LANG='C.UTF-8',NODE_ENV='production',PATH=os.environ['PATH'],
             GOMAXPROCS='1',UV_THREADPOOL_SIZE='1',RAYON_NUM_THREADS='1',OMP_NUM_THREADS='1',OPENBLAS_NUM_THREADS='1')
    subprocess.run(['node','--check',job/'host.mjs'],cwd=root,env=env,check=True)
    with (job/'trace.log').open('xb') as f:
        subprocess.run(['node','--v8-pool-size=1',job/'host.mjs',job],cwd=root,env=env,
                       stdout=f,stderr=subprocess.STDOUT,check=True)
    r=load(job/result)
    print(key,len(r['rows']),len(r['events']),digest(job/result),flush=True)
    assert len(r['rows'])==end
    assert info['source']==defs.base.digest(defs.base.inventory(root))

if __name__=='__main__':
    for case in sys.argv[1:]: run(case)
