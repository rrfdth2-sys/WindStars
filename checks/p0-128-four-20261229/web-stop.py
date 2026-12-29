"""Split the original captured browser trace at the user's buttons and the planned stop check."""
from pathlib import Path
import json
import sys
from score import filehash, pair

def run(root, receipt):
    q = json.loads(receipt.read_bytes())
    assert q['equalStates'] and q['matchedRows'] == 89
    arms = {}
    for arm in ('A', 'E'):
        evidence = q[arm]
        directory = root / ('screen' + arm + '-tide')
        trace = directory / 'frames.jsonl'
        assert filehash(trace) == evidence['frameHash']
        cpu = json.loads((directory / 'report.json').read_bytes())['cpu'].index('ThreadTime')
        rows = [json.loads(x) for x in trace.read_text().splitlines()]
        rows = [x for x in rows if x['n'] >= 48]
        assert [x['n'] for x in rows] == list(range(48, 577, 6))
        assert all(x['fixed'] == x['solves'] == 6 and x['ground'] and x['capsule'] and
                   not x['busy'] and x['hp'] == 100 and x['body'] == [19640, 627] for x in rows)
        assert evidence['touches'] == [[48, 'click', 'call', True], [408, 'click', 'stop-tide', True]]
        by_step = {x['n']: x for x in rows}
        assert by_step[408]['points']['real']['locked'] == 'west'
        first = next(x for x in rows if x['n'] > 408 and x['stock'][2][2] == 0)
        assert first['n'] <= 492 and first['tide']['fault'] == 'user-stop'
        assert all(x['stock'][2] == first['stock'][2] for x in rows if x['n'] >= first['n'])
        windows = {}
        for name, start, end in [('call',48,408), ('stop',408,492), ('hold',492,576)]:
            a, b = by_step[start], by_step[end]
            samples = [x for x in rows if start < x['n'] <= end]
            assert len(samples) * 6 == end - start
            windows[name] = dict(afterStep=start, throughStep=end, callbacks=len(samples),
                simulatedSeconds=(end-start)/60, queries=b['queries']-a['queries'],
                updates=b['full']-a['full'], wallMs=pair([x['wall'] for x in samples]),
                solverMs=pair([x['solver'] for x in samples]),
                mainThreadMs=pair([x['cpu'][cpu] for x in samples]))
        for field, total in [('queries','queries'), ('updates','fullIndexes'), ('callbacks','scheduledCallbacks')]:
            assert sum(part[field] for part in windows.values()) == evidence[total]
        arms[arm] = dict(firstStoppedSample=first['n'], stopM=first['stock'][2][1],
                         maskedRange=[min(x['masked'] for x in rows), max(x['masked'] for x in rows)],
                         windows=windows)
    for key in ('firstStoppedSample','stopM','maskedRange'):
        assert arms['A'][key] == arms['E'][key]
    return dict(source=filehash(receipt),
        method='Each sample is one callback, six solves. Median and nearest-rank P95. For 14 samples P95 equals maximum. No FPS.',
        **arms)

if __name__ == '__main__':
    print(json.dumps(run(Path(sys.argv[1]), Path(sys.argv[2])), indent=2))
