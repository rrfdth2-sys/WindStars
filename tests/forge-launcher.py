"""Check the extracted portable launcher via loopback, without opening a UI."""
from pathlib import Path
from zipfile import ZipFile
from urllib.request import urlopen,build_opener,ProxyHandler
from urllib.error import HTTPError
import json, hashlib, subprocess, sys, tempfile

with tempfile.TemporaryDirectory() as directory, ZipFile(sys.argv[1]) as z:
    for path in z.namelist():
        assert not path.startswith("/") and ".." not in path
    z.extractall(directory)
    delivery=json.loads((Path(directory)/"delivery.json").read_text("utf-8"))
    server=subprocess.Popen([sys.executable,"Start.py","--no-browser","--port","0"],cwd=directory,stdout=subprocess.PIPE,text=True)
    try:
        assert server.stdout.readline().startswith("PASS")
        target=server.stdout.readline().split("|")[1].strip()
        study=next((s for s in delivery["showcase"] if s.get("study") is True),None)
        if study: assert target.endswith("/"+study["hash"]), "study must default to isolated boot"
        else: assert "#" not in target, "regular startup must not isolate player storage"
        host=target.split("#")[0]
        assert host.startswith("http://127.0.0.1:")
        get=build_opener(ProxyHandler({})).open
        for filename,expected in delivery["compiled"]["tree"].items():
            with get(host+filename,timeout=8) as r:
                assert hashlib.sha256(r.read()).hexdigest()==expected
                if filename.endswith(".js"): assert r.headers["Content-Type"]=="text/javascript"
        for blocked in ["Start.py","delivery.json","../README.txt","studio.html","assets/unknown.glb"]:
            try: get(host+blocked,timeout=8)
            except HTTPError as e:
                assert e.code==404
            else: raise AssertionError("Server exposed "+blocked)
        print("PASS all release files from loopback launcher; no access to source, host launcher, directories or unlisted files")
    finally:
        server.terminate()
        server.wait(timeout=5)
    showcase=subprocess.Popen([sys.executable,"Start.py","--no-browser","--showcase","--port","0"],cwd=directory,stdout=subprocess.PIPE,text=True)
    try:
        assert showcase.stdout.readline().startswith("PASS")
        assert showcase.stdout.readline().split("|")[1].strip().endswith("/"+(study or delivery["showcase"][0])["hash"])
        print("PASS isolated study boot and explicit #showcase URL" if study else "PASS default normal boot URL, explicit isolated #showcase URL")
    finally:
        showcase.terminate()
        showcase.wait(timeout=5)
    (Path(directory)/"web"/"sw.js").write_text("altered","utf-8")
    assert subprocess.run([sys.executable,"Start.py","--check"],cwd=directory,capture_output=True).returncode!=0
    print("PASS incorrect SHA-256 rejected before serving")
