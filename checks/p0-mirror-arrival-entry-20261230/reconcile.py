"""Reconcile only the archived first two work rows and their next timestamps. No engine invocation."""
from pathlib import Path
import itertools,csv,json,sys,hashlib
assert __debug__
default=Path(__file__).resolve().parent.parent/'p0-mirror-arrival-20261230'
def reconstruct(b=default):
    pins={'arrival.csv':'c50b4cc1be9a35f9e32a2be739cbe44cbbea8533c7fb1fcd75c19e294c4f50c7',
          'evidence.json':'678c39e6ae6aa0747a34210ef7fa731c6aa83f0c982d7ceb06075853bdc8f9f6'}
    for name,h in pins.items():assert hashlib.sha256((b/name).read_bytes()).hexdigest()==h
    with (b/'arrival.csv').open(newline='')as f:
        rows=[{k:int(v)if v else None for k,v in r.items()}for r in itertools.islice(csv.DictReader(f),3)]
    ev=json.loads((b/'evidence.json').read_bytes());e=ev['reports']['complete'];n=ev['native']
    assert n['mode']=='native-cpu' and n['scheduler']=='host-monotonic' and not n['drawOrTriangles']
    assert e['gpu']=='unknown' and e['unpaired']==0 and e['quality']==[2,2]
    def us(v):return round(v*1000)
    def check(a,b):assert abs(a-b)<=1,(a,b)
    first,second,third=rows
    check(first['frameUs'],us(e['first']['workMs']));check(second['rafUs'],us(e['nextRafMs']))
    check(first['rafUs'],us(e['first']['intervalMs']))
    check(first['stampUs']+us(e['anchorToStartMs']),first['rafUs'])
    check(first['enteredUs']-us(e['confirm']['ms']),us(e['first']['meterAfterConfirmMs']))
    check(first['startUs']+first['frameUs'],us(e['firstRelativeMs']['workEnd']))
    assert first['previousFrameUs']is None and n['after']==first['step0'] and n['after']-n['before']==e['confirm']['steps']==1
    def split(r,nxt):
        assert r['step1']==nxt['step0'] and r['fixed']==r['steps']==r['solverCalls']==r['outerFixed']==r['step1']-r['step0']==6
        assert r['draw']==r['tri']==r['queryStepUs']==r['queryOtherUs']==r['queryStepCalls']==r['queryOtherCalls']==0
        assert nxt['previousFrameUs']==r['frameUs'] and nxt['stampUs']-r['stampUs']==nxt['rafUs']
        # The pre-submit remainder combines setup before simBegin with the region after simEnd.
        inside=dict(sim=r['simUs'],untimedBeforeSubmit=r['renderAtUs']-r['startUs']-r['simUs'],
            emptySubmit=r['renderUs'],meterTail=r['startUs']+r['frameUs']-r['renderAtUs']-r['renderUs'])
        assert sum(inside.values())==r['frameUs']
        gap=dict(stampToMeter=r['enteredUs']-r['stampUs'],meterToStart=r['startUs']-r['enteredUs'],
             work=r['frameUs'],workEndToNextStamp=nxt['stampUs']-r['startUs']-r['frameUs'])
        assert sum(gap.values())==nxt['rafUs']
        assert min([*gap.values(),*inside.values()])>=0
        # Independent, overlapping measurements. Do not add these to the phase breakdown.
        nested=dict(worldStep=r['rapierUs'],solver=r['solverUs'],queryStep=r['queryStepUs'],queryOther=r['queryOtherUs'],
             worldStepLessSolverAndStepUpdate=r['rapierUs']-r['solverUs']-r['queryStepUs'],
             simLessWorldStep=r['simUs']-r['rapierUs'],ownerQueryCount=r['queries'])
        outer=dict(wall=r['outerWallUs'],thread=r['outerThreadUs'],wallMinusThread=r['outerWallUs']-r['outerThreadUs'],
            wallMinusWork=r['outerWallUs']-r['frameUs'],nextIntervalMinusWall=nxt['rafUs']-r['outerWallUs'])
        assert outer['nextIntervalMinusWall']+outer['wallMinusWork']==nxt['rafUs']-r['frameUs']
        rest=r['frameUs']-r['simUs']-r['renderUs']
        return dict(i=r['i'],workUs=r['frameUs'],nextIntervalUs=nxt['rafUs'],workPartsUs=inside,
           outsideSimAndSubmitUs=rest,unassignedPercent=round(100*rest/r['frameUs'],6),
           nextIntervalPartsUs=gap,workShareOfNextIntervalPercent=round(100*r['frameUs']/nxt['rafUs'],6),
           nextIntervalMinusWorkUs=nxt['rafUs']-r['frameUs'],overlappingStepUsAndQueryCount=nested,
           overlappingOuterUs=outer,steps=r['steps'],dtUs=r['dtUs'])
    a=split(first,second);b2=split(second,third)
    delta={k:a['workPartsUs'][k]-v for k,v in b2['workPartsUs'].items()}
    assert sum(delta.values())==first['frameUs']-second['frameUs']
    return dict(base='ac1ba9a4a4dde76fe621b6e6202b7032c91151b3',pins=pins,
      source='existing CPU adapter, no draw or GPU timings',inputRowsUsed=3,workRowsCompared=2,clockUnit='rounded microseconds',
      confirmOutsideWorkUs=us(e['confirm']['ms']),firstIntervalUs=first['rafUs'],workRows=[a,b2],
      firstMinusSecondWorkUs=sum(delta.values()),firstMinusSecondPartsUs=delta,
      independentCausesMeasured=False,gpu='unknown')
if __name__=='__main__':
    print(json.dumps(reconstruct(Path(sys.argv[1]) if len(sys.argv)>1 else default),indent=2))
