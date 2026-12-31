"""Allow precisely the changed Vite module URL in both parsed and actual HTML."""
from pathlib import Path
import json,hashlib,sys
h=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
def validate(a,d):
 assert __debug__
 assert h(d/'empty.mjs')==h(Path(__file__).with_name('empty.mjs'))=='fa5fd499587633e9ecb025b82bf3e3273e8603f9809b0c8cd0c43e319f60b9ed'
 assert h(a/'stock/dom.json')=='8eaa0f4a3757def19ce2765f142e0bc034b0d5a44de855d8df55ef3c0a7a141a'
 assert h(d/'stock/dom.json')=='817ae447211a9e2be6c61846e6771e50bce19a35fc12cd941cfe10b06b9c8b79'
 for rel in ('dom.json','web/index.html'):
  s,t=[(dir/'stock'/rel).read_bytes()for dir in (a,d)]
  old,new=[('./assets/'+next((dir/'stock/web/assets').glob('index-*.js')).name).encode()for dir in (a,d)]
  assert old!=new and s.count(old)==t.count(new)==1 and s.replace(old,new)==t
 assert h(a/'stock/observed.json')==h(d/'stock/observed.json')
 x,y=[json.loads((dir/'stock/trace-build.json').read_bytes())for dir in (a,d)]
 assert x['observed']=='42fb21e8c92f15e023248c3151ecbd667f4f5478672e839b62752490dc49158b'
 assert y['observed']=='fb9cb6130120029ffc6c50fcf9345e73640094c3b7c482bd004882effe058037'
 assert x|{'observed':y['observed']}==y
 return dict(before=x,candidate=y,originalDOM=h(a/'stock/dom.json'),testDOM=h(d/'stock/dom.json'),onlyChangedDOM=[old.decode(),new.decode()],overlay=h(d/'empty.mjs'))
if __name__=='__main__':print(json.dumps(validate(*(Path(p)for p in sys.argv[1:])),indent=1))
