"""Publish the verified WindStars BGM candidate archive using locally authenticated gh.
Usage: python tools/assets/publish_bgm.py /path/to/WindStars_BGM01_03_Candidates.zip
Does not alter game branches, request tokens, or overwrite releases.
"""
import hashlib, pathlib, subprocess, sys, zipfile
REPO="rrfdth2-sys/WindStars"
TAG="asset-windstars-bgm-9a5e49eb6ab1"
EXPECTED="9a5e49eb6ab1f59a990b391f08688a78d8cce5b2c4ed39053f379c541e0ab4e4"
NAME="WindStars_BGM01_03_Candidates.zip"
TARGET="8ea95483b4497745941b98299a2c110b5ffcb58a"
if len(sys.argv)!=2: raise SystemExit("Pass the downloaded candidate ZIP path.")
p=pathlib.Path(sys.argv[1]).resolve()
if p.name!=NAME or p.stat().st_size!=5785686 or hashlib.sha256(p.read_bytes()).hexdigest()!=EXPECTED: raise SystemExit("Wrong archive or hash.")
with zipfile.ZipFile(p) as z:
    if z.testzip() is not None: raise SystemExit("Corrupt archive.")
subprocess.run(["gh","auth","status"],check=True)
r=subprocess.run(["gh","release","view",TAG,"--repo",REPO],capture_output=True)
if r.returncode==0: raise SystemExit("Release exists; inspect it, do not overwrite.")
subprocess.run(["gh","release","create",TAG,str(p),"--repo",REPO,"--target",TARGET,"--prerelease","--title","WindStars BGM 01–03 candidates","--notes","User-authorized Suno paid-subscriber music for WindStars. Not CC0; no general standalone license granted. Candidate only. ZIP SHA256 "+EXPECTED],check=True)
subprocess.run(["gh","release","view",TAG,"--repo",REPO,"--json","tagName,assets,url"],check=True)
