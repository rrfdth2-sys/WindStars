"""Offline guard checks. The optional argument is the released ZIP, never a user profile."""
import sys,json,lzma,zipfile
from pathlib import Path
from audit import review,lineage,digest_object
from trial import here,prev,load,sha,pretty
assert __debug__
def verify_zip(path):
    data = lineage.sealed(path)
    assert data == load(prev / 'entry.json')
    folder = load(lineage.pkg / 'archive.json')['filename'][:-4]
    with zipfile.ZipFile(path) as z:
        cmd = z.read(folder + '/Play-High.cmd')
        launcher = z.read(folder + '/play.mjs')
    assert sha(cmd) == 'b167ded1f322e20495853313f5f96ff5bcc02f341b4d65d6847e310fa33dcc62'
    assert b'node play.mjs --high' in cmd
    assert sha(launcher) == data['launcher']
    for token in ("'WindStars','R8-63-127K-CloudBrook-Dive-QA-Only','Profile'",
                  "const fresh=!existsSync(join(profile,'Default'))",
                  "const profile=test?join(test.directory,'Profile'):profileDir()",
                  "chromium.launchPersistentContext(profile", "if(fresh&&high)"):
        assert token in launcher.decode()
    print('Verified original archive, 120 player files, 101 web files, 70 static assets and launch path.')
def review_negatives():
    raw = lzma.decompress((here / 'web/receipt.json.xz').read_bytes())
    lease = load(here / 'web/lease.json')
    result = review(lease, raw)
    assert result['status'] == 'HOLD'
    assert pretty(result) == (here / 'web/result.json').read_bytes()
    def denied(label, edit):
        r = json.loads(raw)
        t = dict(lease)
        edit(r, t)
        try:
            review(t, pretty(r))
        except AssertionError:
            print('Rejected', label)
        else:
            raise AssertionError(label)
    denied('false completion', lambda r,t: t.update(exit=0))
    denied('second render attempt', lambda r,t: t.update(attempts=2))
    denied('missing release', lambda r,t: r['touch'][-3].update(kind='pointercancel'))
    denied('untrusted interaction', lambda r,t: r['touch'][-5].update(trusted=False))
    denied('position jump', lambda r,t: r['frames'][-1]['p'].__setitem__(0,70))
    denied('unexpected award', lambda r,t: r['stores'][-1]['info']['counts'].update(items=1))
    denied('mirror changed', lambda r,t: r['stores'][-1]['keys']['mirror'].update(size=24))
    denied('profile not fresh', lambda r,t: r['runs'][0].update(fresh=False))
    denied('missing barrier', lambda r,t: r['frames'][0]['buffers'].__setitem__(1,False))
    assert digest_object([result['saves']['taskId']]) == 'd35d80bb99abc6b644b85ddf42c36098ab273e54e982fe41c607b666bb3ccca2'
    assert digest_object([result['saves']['itemId']]) == 'ca6e47ad7045fda0d9bd4a5bf1b49f279985e3164aa2cdf666a8f14e27d52ca6'
if __name__ == '__main__':
    assert len(sys.argv) in (1,2)
    review_negatives()
    if len(sys.argv) == 2:
        verify_zip(Path(sys.argv[1]))
