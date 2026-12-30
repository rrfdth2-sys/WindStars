"""Replay only the last two gestures on the normal spawn. No browser or avatar state injection."""
from pathlib import Path
import sys,os,json,gzip,importlib.util
if not __debug__:raise RuntimeError("assertions required")
T=Path(__file__).resolve().parent
C=T.parents[1]/'checks/c03-mirror-joint-web-20261230'
J=T.parent/'c03-mirror-joint'
sys.path.insert(0,str(J))
import launch
from replay import sha, sub, tree, digest
assert sha((J/'launch.py').read_bytes())=='99a413dd4a84e5fb3c62455338c8d5e9a6d64290a8d835205bcc21b97c814ca6'
raw=gzip.decompress((C/'web.json.gz').read_bytes())
assert sha(raw)=='8bcb94ad9f39d7cac6814f6b6e1c533287e3d612dde3cec08b2d2f08b3b5c876'
web=json.loads(raw)
def gesture(n):
    a,_,b=web['marks'][3*n:3*n+3]
    e=web['events'][a['begin']:b['end']]
    assert all(r['trusted'] and r['source']=='touch' and r['step']==e[0]['step'] for r in e)
    return [[r['at']-e[0]['at'],r['key'],r['id'],r['type'],r['x'],r['y'],r['source']] for r in e]
def program(case):
    head=launch.schedule('hand',None).split('  const side=sign=>')[0]
    seq=web['events'][25]['step']-web['events'][18]['step']
    assert seq==66
    # Rebase both genuine per-gesture relative event times at the fresh spawn.
    # Keep the measured 66 fixed-step interval. Only change whether step 1 sees a live axis.
    return head+"""
  const q="""+json.dumps(gesture(3))+"""
  const front="""+json.dumps(gesture(4))+"""
  trial('rightQ',q,[350],10)
  trial('front',front,"""+('[50,50]' if case=='held' else '[350]')+""",4)
  assert(!contacts.size && !rail.busy() && !rail.mounted())
  flush('sample.json',{config,beforeArm,events,frames,rows,cases})
  console.log('recorded',config.scenario,n,events.length)
}
await withHost(null,null,run,'tour')
"""
if __name__=='__main__':
    os.umask(0o077)
    src,root,out=(Path(x).resolve() for x in sys.argv[1:4])
    out.mkdir(exist_ok=True)
    identity=digest(tree(root/'coach'))
    for name in sys.argv[4:]:
        assert name in ('held','released','candidate')
        if name=='candidate':
            receipt=json.loads((C/'turn.json').read_bytes())
            assert launch.JOINT==receipt['parent'] and identity==receipt['source']
            launch.JOINT=receipt['source']
        else: assert identity==launch.JOINT and not (root/'turn.json').exists()
        folder=out/('adapter-'+name)
        folder.mkdir()
        local=folder/'adapter.py'
        local.write_text(launch.adapter(root))
        (folder/'schedule.mjs').write_text(program(name))
        spec=importlib.util.spec_from_file_location('native',local)
        host=importlib.util.module_from_spec(spec)
        spec.loader.exec_module(host)
        host.prepare(src,root/'coach',out/name,name)
