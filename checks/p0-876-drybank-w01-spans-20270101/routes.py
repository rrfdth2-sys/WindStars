"""Do not start the game or a browser. Exercise the original local route in a disposable directory."""
import json,sys,subprocess,tempfile
from pathlib import Path
from check import prepare
assert __debug__
with tempfile.TemporaryDirectory(prefix='w01-routes-')as d:
    root=Path(d)
    prepare(Path(sys.argv[1]),root)
    out=json.loads(subprocess.check_output(['node',str(Path(__file__).with_name('routes.mjs')),d],timeout=25))
    print(json.dumps(out,indent=1))
