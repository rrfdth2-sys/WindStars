"""Download reviewed CC0 candidates to a quarantine artifact; never publish/integrate."""
import hashlib, html, json, pathlib, re, subprocess, urllib.parse, urllib.request
from html.parser import HTMLParser

ALLOWED={"opengameart.org","www.opengameart.org"}
def safe(url):
    p=urllib.parse.urlsplit(url)
    if p.scheme!="https" or p.hostname not in ALLOWED or p.username or p.password or p.port not in (None,443):
        raise ValueError("Unapproved URL")
    return p
class Redirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,req,fp,code,msg,headers,newurl):
        safe(newurl)
        return super().redirect_request(req,fp,code,msg,headers,newurl)
opener=urllib.request.build_opener(Redirect)
def get(url,limit):
    safe(url)
    with opener.open(urllib.request.Request(url,headers={"User-Agent":"WindStars-candidate-intake/1.0"}),timeout=30) as r:
        data=r.read(limit+1)
    if len(data)>limit: raise ValueError("Download size limit")
    return data
class Links(HTMLParser):
    def __init__(self):
        super().__init__(); self.links=[]; self.parts=[]
    def handle_starttag(self,tag,attrs):
        if tag=="a":
            a=dict(attrs)
            if a.get("href"): self.links.append(a["href"])
    def handle_data(self,data): self.parts.append(data)
def find_source(entry):
    raw=get(entry["page"],4*1024*1024)
    h=Links(); h.feed(raw.decode("utf-8",errors="replace"))
    text=" ".join(" ".join(h.parts).split())
    # Both author and explicit CC0 link/label are required, in addition to the independently reviewed page.
    cc0=any("creativecommons.org/publicdomain/zero/1.0" in x for x in h.links)
    if entry["author"].casefold() not in text.casefold() or not cc0 or not re.search(r"\bCC0\b",text,re.I):
        raise ValueError("Author or CC0 evidence missing")
    urls=set()
    for href in h.links:
        u=urllib.parse.urljoin(entry["page"],html.unescape(href))
        p=urllib.parse.urlsplit(u)
        if urllib.parse.unquote(p.path.rsplit("/",1)[-1])!=entry["filename"]: continue
        try: safe(u)
        except ValueError: continue
        if not p.path.startswith("/sites/default/files/") or p.query or p.fragment: continue
        urls.add(u)
    if len(urls)!=1: raise ValueError("Exact attachment missing or ambiguous")
    return urls.pop(), hashlib.sha256(raw).hexdigest()
def main():
    root=pathlib.Path("audio-candidate-review");root.mkdir()
    cfg=json.loads(pathlib.Path("assets/audio_candidates.json").read_text())
    records=[]
    for e in cfg["sources"]:
        rec={**e,"license_url":cfg["license_url"],"status":"NOT_APPROVED"}
        folder=root/e["id"]
        try:
            if not re.fullmatch(r"[a-z0-9-]+",e["id"]) or pathlib.Path(e["filename"]).name!=e["filename"] or e["license"]!="CC0-1.0": raise ValueError("Bad manifest")
            url,page_hash=find_source(e)
            data=get(url,32*1024*1024)
            if not data: raise ValueError("Empty file")
            folder.mkdir(); path=folder/e["filename"];path.write_bytes(data)
            rec.update(url=url,page_sha256=page_hash,sha256=hashlib.sha256(data).hexdigest(),bytes=len(data))
            if e["kind"]=="audio":
                p=subprocess.run(["ffprobe","-v","error","-show_format","-show_streams","-of","json",str(path)],capture_output=True,text=True,check=True,timeout=20)
                j=json.loads(p.stdout)
                streams=j.get("streams",[])
                if len(streams)!=1 or streams[0].get("codec_type")!="audio": raise ValueError("Unexpected streams")
                duration=float(j["format"]["duration"])
                if not 0<duration<=600: raise ValueError("Duration exceeds source review limit")
                rec.update(duration_seconds=duration,codec=streams[0].get("codec_name"),sample_rate=streams[0].get("sample_rate"),channels=streams[0].get("channels"))
            else:
                if not data.startswith(b"7z\xbc\xaf\x27\x1c"): raise ValueError("Unexpected archive format")
                rec["archive_extraction"]="NOT RUN"
            rec["status"]="DOWNLOADED_PENDING_LISTENING"
        except Exception as exc:
            rec.update(status="FAILED",error=str(exc))
            if folder.is_dir():
                for path in folder.iterdir(): path.unlink()
                folder.rmdir()
        records.append(rec)
        print(e["id"],rec["status"],rec.get("error",""),flush=True)
    (root/"PROVENANCE.json").write_text(json.dumps(records,indent=2,ensure_ascii=False)+"\n")
    print("No audio approved or published; hearing and license review still required.")
    if not any(r["status"]=="DOWNLOADED_PENDING_LISTENING" for r in records): raise SystemExit("No candidate downloaded")
if __name__=="__main__": main()
