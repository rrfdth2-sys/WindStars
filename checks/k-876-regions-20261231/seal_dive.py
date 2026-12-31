"""Seal only candidate QA event evidence. No browser profile or save contents."""
from collect import *
def web(src):
 dst=root/'dive-touch';dst.mkdir(exist_ok=True)
 lease=load(src/'lease.json')
 assert lease['attempts']==1 and 'exit' in lease
 put(dst/'lease.json',(src/'lease.json').read_bytes())
 f=src/'profile-run/receipt.json'
 if not f.exists():return
 body=f.read_bytes();p=json.loads(body)
 assert p['driver']==lease['driver']==sha((root/'touch-dive.mjs').read_bytes())
 assert p['web']==lease['web'] and p['source']==lease['source']
 assert all(set(s)<=set('doc name n count session keys info'.split()) for s in p['stores'])
 for s in p['stores']:
  assert all(set(e)<=set('key size sha256'.split()) for e in s['keys'].values())
  if s['info']: assert all(re.fullmatch(r'[0-9a-f]{64}',v) for v in s['info']['fields'].values())
 digest=block(dst,'receipt.json.xz',body)
 dump(dst/'streams.json',dict(part=digest,bytes=len(body),sha256=sha(body),counts={k:len(p[k]) for k in ['touch','frames','events','stores','changes']}))
if __name__=='__main__':web(Path(sys.argv[1]).resolve())
