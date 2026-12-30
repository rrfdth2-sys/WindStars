"""Short Q comparison in the actual Mirror K physics, combat and input loop. No actor setters."""
from pathlib import Path
import json, gzip, sys, os, importlib.util
if not __debug__: raise RuntimeError('assertions required')
os.umask(0o077)
T = Path(__file__).resolve().parent
ROOT = T.parents[1]
N = T.parent/'c03-mirror-nudge'
sys.path.insert(0,str(N))
import replay as host
from replay import sha, sub, digest, MOBILE
assert sha((N/'replay.py').read_bytes()) == 'e63b6592927d577c9fdcd7e6dcd3dddfe124495f9781a1ccb44e4c6d48f8594b'
orig = (N/'schedule.mjs').read_text()
assert sha(orig.encode()) == 'ce2bab1231f625a2418550649b6b264b12df8798cf18da9e6ef0e9eeb5d46f06'
raw = gzip.decompress((ROOT/'checks/c03-quad-web-20261229/quad.json.gz').read_bytes())
assert sha(raw) == '8a55d20ce0c116cc7a1ed37fcfbdde6ad09cf1fdfd1301827bb5d2953bff622d'
prior = json.loads(raw)['events'][:19]
assert all(e['trusted'] and e['source']=='touch' for e in prior)
edges = [[e[k] for k in ('step','control','id','type','x','y')] for e in prior]
prefix = orig[:orig.index('  const profile=config.scenario')]
prefix = sub(prefix, 'rows.push({...state(),guarded,solver:seal.steps,buffers:seal.buffers})',
'''const lock=g.foes.findIndex(f=>f.root===g.assist.target)
    const foes=g.foes.map(f=>[f.hp,...f.root.position.toArray(),!!f.practice,!!f.metal])
    rows.push({...state(),guarded,solver:seal.steps,buffers:seal.buffers,lock,foes,time:g.time,
      next:g.canThrust,feedback:g.feedback,inv:g.inv})''')
tape = prefix + sub((T/'q.mjs').read_text(), 'APPROACH', json.dumps(edges,separators=(',',':')))
if __name__=='__main__':
    src, root = (Path(s).resolve() for s in sys.argv[1:3])
    host.SCRIPT = root/'adapter'
    host.SCRIPT.mkdir(exist_ok=True)
    candidate = '86ae3cff35b6c26a4f16b5cb49ae979581ffa5125e37f29e6c56f4ada0594ec1'
    changed_game = '1bc82bdbfecb980a264752cdf61193c5dca498317cc1cb0eb8e06956933f8fe5'
    ident = digest(host.tree(root/'coach'))
    assert ident in (MOBILE, candidate)
    if ident == candidate:
        # Keep all pins and the unmodified frame scheduler. Permit exactly one additional
        # known game.ts hash in this private adapter and report the real one per run.
        adapter = (N/'replay.py').read_text()
        adapter = sub(adapter, "assert sha(files['src/game.ts']) == GAME",
                      f"assert sha(files['src/game.ts']) in (GAME, '{changed_game}')")
        adapter = sub(adapter, "assert changed in ([], ['src/main.ts', 'tools/m04-69.mjs'])",
                      "assert changed == ['src/game.ts', 'src/main.ts', 'tools/m04-69.mjs']")
        adapter = sub(adapter, 'game=GAME, model=MODEL', "game=sha(files['src/game.ts']), model=MODEL")
        private = host.SCRIPT/'adapter.py'
        private.write_text(adapter)
        spec = importlib.util.spec_from_file_location('q_adapter',private)
        host = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(host)
    # The optional guard body is inlined at the marker before preparing that schedule.
    for scenario in sys.argv[3:]:
        assert scenario in ('split','gap','guard')
        program = sub(tape,"    await import('./guards.mjs')",(T/'guard.mjs').read_text()) if scenario=='guard' else tape
        (host.SCRIPT/'schedule.mjs').write_text(program)
        host.prepare(src,root/'coach',root/scenario,scenario)
