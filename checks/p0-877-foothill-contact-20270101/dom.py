"""Generate the DOM input locally from the verified 877 player. The launcher is not touched."""
import json,html.parser,sys,os,hashlib
from pathlib import Path
assert __debug__
os.umask(0o077)
class HTML(html.parser.HTMLParser):
 def __init__(self):
  super().__init__()
  self.rows=[];self.stack=[]
 def handle_starttag(self,tag,attrs):
  self.rows.append([tag,dict(attrs),self.stack[-1][1]if self.stack else -1,''])
  if tag not in 'meta input img link source hr br area base col embed param track wbr'.split():self.stack.append((tag,len(self.rows)-1))
 def handle_endtag(self,tag):
  if any(k==tag for k,i in self.stack):
   while self.stack.pop()[0]!=tag:pass
 def handle_data(self,data):
  if self.stack and data.strip():self.rows[self.stack[-1][1]][3]+=data.strip()


page,out=(Path(x).resolve()for x in sys.argv[1:])
parser=HTML();parser.feed(page.read_text())
blob=(json.dumps(parser.rows,ensure_ascii=False,indent=1)+'\n').encode()
with out.open('xb')as p:p.write(blob)
print(hashlib.sha256(blob).hexdigest())
