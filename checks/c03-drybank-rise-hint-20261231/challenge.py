"""Negative controls on copies. The real check files and raw streams remain intact."""
from pathlib import Path
import tempfile,hashlib,base64,gzip,sys,subprocess,json,shutil
assert __debug__
root=Path(__file__).resolve().parent
web=Path(sys.argv[1]) if len(sys.argv)>1 else root.parent/'c03-drybank-shore-web-20261231'
def check(d,ok):
 r=subprocess.run([sys.executable,'-B',root/'verify.py',d,web],capture_output=True)
 if ok:assert not r.returncode,r.stderr
 else:assert r.returncode and b'AssertionError' in r.stderr
check(root,True)
for name in ['early-rise','missing-rise','stale-next-frame','wrong-zone','changed-button','jump-lost','contact-lost','guard-open','wrong-motion','changed-input','wrong-clock','pin-count']:
 with tempfile.TemporaryDirectory()as out:
  d=Path(out)
  for p in root.iterdir():
   if p.suffix in ('.json','.b64'):shutil.copyfile(p,d/p.name)
  def load(k):return json.loads((d/k).read_bytes())
  def save(k,v):(d/k).write_text(json.dumps(v,ensure_ascii=False))
  if name in ['early-rise','missing-rise','stale-next-frame','wrong-zone']:
   q=load('projection.json')
   if name=='wrong-zone':next(t for t in q['tests']if t['name']=='gallery-wet')['b']['context']='按住潜水穿过石幕'
   else:
    i={'early-rise':307,'missing-rise':427,'stale-next-frame':493}[name]
    p=next(r for r in q['pairs']if r[0]==i);p[-1]='按住潜水下潜'if i==427 else p[-2]
   save('projection.json',q)
  elif name=='pin-count':
   q=load('build.json');q['pins']-=1;save('build.json',q)
  else:
   stream=d/'B.jsonl.gz.b64'
   seq=list(map(json.loads,gzip.decompress(base64.b64decode(stream.read_bytes())).splitlines()))
   def get(k,i):return next(r for r in seq if r[0]==k and r[1]==i)
   if name=='changed-button':get('hud',147)[3]='升'
   if name=='jump-lost':get('frame',223)[2]='swim'
   if name=='contact-lost':get('frame',286)[7]=0
   if name=='guard-open':get('frame',115)[26]=0
   if name=='wrong-motion':get('medium',124)[17]='mismatch'
   if name=='wrong-clock':get('medium',123)[13]-=1
   if name=='changed-input':get('event',123)[3]='run'
   raw=b''.join((json.dumps(r,ensure_ascii=False,separators=(',',':'))+'\n').encode()for r in seq)
   stream.write_bytes(base64.b64encode(gzip.compress(raw,mtime=0))+b'\n')
   m=load('B.json');m['hash']=hashlib.sha256(raw).hexdigest();m['events']=[v[1:]for v in seq if v[0]=='event'];save('B.json',m)
  check(d,False)
  print('REJECTED',name)
