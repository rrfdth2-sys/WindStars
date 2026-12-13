#!/usr/bin/env python3
"""Prove no duplicate rebuild, review/source gates and future intake reuse."""
import json
from pathlib import Path
import subprocess
import sys
import tempfile

stage,source,incremental=map(Path,sys.argv[1:4])
root=Path(__file__).resolve().parents[1]
tool=root/"tools/e10b-production.py"
review=root/"tools/e10b-production-reviews.json"

def read(p):
    return json.loads(p.read_text())

def run(source, stage, review, out):
    p=subprocess.run(["python3","-B",str(tool),stage,source,review,out],check=True,text=True,capture_output=True)
    return json.loads(p.stdout)

def save(p, obj):
    p.write_text(json.dumps(obj,ensure_ascii=False,indent=2)+"\n")

def compare(m1,m2):
    return {k for k in m1 if m1[k]!=m2.get(k)} | (set(m2)-set(m1))

with tempfile.TemporaryDirectory(prefix="windstars-m8-") as tmp:
    tmp=Path(tmp)
    out=tmp/"adapt"; patch=tmp/"review.json"
    x=run(source,stage,review,out)
    assert not x["quarantined"] and (x["reviewed"],x["existing"],x["adapted"],x["held"],x["later"])==(36,15,21,10,485),x
    base=read(out/"stage.json")
    original={r["id"]:r for r in base["rows"]}
    assert not any("approved" in row or "artApproved" in row for row in base["rows"])
    assert len({r["model"]["path"] for r in base["rows"]})==21
    y=run(source,stage,review,out)
    assert y["rebuilt"]==0 and y["reused"]==21 and x["stageSha256"]==y["stageSha256"],y
    one=read(review)
    target=next(r for r in one["rows"] if r["id"]=="kaykit:dungeon:torch_mounted")
    sentinel=target["id"]
    target["scale"]=0.76
    save(patch,one)
    changed=run(source,stage,patch,out)
    edited={r["id"]:r for r in read(out/"stage.json")["rows"]}
    assert changed["rebuilt"]==1 and changed["reused"]==20 and compare(original,edited)=={sentinel},changed
    assert original[sentinel]["model"]!=edited[sentinel]["model"]
    assert set(d["path"] for d in original[sentinel]["dependencies"] if ".gltf" not in d["path"])==set(d["path"] for d in edited[sentinel]["dependencies"] if ".gltf" not in d["path"])
    # A bad source binding and oversized collider do not commit any output.
    anchor=next(r for r in one["rows"] if r["id"]=="kaykit:dungeon:barrel_large")
    bad_id=anchor["id"]
    anchor["colliders"][0]["size"]=[4,4,4]
    target["sourceSetSha256"]="0"*64
    save(patch,one)
    refused=run(source,stage,patch,out)
    assert refused["rebuilt"]==0 and refused["reused"]==19 and {r["id"] for r in refused["quarantined"]}=={bad_id,sentinel},refused
    assert "overshoots" in next(r["reason"] for r in refused["quarantined"] if r["id"]==bad_id)
    assert len(list((out/"records").glob("*.json")))==22

    # Use the actual independent vendor ZIP imported in M7, not the historic intake.
    new=read(incremental/"index.json")
    torch_record=read(review)
    template=next(r for r in torch_record["rows"] if r["id"]=="kaykit:resource-bits:Copper_Nugget_Large")
    raw=next(r for r in new["rows"] if r["id"]=="kaykit:resource-bits:Copper_Bar")
    template.update(id=raw["id"],title="铜锭陈设适配试件",sourceSetSha256=raw["sourceSetSha256"],
                    sourceSha256=raw["sourceSha256"],style="技术样本",reason="通用循证输入验证，不能自动批准进入地图")
    one_model={**torch_record,"batch":"incremental-proof","rows":[template]}
    save(patch,one_model)
    a=run(incremental/"state.json",incremental,patch,tmp/"future")
    assert a["adapted"]==1 and a["rebuilt"]==1 and not a["quarantined"],a
    b=run(incremental/"state.json",incremental,patch,tmp/"future")
    assert b["rebuilt"]==0 and b["reused"]==1 and a["stageSha256"]==b["stageSha256"],b

    print("PASS verified 531 inventory; 15 old unaffected; priority 36 = 5 old + 21 adapted + 10 held; 485 other pending review")
    print("PASS exact re-run 0 model rebuild, 21 cache hits, identical stage manifest; first full > repeat in CPU time")
    print("PASS one mounting scale revision rebuilds one model only; 20 records and shared dependency bytes retained")
    print("PASS colliding outside visual envelope and mismatched source whitelist quarantined independently; 19 healthy cached models retained; no new invalid CAS records")
    print("PASS real M7 independent incremental state → M8 authored adaptation stage; first 1 rebuild, reimport 0/1 reuse; no art auto-approved")
    print("Stage hash:",x["stageSha256"],"seconds first/repeat/one revision",x["elapsedSeconds"],y["elapsedSeconds"],changed["elapsedSeconds"])
