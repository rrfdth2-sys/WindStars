"""Re-use the signed-off C03 adapter and the shipped menu. No edits to the game or timestamps on Web."""
from pathlib import Path
import sys, os, json
if not __debug__:raise RuntimeError('Run without -O')
os.umask(0o077)
T=Path(__file__).resolve().parent
OLD=T.parent/'c03-mirror-nudge'
sys.path.insert(0,str(OLD))
import replay as host
from replay import sha, digest, check
assert sha((OLD/'replay.py').read_bytes())=='e63b6592927d577c9fdcd7e6dcd3dddfe124495f9781a1ccb44e4c6d48f8594b'
assert sha((OLD/'schedule.mjs').read_bytes())=='ce2bab1231f625a2418550649b6b264b12df8798cf18da9e6ef0e9eeb5d46f06'
src,root,menu=map(lambda x:Path(x).resolve(),sys.argv[1:4])
assert digest(check(root/'coach'))=='50897dcd62dc144f2762177c7328c0abec6b6f3885b46f9d9226c77717e34749'
pre=(OLD/'schedule.mjs').read_text()
for case in sys.argv[4:]:
    assert case in ('short','split','gap','cross','rapid','hit','station')
    folder=root/('adapter-'+case)
    local=folder/'tests/pair'
    local.mkdir(parents=True)
    if case=='hit':
        f=Path('checks/c03-quad-web-20261229/quad.json.gz')
        (folder/f).parent.mkdir(parents=True)
        (folder/f).symlink_to(T.parents[1]/f)
    if case=='station':
        assert sha(menu.read_bytes())=='9129941dba75a15b5a7d4ad29b4b6c8e5d43719131b72d275376c87de2e659d9'
        wrapper=host.span(menu.read_text(),'// Exact production menu callbacks',' const evidence=')
        axes=(T/'station-axes.json').read_text()
        assert len(json.loads(axes))==168
        tape=host.sub((T/'station.mjs').read_text(),'// MENU FROM PERF',wrapper)
        tape=host.sub(tape,'/* HISTORIC AXES */',axes.strip())
    else:
        tape=pre[:pre.index('  const profile=config.scenario')]+(T/'hand.mjs').read_text()
    (local/'schedule.mjs').write_text(tape)
    host.SCRIPT=local
    host.prepare(src,root/'coach',root/case,case)
