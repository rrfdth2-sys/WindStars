#!/usr/bin/env python3
"""Run the existing Studio + game low-risk fixture in a disposable checkout.

The proof-only manifest must never enter a git tree or a production export.
It stages only selected rows, never the source inventory or art candidates.
Run from the source checkout with a local CHROMIUM setting as needed.
"""
import argparse
import hashlib
import json
import re
from pathlib import Path
import shutil
import subprocess
import tempfile

ROOT=Path(__file__).resolve().parents[1]
def read(p):return json.loads(p.read_bytes())
def put(p,data):p.write_text(json.dumps(data,ensure_ascii=False,indent=2)+"\n",encoding="utf8")
def run(stage,recipe,out,revision):
    q=read(recipe)
    choices={"windstars.e10b.cohort-fixture.1":"tests/e10b-environment-cohort.mjs",
             "windstars.e10b.frame-fixture.1":"tests/e10b-frame-qa.mjs",
             "windstars.e10b.rail-fixture.1":"tests/e10b-rail-qa.mjs",
             "windstars.e10b.facade-fixture.1":"tests/e10b-facade-qa.mjs"}
    main=choices[q["schema"]]
    minimal=2 if q["schema"]=="windstars.e10b.cohort-fixture.1" else 1
    raw_stage=read(stage/"stage.json")
    stage_rows={p["id"]:p for p in raw_stage["rows"]}
    assert revision=="HEAD" or re.fullmatch(r"[a-f0-9]{7,40}",revision),"expected an exact source revision"
    limit=60 if q["schema"]=="windstars.e10b.cohort-fixture.1" else 12
    assert minimal<=len(q["rows"])<=limit and len(set(p["id"] for p in q["rows"]))==len(q["rows"])
    if sum(p["id"] in stage_rows for p in q["rows"])<minimal:
        raise ValueError("not enough eligible assets for this live fixture; inspect the staged quarantine rows")
    out.mkdir(parents=True,exist_ok=True)
    with tempfile.TemporaryDirectory(prefix="proof-only-",dir=out) as name:
        path=Path(name)
        git=subprocess.Popen(["git","archive","--format=tar",revision],cwd=ROOT,stdout=subprocess.PIPE)
        with git.stdout as tar:
            subprocess.run(["tar","-xf","-","-C",str(path)],stdin=tar,check=True)
        if git.wait()!=0:raise RuntimeError("git archive failed")
        for f in (main,"tests/e10b-environment-metrics.ts",*(
            ("tests/e10b-facade-metrics.ts",) if q["schema"]=="windstars.e10b.facade-fixture.1" else ())):
            shutil.copyfile(ROOT/f,path/f)
        (path/"node_modules").symlink_to(ROOT/"node_modules",target_is_directory=True)
        # Reuse the locally built baseline binaries; never reacquire source ZIPs.
        static=("liora.glb","pavilion-far.glb","pavilion.glb","scenery.glb","strokes.ktx2",
                "basis/basis_transcoder.js","basis/basis_transcoder.wasm")
        for rel in static:
            src=ROOT/"public"/rel
            if not src.is_file() or src.is_symlink():raise ValueError("run npm run assets before QA: "+rel)
            shutil.copyfile(src,path/"public"/rel)
        outdir=path/".studio-build/e10b-assets/objects"
        outdir.mkdir(parents=True)
        rows=[]
        for p in q["rows"]:
            item=stage_rows.get(p["id"])
            if not item:continue
            for ref in item["dependencies"]:
                f=ref["path"];src=stage/"objects"/f
                if src.is_symlink() or src.stat().st_size!=ref["bytes"] or hashlib.sha256(src.read_bytes()).hexdigest()!=f.split(".")[0]:
                    raise ValueError("wrong staged proof dependency "+f)
                d=outdir/f
                if not d.exists():shutil.copyfile(src,d)
            layers=p["layers"] if "layers" in p else [p["layer"]]
            assert all(layer in ("L0","L-1") for layer in layers)
            rows.append({**item,"layers":layers,"proofOnly":True})
        put(path/"src/resources/e10b-approved.json",{"schema":"windstars.e10b.approved.1","rows":rows})
        subprocess.run(["python3","-B","tests/e10b-proof-project.py",str(stage/"stage.json"),str(out/"base-fixture.json")],cwd=path,check=True)
        subprocess.run(["node",main,str(recipe),str(out/"base-fixture.json"),str(stage),str(out)],cwd=path,check=True)
def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("stage",type=Path)
    parser.add_argument("recipe",type=Path)
    parser.add_argument("out",type=Path)
    parser.add_argument("--revision",default="HEAD")
    a=parser.parse_args()
    run(a.stage.resolve(),a.recipe.resolve(),a.out.resolve(),a.revision)
if __name__=="__main__":main()
