"""Independent 60 Hz replay on the verified flat segment only. No game state access."""
from math import sqrt,isfinite
TARGET=80.030182
def approach(s,v,chosen=3.1):
    assert .5<=chosen<=3.1 and isfinite(s) and 0<abs(v)<=3.1
    direction=1 if v>0 else -1
    magnitude=abs(v);pressure=0;park=False
    assert .75+magnitude*magnitude/4 <= (TARGET-s)*direction <= 9
    for i in range(1,1501):
        remaining=(TARGET-s)*direction
        drag=.19+.072*magnitude
        if remaining<=magnitude*(.115+magnitude/5.08):park=True
        if park:
            pressure=min(1,pressure+1/60/.23)
            accel=0;brake=2.35*pressure
        else:
            cap=min(chosen,1.5,sqrt(.25+1.6*max(0,remaining-.6)))
            # The one-tick rider envelope requests the stock safety brake
            # when even coasting would be above the selected limit.
            brake=2.35 if magnitude-drag*(1/60)>cap else 0
            accel=1.38 if magnitude+(1.38-drag)*(1/60)<=cap and not brake else 0
        magnitude=max(0,magnitude+accel*(1/60)-(drag+brake)*(1/60))
        s+=direction*magnitude*(1/60)
        yield s,direction*magnitude,park
        if not magnitude:
            assert park and abs(s-TARGET)<.02
            return
    raise AssertionError('No natural rest on surveyed straight')
