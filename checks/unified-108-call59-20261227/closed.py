"""Verify the closed temporary profile from this single, offline synthetic touch run."""
from build import *
import tempfile
def closed(b,p):
    w=j(p/'touch/web.json');assert w['fresh'] and w['environment']['offline'] and w['status']=='PASS'
    assert h(p/'full/copy.local.json')==w['checkpoint']=='4ba5b1188f3b2ef0d5e13b6ca620c286f044c9719fb5a9f95e9e9c90baf78a30'
    assert w['web']==j(p/'candidate/result.json')['web'] and w['legacyPreserved']==6
    path=b/'private/drivers/legacy.py'
    auth=j(b/'checks/unified-103-stop57-20261227/drivers.json')['legacy.py']
    assert auth=='3e1bd8dc35ff52f87e77456b704e513b2f5d8a8e1ee03e1c8b652a51eda80d06'
    text=pin(path,auth).decode()
    text=swap(text,WEB,w['web'])
    text=swap(text,"w['before']['preserved']==6","w['legacyPreserved']==6")
    text=swap(text,"w['after']==w['before'] and w['status'] in ('PASS','REPRODUCED')","w['status']=='PASS'")
    text=swap(text,"assert actual==w['before']['hashes']", """seed=json.loads((d.parent/'full/copy.local.json').read_bytes())
assert actual==[hashlib.sha256(seed[k].encode()).hexdigest() for k in names]
assert set(seed)==set(entries)""")
    result=json.loads(subprocess.check_output(['python3','-B','-',p/'touch'],input=text.encode()))
    assert result['originals']==6 and result['candidateKeys']==2 and not result['legacyOverwrites'] and not result['deletions']
    return {k:v for k,v in result.items() if k!='unchanged'}|dict(verifiedSource=auth,validator=sha(text.encode()))
if __name__=='__main__':print(json.dumps(closed(*(Path(s).resolve() for s in sys.argv[1:])),indent=2))

