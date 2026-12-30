"""Record the DOM ancestry of the minimap hit without copying the page."""
import json,hashlib,sys
from pathlib import Path
from html.parser import HTMLParser
assert __debug__
folder=Path(__file__).resolve().parent
b=json.loads((folder/'build.json').read_bytes())
assets=Path(sys.argv[1]).resolve()/'web1/runner/web'
body=(assets/'index.html').read_bytes()
assert hashlib.sha256(body).hexdigest()==b['index']
hits=[];buttons=[]
class Ancestry(HTMLParser):
 def handle_starttag(self,t,attrs):
  a=dict(attrs)
  if t=='button':buttons.append(a.get('id'))
  if a.get('id') in ('map','radar'):
   hits.append(dict(tag=t,id=a['id'],button=buttons[-1] if buttons else None,line=self.getpos()[0]))
 def handle_endtag(self,t):
  if t=='button':buttons.pop()
r=Ancestry()
r.feed(body.decode());r.close()
assert not buttons and [(h['tag'],h['id'],h['button'])for h in hits]==[('button','map','map'),('canvas','radar','map')]
print(json.dumps(dict(index=b['index'],nodes=hits),indent=2))
