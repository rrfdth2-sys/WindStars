"""Verify the original serial logs and retain only counters, GPU payloads and relative intervals."""
from datetime import datetime, timezone, timedelta
import json, re, sys
from pathlib import Path
from reduce import read, state
assert __debug__
root=Path(sys.argv[1])
def receipt(name, expected):
    base=root/name
    log=(root/(name+".log")).read_text()
    raw=read(base,"end")
    assert not raw["errors"] and not raw["end"]["error"] and not raw["end"]["lost"]
    start,=re.findall(r"^(\d\d:\d\d:\d\d) start "+re.escape(name)+r" \d+ \d+ 0$",log,re.M)
    finish,=re.findall(r"^(\d\d:\d\d:\d\d) end 0 \d+ \d+ 0$",log,re.M)
    assert "134 complete "+expected+" " in log and raw["mode"]==expected
    date=datetime.fromtimestamp((base/"init.json").stat().st_mtime,timezone.utc).date()
    def stamp(t):
        return datetime.combine(date,datetime.strptime(t,"%H:%M:%S").time(),timezone.utc)
    t0=stamp(start);t1=stamp(finish)
    if t1<t0:
        if stamp(start).timestamp()>(base/"init.json").stat().st_mtime:t0-=timedelta(days=1)
        else:t1+=timedelta(days=1)
    init=raw["init"]
    for s in (init["state"],raw["end"]["state"]):state(s)
    assert init["offline"] and init["fresh"] and not init["debug"] and init["dpr"]==1
    assert init["clips"]==28 and init["bone"]==65 and init["buffers"]==[True,True]
    assert init["prevented"] and not init["routable"] and init["switches"]>=2
    assert init["vehicles"]==5 and init["lifts"]==2
    inputs=raw["end"]["state"]["input"]
    assert inputs["down"]==inputs["up"]==1 and inputs["move"]==(8 if expected=="clock" else 2)
    fields="fresh offline dpr bodies colliders clips bone vehicles lifts buffers switches prevented routable".split()
    return dict(start=t0.isoformat(),end=t1.isoformat(),exit=0,otherProfilesAtStart=0,remainingProfiles=0,
                init={k:init[k] for k in fields},rightDragMoves=inputs["move"],endFrame=raw["end"]["state"]["f"]["serial"])
def evidence(side):
    base=root/("clock"+side)
    data=read(base,"measure");raw=read(base,"timed");meter=data["meter"]
    timed=read(root,"timing")[side];frames=timed["frames"]
    assert len(frames)==len(raw)==9
    first=frames[0]["serial"];last=frames[-1]["serial"]
    rows=[r for r in data["span"] if first<r[0]<=last]
    assert [r[0] for r in rows]==list(range(first+1,last+1))
    assert all(r[1]==r[3] and r[2]>0 for r in rows)
    stats=[];events=read(base,"trace")
    for k,(x,f) in enumerate(zip(raw,frames,strict=True)):
        original=read(base,"row-"+str(k))
        assert {j:v for j,v in x.items() if j!="us"}==original
        s=x["state"];z=state(s)
        assert z["serial"]==f["serial"] and z["draw"]==f["draw"] and z["tri"]==f["tri"]
        assert z["steps"]==z["fixed"] and s["input"]["move"]==k
        assert z["ownerSteps"]-raw[0]["state"]["f"]["ownerSteps"]==sum(r[1] for r in rows if r[0]<=z["serial"])
        stats.append({j:z[j] for j in ["serial","ownerSteps","fixed","solverCalls","programs","active","colliders"]})
        marks=[]
        for name in ("in","mirror","main","grade"):
            entry,=[e for e in events if e[0]==f"ws134.{k}.{name}"]
            marks.append(entry)
        assert len({e[3] for e in marks})==1
        cb,=[e for e in events if e[0]=="FireAnimationFrame" and e[3]==marks[0][3]
             and e[1]<=marks[0][1]<=marks[-1][1]<=e[1]+e[5]]
        stats[-1]["cpuUs"]=[e[2]-cb[2] for e in marks]+[cb[4]]
        stats[-1]["wallUs"]=[e[1]-cb[1] for e in marks]+[cb[5]]
        if side=="B":
            for t in ("before","after"):
                u=x[t]["control"]
                assert u["active"] and u["prepared"]==x[t]["table"]==64*u["count"]
                assert u["totalRows"]==438 and 0<u["rows"]<=438
    delta={key:raw[-1]["after"][key]-raw[0]["after"][key]
           for key in ("new","sub","slots","forge","table","returnIndex","tableCalls","newCalls","subCalls")}
    other={k:delta[k]-sum(r["bytes"][k] for r in frames[1:]) for k in delta}
    assert all(v>=0 for v in other.values())
    assert raw[-1]["after"]["table"]==meter["table"]
    return dict(columns=["serial","steps","rafMs","solverCalls","draw","tri"],continuous=rows,samples=stats,
                allIntervalsBytesAndCalls=delta,unsampledBytesAndCalls=other,tableRangesTexels=meter["history"])
sessions={name:receipt(name,"clock" if name!="pictures" else "pixels") for name in ["clockB","clockA","pictures"]}
assert len({json.dumps(v["init"],sort_keys=True) for v in sessions.values()})==1
assert sessions["clockB"]["end"]<=sessions["clockA"]["start"]
assert sessions["clockA"]["end"]<=sessions["pictures"]["start"]
record=dict(sessions=sessions,A=evidence("A"),B=evidence("B"))
print(json.dumps(record,ensure_ascii=False,indent=1))
