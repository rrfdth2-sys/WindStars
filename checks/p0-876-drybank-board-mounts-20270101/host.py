"""Recreate just the pinned inert DOM descriptor from the original delivery. No Vite or copies of Web assets."""
import hashlib,html.parser,json,sys,os
from pathlib import Path
assert __debug__
os.umask(0o077)
sha=lambda b:hashlib.sha256(b).hexdigest()
class HTML(html.parser.HTMLParser):
    def __init__(self):
        super().__init__()
        self.rows=[]
        self.stack=[]
    def handle_starttag(self,tag,attrs):
        self.rows.append([tag,dict(attrs),self.stack[-1][1]if self.stack else -1,''])
        if tag not in 'meta input img link source hr br area base col embed param track wbr'.split():
            self.stack.append((tag,len(self.rows)-1))
    def handle_endtag(self,tag):
        if any(k==tag for k,i in self.stack):
            while self.stack.pop()[0]!=tag:pass
    def handle_data(self,data):
        if self.stack and data.strip():self.rows[self.stack[-1][1]][3]+=data.strip()
app,dst=map(Path,sys.argv[1:3])
original=(app/'web/index.html').read_bytes()
assert sha(original)=='6ca1ad73bee729e4fa5fa372889ecdd9125a32bfd9b88ad4854a9ed52a067e99'
# These two tag attributes are inert in env.mjs. All actual module loads use the release URL in scene.mjs.
projected=original
for before,after in [(b'index-xSwoJ4VJ.js',b'index-GP0WrtUG.js'),(b'three-Bm3G5O4Q.js',b'three-DrtTbE5F.js')]:
    assert projected.count(before)==1
    projected=projected.replace(before,after)
assert sha(projected)=='39587e70c813a5ff38055c04a17df895605291affd517cb106991060d8457352'
def parse(data):
    p=HTML()
    p.feed(data.decode())
    p.close()
    return p.rows
a,b=parse(original),parse(projected)
diff=[[i,x[0],k]for i,(x,y) in enumerate(zip(a,b))for k,v in x[1].items()if v!=y[1].get(k)]
assert len(a)==len(b) and [v[1:]for v in diff]==[['script','src'],['link','href']]
dom=(json.dumps(b,ensure_ascii=False,indent=1)+'\n').encode()
receipt=Path(__file__).with_name('qa-trace.json').read_bytes()
assert sha(dom)=='8eaa0f4a3757def19ce2765f142e0bc034b0d5a44de855d8df55ef3c0a7a141a'
assert sha(receipt)=='d3a2552b81f988b3af7aa51c5d3482ea279f980d8b1fd7e61f8b73419d51f033'
if len(sys.argv)==4:
    qa=Path(sys.argv[3])
    assert (qa/'web/index.html').read_bytes()==projected
    assert (qa/'dom.json').read_bytes()==dom
    assert (qa/'trace-build.json').read_bytes()==receipt
dst.mkdir(exist_ok=False)
for name,data in [('dom.json',dom),('trace-build.json',receipt)]:
    with (dst/name).open('xb') as out:out.write(data)
print(json.dumps(dict(tags=len(b),differences=diff,releaseHTML=sha(original),projectedHTML=sha(projected),
    dom=sha(dom),bytes=len(dom),receipt=sha(receipt),checkedOriginalQA=len(sys.argv)==4),indent=2))
