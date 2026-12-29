"""Offline native integration for the private, hash-pinned Four adapter. No browser."""
from pathlib import Path
from hashlib import sha256
import json, os, sys, subprocess

def digest(p): return sha256(p.read_bytes()).hexdigest()
def splice(s, a, b):
    i = s.index(a)
    return s[i:s.index(b, i+1)]
def once(s, old, new):
    assert s.count(old)==1, old[:80]
    return s.replace(old,new)

def prepare(folder, ref, original, root, profile, assemble_only=False):
    if not __debug__: raise RuntimeError('Assertions must be enabled')
    assert profile in ('split','stall','limits','q-split','q-stall','steer')
    assert digest(ref/'bindings.ts')=='f7f958776e8f042a7dede96c17bae515aaaab3c6566cb340825b6fcf8a59b239'
    assert digest(ref/'host.mjs')=='62130c0f8cf55fa5a2a99046d300ec3f621cba5cb0be4916893905bda9d46e36'
    main='src/main.ts'
    assert digest(original/main)=='95f0230173cc990f558b3af24f7fdd143d7f13860d090be018577afee9b47d89'
    assert digest(root/'src/physics.ts')=='7beee52c5558f34252a57da25db0ddc16fcb5590850c75c1696ec313ec8fb89c'
    assert digest(root/'src/controls.ts')=='56e8d933ff9721ad736b9739b2ffc1e73bb9e213beffbc5bc889fa4594c651f2'
    assert (digest(root/main),digest(root/'src/game.ts')) in {
        (digest(original/main),'ac84fd6d0e41acd43db457ca6394be0f934a5b9b1d683659b950ac512fa2b71c'),
        ('48570c292624e977196f3fa72158295f4adf6c51ead722f1b31a8c1bb9b7d25e','c9984158e2aacebfead613bd997bb49e50fd89af65b6faefcaaca35c67bb573f')}
    src=(original/main).read_text()
    m=(root/main).read_text()
    b=(ref/'bindings.ts').read_text()
    ranges=[('  const commands:', '  const swordMode='),
            ('  function releaseControls()', '  onblur = releaseControls;'),
            ('  let pointers = new Map', '    world.tick(p);')]
    for start, end in ranges:
        b=once(b,splice(src,start,end),splice(m,start,end))
    # No handler for pointerup on a down-only button. Treat it as an unconsumed event.
    b=once(b,'target["on"+type](', 'target["on"+type]?.(')
    b=once(b,'target.onlostpointercapture(', 'target.onlostpointercapture?.(')
    b=once(b,'stickId,pitch,distance','stickId,up,down,pitch,distance')
    b=once(b,'pointers:pointers.size','pointers:pointers.size,headingActive:directed')
    host=(ref/'host.mjs').read_text().split('const run=async({game:g,io,phys,hero,zone,handle:rail,book,canvas,beforeArm})=>')[0]
    host=once(host,'getBoundingClientRect(){return {width:844,height:390,left:0,top:0}}',
        'getBoundingClientRect(){return this===document.getElementById("stick")?{width:110,height:110,left:32,top:248}:{width:844,height:390,left:0,top:0}}')
    # Include the final separator from the original assembled host.
    template=Path(__file__).with_name('timeline.mjs').read_text()+'\n'
    timeline=template
    marker=" if(config.profile==='limits'){"
    if profile.startswith('q-') or profile=='steer':
        extension='steer.inc' if profile=='steer' else 'first-q.inc'
        timeline=once(timeline,marker,Path(__file__).with_name(extension).read_text().rstrip()+marker)
    if profile=='steer':
        # This is the only schedule that presses a skill with prior movement active.
        b=once(b,'phys,controls,T})','phys,controls,T,step})')
        host=once(host,'controls=makeControls({game,','controls=makeControls({step:(await mod("physics")).step,game,')
    # Execute the original TS block unchanged except the normal Vite env substitution.
    a='    let dt = clamp((now - last) / 1000, 0, 0.1);'
    z='    let region = area(p.x, p.z, p.y),'
    block=splice(src,a,z)
    assert splice(m,a,z)==block
    b+="""
export function scheduler(clamp,step,simulate,flags) {
  let last=0,acc=0,t=0,ms=0,hour=0,fixed=0
  const dialog={open:false},input=()=>({checked:false})
  const renderer={info:{reset(){}}},frameMeter={begin(){},simBegin(){},fixed(){fixed++},simEnd(){}}
  return (now:number)=>{
"""+block.replace('import.meta.env.', 'flags.')+"""
    return {ms,dt,acc,fixed}
  }
}
"""
    folder.mkdir(mode=0o700)
    (folder/'bindings.ts').write_text(b)
    (folder/'node_modules').symlink_to(root/'node_modules')
    (folder/'host.mjs').write_text(host+timeline)
    info=dict(profile=profile,block=sha256(block.encode()).hexdigest(),main=digest(root/main),game=digest(root/'src/game.ts'),
              host=digest(ref/'host.mjs'),input=digest(ref/'bindings.ts'),adapted=digest(folder/'bindings.ts'),
              timeline=sha256(template.encode()).hexdigest())
    (folder/'config.json').write_text(json.dumps(info))
    if assemble_only: return
    env=dict(HOME=str(folder),LANG='C.UTF-8',NODE_ENV='production',PATH=os.environ['PATH'],GOMAXPROCS='1',UV_THREADPOOL_SIZE='1',RAYON_NUM_THREADS='1',OMP_NUM_THREADS='1',OPENBLAS_NUM_THREADS='1')
    subprocess.run(['node','--v8-pool-size=1',str(folder/'host.mjs'),str(folder)],cwd=root,env=env,check=True)

if __name__=='__main__':
    assert sys.argv[6:] in ([],['--assemble-only'])
    prepare(*[Path(p).resolve() for p in sys.argv[1:5]],sys.argv[5],bool(sys.argv[6:]))
