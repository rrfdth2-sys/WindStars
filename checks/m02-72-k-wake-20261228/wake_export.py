"""Private extraction for the bounded empty-car call. Never export a world dump.
Use after extract.py. The target artifacts must not exist yet.
"""
import json
import sys
from pathlib import Path
from audit import SHA, WEB
from extract import common, archive, emit
from wake_check import INTERVALS, STEPS, verify

assert __debug__


def capture(folder, full):
    x,t = common(folder,'wake',4350)
    rows = folder/'steps.local.jsonl'
    samples = folder/'frames.local.jsonl'
    steps = list(map(json.loads,rows.read_bytes().splitlines()))
    frames = list(map(json.loads,samples.read_bytes().splitlines()))
    assert t['frames']==[f['n'] for f in frames]==STEPS and len(steps)==4350
    for i,r in enumerate(steps,1):
        n,masked,activated,invalid,restored,bypass,remaining,inner,age,moving,y,active = r
        assert n==restored==inner==i and masked==remaining and active==106 and bypass==0
        assert [masked,activated,invalid]==next(a[2:] for a in INTERVALS if a[0]<=i<=a[1])
        assert masked+activated+invalid==8208 and age==max(0,n-150) and moving==max(0,n-2264)
        assert (y is None)==(i<5)
    for f in frames:
        row = steps[f['n']-1]
        assert row[1:4]==f['after'][:3] and row[8:11]==[f['age'],f['motion'],f['solvedPosition'][1]]
    web = [r for r in archive(full) if r['n']<=4350]
    assert [r['n'] for r in web]==list(range(12,4351,6))
    matches = [0]*4
    for w in web:
        row = steps[w['n']-1]
        other = [w['masked'],w['tide']['age'],(w['lift'] or {}).get('movingSteps',0),w['tide']['position']['y']]
        actual = [row[1],*row[8:11]]
        assert actual==other,(w['n'],actual,other)
        matches = [count+int(a==b) for count,a,b in zip(matches,actual,other)]
    x.update({k:t[k] for k in ('startBand','bodyHalf','startFoot','checked25','start','forward','targets',
               'boundaryIds','intervals','moving','maxStepGap','occupiedWest','inner','stop')})
    x.update(frames=frames,rowsHash=SHA(rows),samplesHash=SHA(samples),
             web=dict(record=WEB,samples=len(web),first=web[0]['n'],last=web[-1]['n'],
                      sameMasked=matches[0],sameAge=matches[1],sameMoving=matches[2],sameBodyY=matches[3]))
    verify(x)
    return x


if __name__=='__main__':
    folder,full,out = map(Path,sys.argv[1:])
    x = capture(folder,full)
    frames = x.pop('frames')
    # Every published frame is the original numeric observation. Check the
    # parse round-trip and publish these twelve only, in their original bytes.
    raw = (folder/'frames.local.jsonl').read_bytes()
    assert list(map(json.loads,raw.splitlines()))==frames and len(frames)==12
    assert not (out/'wake.json').exists()
    with (out/'frames.jsonl').open('xb') as f:
        f.write(raw)
    emit(out/'wake.json',x)
    print(len(frames),'observed steps,',len(raw),'bytes,',x['web'])
