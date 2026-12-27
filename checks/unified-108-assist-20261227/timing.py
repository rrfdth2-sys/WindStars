"""Counterfactual click timing on the one browser release only. No terrain or exit verdict."""
import json,sys
from physics import TARGET,approach
from web import j,save,one,near,root

def sweep(where):
    w=j(where/'touch.json')
    up=one(w['inputs'],'pointerup','forward')
    tap=one(w['inputs'],'click','trial')
    actual=tap[0]-up[0]
    measured=next(e for e in w['events'] if e['name']=='stopped0')['train'][1]
    s,v=up[9]
    attempts=[]
    for delay in range(600):
        remaining=TARGET-s
        threshold=.75+v*v/4
        if remaining<threshold:
            rejected=dict(delay=delay,s=s,v=v,gap=remaining,minimum=threshold)
            try:list(approach(s,v))
            except AssertionError:break
            raise AssertionError('stale offer accepted by replay')
        assert 0<v<=3.1 and threshold<=remaining<=9
        history=list(approach(s,v))
        result=history[-1][0]
        if delay==actual:
            near(s,tap[9][0]);near(v,tap[9][1]);near(result,measured)
        attempts.append(dict(delay=delay,s=s,v=v,gap=remaining,minimum=threshold,ticks=len(history),predictedM=result))
        v=max(0,v-(.19+.072*v)/60)
        s+=v/60
    else:raise AssertionError('no end of offer')
    assert 0<actual<len(attempts) and rejected['delay']==len(attempts)
    series=[r['predictedM'] for r in attempts]
    return dict(scope='Flat dry model, same release and default setting. Only one real click. No ground or transfer prediction.',
        anchor=up[0],actualDelay=actual,measuredStopM=measured,modeledDelays=len(attempts),
        predictedBoundsM=[min(series),max(series)],extraStepsAfterClick=len(attempts)-1-actual,
        examples=[attempts[i] for i in sorted(set([0,24,36,37,actual,90,120,len(attempts)-1]))],
        firstOutsideDistanceRule=rejected)
if __name__=='__main__':
    result=sweep(root)
    if len(sys.argv)>1:save(root/'timing.json',result)
    else:assert result==j(root/'timing.json')
    print(json.dumps(result,indent=2))
