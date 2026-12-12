"""Only publish the exact reviewed glTF payload, regardless of ZIP wrapping."""
import hashlib, json, pathlib, re, tempfile, urllib.parse, urllib.request
from gltf_subset import build
from content_check import verify

ALLOWED={'www.nextgenrungames.com','nextgenrungames.com','opengameart.org'}
def check(url):
    u=urllib.parse.urlsplit(url)
    if u.scheme!='https' or u.hostname not in ALLOWED or u.username or u.password or u.port not in (None,443):
        raise ValueError('Unapproved HTTPS source')
class Redirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,req,fp,code,msg,headers,newurl):
        check(newurl)
        return super().redirect_request(req,fp,code,msg,headers,newurl)
def download(url,path):
    check(url)
    h=hashlib.sha256(); size=0
    with urllib.request.build_opener(Redirect).open(url,timeout=45) as response,path.open('wb') as f:
        while True:
            b=response.read(1024*1024)
            if not b: break
            size+=len(b)
            if size>500*1024*1024: raise ValueError('Source exceeds limit')
            h.update(b); f.write(b)
    return h.hexdigest(),size
def main():
    r=json.loads(pathlib.Path('assets/intake.json').read_text())
    assert r['profile']=='gltf' and r['license']=='CC0-1.0'
    assert re.fullmatch(r'[a-z0-9-]{1,60}',r['id'])
    assert re.fullmatch(r'[A-Za-z0-9_-]{1,100}\.zip',r['output'])
    assert re.fullmatch(r'[a-f0-9]{64}',r['sha256'])
    assert re.fullmatch(r'[a-f0-9]{64}',r['content_sha256'])
    assert 1<=r['expected_models']<=8192 and 1<=r['expected_files']<=20000
    check(r['source'])
    candidates=[r['url']]+r.get('alternate_urls',[])
    assert 1<=len(candidates)<=3
    for url in candidates:
        try:
            with tempfile.TemporaryDirectory() as tmp:
                p=pathlib.Path(tmp)
                original=p/'source.zip'; subset=p/r['output']
                actual,size=download(url,original)
                print('Downloaded archive',actual,size,flush=True)
                build(original,subset,actual,include_preview=False)
                digest,count,models=verify(subset,r['content_sha256'],r['expected_files'],r['expected_models'])
                with subset.open('rb') as f: out_hash=hashlib.file_digest(f,'sha256').hexdigest()
                dest=pathlib.Path('verified-assets')
                dest.mkdir(exist_ok=False)
                subset.replace(dest/r['output'])
                (dest/'PROVENANCE.json').write_text(json.dumps({**r,'selected_url':url,'download_sha256':actual,'download_bytes':size,'original_archive_matches':actual==r['sha256'],'verified_content_sha256':digest,'verified_files':count,'verified_models':models,'output_sha256':out_hash,'runtime_tests':'NOT RUN'},indent=2)+'\n')
                pathlib.Path('asset-tag.txt').write_text('asset-'+r['id']+'-'+r['sha256'][:12])
                print('Exact reviewed payload verified:',digest,count,models,flush=True)
                return
        except Exception as e:
            if pathlib.Path('verified-assets').exists(): raise
            print('Candidate rejected:',url,str(e),flush=True)
    raise SystemExit('No candidate matched reviewed payload; nothing published.')
if __name__=='__main__': main()
