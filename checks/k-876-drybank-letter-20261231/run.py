"""Run the isolated high-quality play entry with the existing one-shot, nonblocking renderer lease."""
from pathlib import Path
import hashlib,importlib.util,sys,os
assert __debug__
os.umask(0o077)
here = Path(__file__).resolve().parent
prior = here.parent / 'k-876-drybank-aerie-20261231'
def check(p, expected):
    assert hashlib.sha256(p.read_bytes()).hexdigest() == expected
if __name__ == '__main__':
    assert len(sys.argv) == 4, 'python3 -B run.py DRYBANK_ZIP EXISTING_CHROMIUM NEW_PRIVATE_DIRECTORY'
    check(prior/'once.py','773edac79806dde670d0de1d3fadf93c5ad78d111ada9b92b35015dd8bc3f894')
    check(prior/'visit.mjs','435f72060ab23999b9c54c1b41d5c710b39c0a13b8942bf876d20140c1cb2c0f')
    spec = importlib.util.spec_from_file_location('dry_play', prior/'once.py')
    runner = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(runner)
    # Retain every dependency guard from the existing checker. Select only our external visit driver.
    runner.home = here
    script = runner.driver()
    assert b"await openDoc(true)" in script and b"await openDoc(false)" in script
    assert not any(k in script for k in (b'page.reload(', b'page.goto(', b'.warp(', b'game.p.', b'.setTranslation('))
    runner.main()
