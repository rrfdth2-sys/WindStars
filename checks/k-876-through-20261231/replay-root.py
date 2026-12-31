"""Expose a verified offline rebuild to the exact run driver in a NEW directory.
Never change the rebuild, its receipt, or its input tree.
Usage: python3 -B replay-root.py REBUILT/build REBUILT/expected/production.json EMPTY_PATH"""
from pathlib import Path
import json,hashlib,sys,os
if not __debug__:raise RuntimeError('Assertions required')
os.umask(0o077)
job,original,out=map(lambda a:Path(a).resolve(),sys.argv[1:])
assert not out.exists() and not out.is_relative_to(job)
hashfile=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
assert hashfile(original)=='8b225c3fcc168ed31b1e11064efb6cbd187570d7c88d349ddb84e2a96af9c343'
actual=job/'production.json'
expect=json.loads(original.read_bytes())
built=json.loads(actual.read_bytes())
assert expect.keys()==built.keys()
diff=sorted(k for k in expect if expect[k]!=built[k])
# Same two runtime cost fields as the CloudBrook offline rebuilder.
assert set(diff)<={'elapsedS','maxBuildChildKiB'},diff
assert hashfile(job/'brook/web1/observed.json')==expect['observer']
assert hashfile(job/'CloudBrook-Private/play.mjs')==expect['isolatedLauncher']
assert (job/'brook/coach/node_modules').is_dir()
out.mkdir(mode=0o700)
(out/'brook').symlink_to(job/'brook',target_is_directory=True)
(out/'production.json').symlink_to(original)
info={'builderReceipt':hashfile(actual),'originalReceipt':hashfile(original),'changedFields':diff,'source':built['source'],'web':built['manifest']}
(out/'receipt-comparison.json').write_text(json.dumps(info,indent=2)+'\n')
print(json.dumps(info))
