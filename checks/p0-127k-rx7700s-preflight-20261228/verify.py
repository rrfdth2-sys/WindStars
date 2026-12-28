"""Check the archived decision, including deliberate rejection tests. Offline only."""
import copy
import json
from pathlib import Path

import inputs as pins
import surface as past


def check(r):
    must = pins.require
    must(r['schema'] == 'windstars.p0-127k.rx7700s.hold.v1' and r['status'] == 'HOLD', 'status')
    g = r['gate']
    must(g['ac'] is True and g['idleSeconds'] >= g['minIdleSeconds'] == 1200, 'AC or idle')
    must(g['minAvailableBytes'] == 6 * 2**30 and g['stopAtOrBelowBytes'] == 4 * 2**30, 'limits')
    must(0 < g['availableBytes'] < g['minAvailableBytes'] and g['launch'] is False, 'memory')
    must(g['gpuCompetition'] == 'NOT CHECKED' and g['gpuSamples'] == 0, 'GPU status')
    last = r['lastSnapshot']
    must(last['ac'] is True and last['idleSeconds'] >= 1200
         and 0 < last['availableBytes'] < g['minAvailableBytes'], 'closing snapshot')
    w = r['workspace']
    must(w['directories'] > 0 and w['archives'] > 0 and w['baselineLauncher'] == 1, 'scope')
    must(not any(w[k] for k in ('errors', 'motionFile', 'buildFile', 'archiveMotion',
                                'archiveBuild', 'candidateLauncher', 'archiveCandidateLauncher',
                                'candidateManifest')), 'workspace')
    a = r['local']['baseline']
    must((a['web'], a['launcher'], a['runtime']) == (pins.WEB['A'], pins.LAUNCH['A'], pins.RUNTIME),
         'A identity')
    must((a['guard'], a['observer'], a['guide']) == (pins.GUARD, pins.OBSERVER, pins.ROAD), 'observer')
    must((a['entries'], a['sums'], a['zip']) == (126, pins.SUMS, pins.ZIP), 'A delivery')
    s = r['local']['coach']
    must(s['files'] == 849 and not s['matchesA'] and s['sha256'] != pins.A and
         s['missing'] == ['src/world/p0-motion83.ts', 'tools/m04-69.mjs'], 'source mismatch')
    b = r['build']
    must(all(b[k] is False for k in ('localSourceVerified', 'privateTransferAttempted',
                                     'patchesApplied', 'builtHere')), 'build status')
    c = r['receiptOnly']
    must(c['sourceChain'] == [dict(files=854, source=pins.A)] + [
        dict(files=854, source=root, patch=name, sha256=h)
        for root, (name, h) in zip((pins.M, pins.K), pins.PATCHES)], 'patch order')
    must(c['reverse'] == pins.A and c['uniqueTargets'] == len(pins.PATHS), 'path union')
    checks = c['patchChecks']
    must([(p['patch'], p['sha256']) for p in checks] == pins.PATCHES and
         all(p['match'] is True for p in checks), 'patch integrity')
    must(c['extraFlags'] == {'VITE_WS_PRIVATE_P0_RAIL_127': '1',
                             'VITE_WS_PRIVATE_P0_TIDE_127K': '1'}, 'extra flags')
    must((c['webK'], c['launcherK']) == (pins.WEB['K'], pins.LAUNCH['K']), 'K identity')
    now = r['observedNow']
    must(now['frames'] == [0, 0, 0] and now['starts'] == 0 and now['nativeReplay'] is False, 'starts')
    must(all(now[k] == 'NOT RUN' for k in ('underground', 'summon', 'surface'))
         and now['fullWeb'] == 'HOLD', 'run scope')
    for k in ('screenFps', 'rafFps', 'frameMsP50P95', 'fixedSteps', 'simulatedSeconds',
              'simPerWallSecond', 'routeWallSeconds', 'gpu3DPct', 'cpuPct', 'drawCalls',
              'triangles', 'visualParity'):
        must(now[k] is None, 'unsupported measurement')
    old = r['historicalOnly']
    must(old['scope'] == 'HISTORICAL_SURFACE_ONLY' and old['rowsSha256'] == past.ROWS and
         old['traceSha256'] == past.TRACE, 'historical source')
    must((old['frameCount'], old['fixedSteps'], old['hostSamples']) == (158, 946, 49), 'history')
    must(old['rafFps'] == round(1000 * old['frameCount'] / old['rafMs'], 5) and
         old['simPerWindowSec'] == round(1000 * old['fixedSteps'] / (60 * old['windowMs']), 5),
         'historical rates')


def test(r):
    check(r)
    negatives = [
        ('gate', 'availableBytes', 6 * 2**30),
        ('gate', 'gpuCompetition', 'PASS'),
        ('workspace', 'candidateLauncher', 1),
        ('receiptOnly', 'sourceChain', list(reversed(r['receiptOnly']['sourceChain']))),
        ('receiptOnly', 'extraFlags', {'VITE_WS_PRIVATE_P0_RAIL_127': '1'}),
        ('receiptOnly', 'webK', pins.WEB['A']),
        ('observedNow', 'rafFps', r['historicalOnly']['rafFps']),
        ('observedNow', 'visualParity', True),
        ('observedNow', 'routeWallSeconds', 0),
        ('historicalOnly', 'simPerWindowSec', 1),
    ]
    for group, key, value in negatives:
        broken = copy.deepcopy(r)
        broken[group][key] = value
        try:
            check(broken)
        except ValueError:
            continue
        raise ValueError('accepted invalid record at ' + group + '.' + key)
    print(f'HOLD consistent. Rejected {len(negatives)} invalid records. No new benchmark.')


if __name__ == '__main__':
    test(json.loads(Path(__file__).with_name('hold.json').read_bytes()))
