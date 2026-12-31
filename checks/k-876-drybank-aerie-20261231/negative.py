"""Evidence-only negative controls. Never starts the game or edits a recorded file."""
import json, lzma, hashlib
from pathlib import Path
from audit import run, encode

def check():
    root = Path(__file__).resolve().parent / 'web'
    ticket = json.loads((root / 'lease.json').read_bytes())
    packed = (root / 'receipt.json.xz').read_bytes()
    raw = lzma.decompress(packed)
    assert hashlib.sha256(raw).hexdigest() == 'f4f66085be51520001621297df1efd67040b901509cf9fddd65423a07168165b'
    assert encode(run(ticket, raw)) == (root / 'result.json').read_bytes()
    # Control for json encoding differences. The validator must still accept a clean copy.
    assert run(ticket, encode(json.loads(raw)))['route']['grounded'] == 97
    examples = {
        'untrusted input': (('touch', 0, 'trusted'), False),
        'reward field changed after stamping': (('stores', 2, 'info', 'fields', 'stars'), 'a'*64),
        'duplicate marker after exiting revisit': (('stores', 3, 'info', 'counts', 'visits'), 2),
        'lost marker after restart': (('stores', 4, 'info', 'visited'), []),
        'modified compatibility copy': (('stores', 5, 'keys', 'mirror', 'sha256'), 'b'*64),
        'reopened a fresh profile': (('runs', 1, 'fresh'), True),
        'overlap between launches': (('runs', 1, 'openedAt'), 1),
    }
    data = json.loads(raw)
    menu = next(i for i,e in enumerate(data['events']) if e['name']=='guide-new-session')
    sample = next(i for i,e in enumerate(data['frames']) if e['doc']==1 and e['n']==339)
    examples['stamp leaked to next session'] = (('events', menu, 'caption'), '已收录 · 云环逐隼')
    examples['missing ground at observation'] = (('frames', sample, 'ground'), False)
    examples['opened buffer'] = (('frames', sample, 'buffers', 1), False)
    for name, (path, value) in examples.items():
        copy = json.loads(raw)
        node = copy
        for part in path[:-1]:
            node = node[part]
        assert node[path[-1]] != value
        node[path[-1]] = value
        try:
            run(ticket, encode(copy))
        except AssertionError:
            print('Rejected:', name)
        else:
            raise RuntimeError('Accepted invalid evidence: '+name)
    assert (root / 'receipt.json.xz').read_bytes() == packed
    print('Offline evidence guards verified:', len(examples))

if __name__ == '__main__':
    check()
