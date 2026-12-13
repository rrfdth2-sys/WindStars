#!/usr/bin/env python3
"""Prepare only the genuinely altered textures for paired real WebGL review."""
from pathlib import Path
import argparse, json, hashlib

TARGETS = (
    "qtn:nature:Pebble_Round_1",
    "qtn:nature:Pebble_Square_2",
    "qtn:nature:Rock_Medium_2",
)
def create(normalized,adapted,out,targets=TARGETS):
    stage={r["id"]:r for r in json.loads((normalized/"index.json").read_text())["rows"]}
    art={r["id"]:r for r in json.loads((adapted/"stage.json").read_text())["rows"]}
    for label in ("before","after"):
        d=out/label
        (d/"models").mkdir(parents=True); (d/"objects").mkdir()
        rows=[]
        for ident in targets:
            template=dict(stage[ident])
            adaptedRow=art[ident]
            assert any(a["sourcePixels"]!=a["pixels"] for a in adaptedRow["textures"])
            if label=="after":
                raw=adaptedRow["model"]["path"]
                doc=json.loads((adapted/"objects"/raw).read_bytes())
                for r in doc.get("buffers",[])+doc.get("images",[]):
                    r["uri"]="../objects/"+r["uri"]
                payload=json.dumps(doc,sort_keys=True,separators=(",",":")).encode()
                targetDigest=hashlib.sha256(payload).hexdigest()
                template.update(bounds=adaptedRow["dimensions"],preview={"path":"models/"+targetDigest[:24]+".gltf","sha256":targetDigest},
                    artifactObjects=[one["path"] for one in adaptedRow["dependencies"] if one["path"]!=raw],
                    technicalStage="paired comparison only; no promotion")
                cache=adapted
            else:
                payload=(normalized/template["preview"]["path"]).read_bytes()
                cache=normalized
            (d/template["preview"]["path"]).write_bytes(payload)
            for name in template["artifactObjects"]:
                b=(cache/"objects"/name).read_bytes()
                assert name.split(".")[0]==hashlib.sha256(b).hexdigest()
                existing=d/"objects"/name
                if existing.exists():assert existing.read_bytes()==b
                else:existing.write_bytes(b)
            rows.append(template)
        (d/"index.json").write_text(json.dumps({"schema":"windstars.e10b.stage.1","rows":rows},ensure_ascii=False))
if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("normalized",type=Path);p.add_argument("adapted",type=Path);p.add_argument("output",type=Path)
    p.add_argument("--id",action="append",dest="ids",help="test only selected, actually changed textures")
    q=p.parse_args()
    create(q.normalized,q.adapted,q.output,q.ids or TARGETS)
