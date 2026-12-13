#!/usr/bin/env python3
"""Negative/dry-run checks on developer workspaces only."""
import argparse
import importlib.util
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile

here=Path(__file__).resolve().parent
def module(name,path):
    s=importlib.util.spec_from_file_location(name,path)
    m=importlib.util.module_from_spec(s);s.loader.exec_module(m);return m
imp=module("e10b_guard",here.parent/"tools/e10b-incremental.py")
glb=module("e10b_glb_guard",here.parent/"tools/e10b-glb.py")
fixtures=module("e10b_fixtures",here/"e10b-fixtures.py")
p=argparse.ArgumentParser();p.add_argument("nature",type=Path);p.add_argument("stage",type=Path)
args=p.parse_args()
with TemporaryDirectory() as temp:
    t=Path(temp); license_path="License_Standard.txt"
    with ZipFile(args.nature) as source:
        license_bytes=source.read(license_path)
        data={license_path:license_bytes}
        wanted=["Fern_1","CommonTree_1"]
        for hero in wanted:
            raw="glTF/"+hero+".gltf"
            data[raw]=source.read(raw)
            doc=imp.read_json(data[raw])
            for r in doc["buffers"]+doc.get("images",[]):
                data["glTF/"+r["uri"]]=source.read("glTF/"+r["uri"])
    data["glTF/broken.gltf"]=b"{ invalid synthetic }"
    raw=t/"raw.zip"; fixtures.write(raw,data)
    proven={"namespace":"qtn","pack":"guard-sample","author":"Quaternius","url":"https://quaternius.com/"}
    x=imp.merge(raw,t/"guards","low",proven)
    assert [x[k] for k in ("healthyCommitted","quarantined","runtimeNewApproved")]==[1,2,0]
    assert sorted(r["key"] for r in x["quarantine"])==["CommonTree_1","broken"]
    assert any("budget" in q["reason"] for q in x["quarantine"])
    assert all(c["id"].endswith("Fern_1") for c in x["commits"])
    before=imp.intake.hashfile(t/"guards/state.json")
    invalid={**data,license_path:b"Not licensed for this use"}
    bad=t/"wrong-license.zip"; fixtures.write(bad,invalid)
    try:imp.merge(bad,t/"guards","low",proven)
    except ValueError as e:assert "license" in str(e)
    else:raise AssertionError("unknown license accepted")
    abrupt=t/"unsafe-entry.zip"; fixtures.write(abrupt,{**data,"../unsupported.txt":b"invalid synthetic entry"})
    try:imp.merge(abrupt,t/"guards","low",proven)
    except ValueError as e:assert "path" in str(e)
    else:raise AssertionError("invalid ZIP layout accepted")
    assert imp.intake.hashfile(t/"guards/state.json")==before
    single=t/"Fern_1.glb"
    glb.export(args.stage,"qtn:nature:Fern_1",single)
    whole=t/"licensed-glb.zip";fixtures.write(whole,{license_path:license_bytes,"Fern_1.glb":single.read_bytes()})
    y=imp.merge(whole,t/"glb-state","review",proven)
    assert y["healthyCommitted"]==1 and y["quarantined"]==0
    normal=imp.read_json((args.stage/"index.json").read_bytes())
    shape=next(x["geometrySha256"] for x in normal["rows"] if x["id"]=="qtn:nature:Fern_1")
    assert y["commits"][0]["geometrySha256"]==shape
    print("PASS raw CC0 glTF/GLB; malformed and over-budget peers quarantined; unstaged publisher/unsafe archive refused without state mutation")
