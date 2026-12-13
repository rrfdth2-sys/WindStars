#!/usr/bin/env python3
"""Zip only developer evidence and reproducible metadata, never source mesh
payloads, release artifacts, private paths, or full inventory binaries."""
import argparse
import hashlib
import json
from pathlib import Path
import re
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

root=Path(__file__).resolve().parent.parent
def sha(b):return hashlib.sha256(b).hexdigest()
def jsonb(d):return (json.dumps(d,ensure_ascii=False,sort_keys=True,indent=2)+"\n").encode()
def verified(path,digest):
    b=path.read_bytes()
    if sha(b)!=digest:raise ValueError("verified item differs: "+path.name)
    return b
def make(path,files):
    files=dict(files)
    files["SHA256SUMS.txt"]="".join(sha(b)+"  "+n+"\n" for n,b in sorted(files.items())).encode()
    with ZipFile(path,"x") as out:
        for n,b in sorted(files.items()):
            assert ".." not in n and not n.startswith("/") and "\\" not in n
            p=ZipInfo(n,(2026,12,13,12,0,0))
            out.writestr(p,b,compress_type=ZIP_DEFLATED,compresslevel=7)
    with ZipFile(path) as out:
        assert out.testzip() is None and set(out.namelist())==set(files)
        assert all(out.read(n)==content for n,content in files.items())
    print(path.name,path.stat().st_size,sha(path.read_bytes()))
def main():
    p=argparse.ArgumentParser()
    p.add_argument("stage",type=Path);p.add_argument("visual",type=Path);p.add_argument("delivery",type=Path)
    p.add_argument("--studio-shots",type=Path)
    a=p.parse_args()
    idx=(a.stage/"index.json").read_bytes()
    vis=json.loads((a.visual/"visual.json").read_bytes())
    reviews=vis["verified"]
    assert vis["catalogSha256"]==sha(idx) and len(reviews)==531 and not vis["rejects"]
    a.delivery.mkdir(parents=True,exist_ok=True)
    views={}
    for sheet in vis["sheetFiles"]:
        name=sheet["path"]
        assert re.fullmatch(r"\d\d-[a-z0-9-]+\.(png|jpg)",name)
        views["contact-sheets/"+name]=verified(a.visual/"sheets"/name,sheet["sha256"])
    if a.studio_shots:
        for n in ("studio-second-pack.png","studio-incremental.png","studio-vendor-pack.png"):
            photo=a.studio_shots/n
            if photo.is_file():views["studio/"+n]=photo.read_bytes()
    files={}
    for r in reviews:
        assert re.fullmatch(r"[a-f0-9]{24}\.webp",r["path"])
        pic=a.visual/"thumbs"/r["path"]
        files["thumbs/"+r["path"]]=verified(pic,r["sha256"])
    info={"readme":"Technical review evidence. No runtime approval or game install.",**vis}
    html="""<!doctype html>
<html lang="zh-CN"><meta charset=utf-8><meta name=viewport content="width=device-width">
<title>WindStars E10-B · 实拍证据</title>
<style>body{background:#132433;color:#e8eef5;font:16px system-ui;margin:6vw}a{color:#ffe1ab}li{margin:.7em 0}p{max-width:42em}</style>
<h1>WindStars　星图工坊</h1><h2>E10-B · 531 件可核对源模型</h2>
<p>真模型 WebGL2 渲染，供技术与美术审阅；不等于准入。没有地图、游戏包、批准规则或全库二进制。</p>
<ul>"""+ "".join('<li><a href="'+n+'">'+n.replace('contact-sheets/','照片 · ').replace('studio/','工坊 · ')+'</a></li>' for n in sorted(views)) + '</ul><p><a href="E10B_ASSET_PRODUCTION.md">操作说明</a> · <a href="catalog-evidence.json">素材测量</a></p></html>'
    bundle={**views,"index.html":html.encode(),
       "E10B_ASSET_PRODUCTION.md":(root/"docs/E10B_ASSET_PRODUCTION.md").read_bytes(),
       "catalog-evidence.json":idx,"visual-evidence.json":jsonb(info)}
    for path in sorted((root/"checks/e10b").iterdir()):
        if re.fullmatch(r"[a-z0-9-]+\.(txt|json)",path.name):
            bundle["checks/"+path.name]=path.read_bytes()
    make(a.delivery/"WindStars-E10B-Asset-Review.zip",bundle)
    make(a.delivery/"WindStars-E10B-531-Previews.zip",{
       **files,"catalog-evidence.json":idx,"visual-evidence.json":jsonb(info),
       "README.txt":("Developers only. 531 actual source model images and their metadata. "
                      "No GLB/PNG texture library, no game build and no approved candidate IDs.\n").encode()
    })

if __name__=="__main__":main()
