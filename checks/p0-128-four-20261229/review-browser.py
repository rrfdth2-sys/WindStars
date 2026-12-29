"""Reconcile the three public, redacted comparisons. No private package or browser needed."""
import json
from pathlib import Path

root = Path(__file__).resolve().parent

def require(condition, context):
    if not condition:
        raise ValueError(context)

def audit():
    grouped = {}
    builds = {}
    common = set()
    for mode, count, steps in [('walk', 4, 96), ('rider', 7, 180), ('tide', 6, 528)]:
        q = json.loads((root / ('signal-' + mode + '.json')).read_bytes())
        a, e = q['A'], q['E']
        require(q['equalStates'] and not any(q['differences'].values()), mode + ' gameplay')
        require(q['matchedRows'] == steps // 6 + 1, mode + ' sampling')
        require(q['allWorldPixelsEqual'] and len(q['images']) == count, mode + ' pictures')
        require(a['fullIndexes'] == e['fullIndexes'] and e['queries'] < a['queries'], mode + ' queries')
        for key in ['touches', 'guard', 'colliders', 'rigidBodies', 'travel', 'screenshotSteps']:
            require(a[key] == e[key], mode + ' ' + key)
        for arm in ['A', 'E']:
            s = q[arm]
            identity = (s['web'], s['launcher'])
            require(builds.setdefault(arm, identity) == identity, mode + ' build')
            common.add((s['observer'], s['engine']))
            require(s['mode'] == mode and s['errors'] == 0 and s['legacyKeys'] == 8, mode + ' input')
            require(s['quality'] == 2 and s['shadows'] and not s['adaptive'] and s['screen'] == [844,390], mode + ' quality')
            require(s['guard'] == [106,7784] and s['rigidBodies'] == 627, mode + ' guard')
            require(s['simSteps'] == 6 * s['scheduledCallbacks'] == steps and s['simSeconds'] == steps / 60, mode + ' clock')
            require(abs(s['simPerWall'] - s['simSeconds']/s['secondsWithCaptures']) < 0.000002, mode + ' elapsed')
            require(set(s['screenshotSteps']) == set(q['images']), mode + ' capture list')
            net = s['requests']
            require(net['enforced'] and net['checked'] >= 70 and not (net['foreign'] or net['failures'] or net['sockets']), mode + ' network')
        pixels = 0
        hud = {}
        for key, image in q['images'].items():
            require(image['step'] == a['screenshotSteps'][key], mode + ' capture step')
            for layer in ['rgba', 'png']:
                data = image[layer]
                require(data['n'] == 844 * 390 and 0 <= data['changed'] <= data['n'], mode + ' size')
                # Hashes refer to the original files. Two PNG encodings may decode identically.
                identical = data['hashes'][0] == data['hashes'][1]
                require(not identical or data['changed'] == 0, mode + ' file hash')
                if layer == 'rgba':
                    require(identical, mode + ' raw hash')
            require(image['rgba']['changed'] == image['rgba']['max'] == 0, mode + ' world')
            pixels += image['rgba']['n']
            if image['png']['changed']:
                hud[key] = image['png']['changed']
        require(q['allCompositePixelsEqual'] == (not hud), mode + ' UI')
        grouped[mode] = dict(sampledStates=q['matchedRows'], steps=steps, worldImages=count, equalWorldPixels=pixels,
            equalCompositeImages=count-len(hud), differentCompositePixelsByImage=hud,
            updates=a['fullIndexes'], queriesA=a['queries'], queriesE=e['queries'])
    require(len(common) == 1 and builds['A'] != builds['E'], 'identity')
    totals = {k:sum(row[k] for row in grouped.values()) for k in grouped['walk'] if k != 'differentCompositePixelsByImage'}
    return dict(routes=grouped, sumsOfRecordedWindows=totals)

if __name__ == '__main__':
    print(json.dumps(audit(), indent=2))
