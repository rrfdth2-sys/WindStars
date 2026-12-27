"""Use the same observer as the candidate. The sole extra guard ends the session before scheduling a late frame."""
from pathlib import Path
import hashlib,sys
base=Path(__file__).resolve().parent
dest=Path(sys.argv[1])
s=(base/'web.mjs').read_text()
assert hashlib.sha256(s.encode()).hexdigest()=='a068eacdd8bd60ce8c3beb5652d22e6d9c72dc15b7ce2bc25d99ad9bab10a2bc'
k=" async function step(tag=''){"
assert s.count(k)==1
dest.mkdir()
(dest/'identity.json').write_bytes((base/'identity.json').read_bytes())
(dest/'web.mjs').write_text(s.replace(k,k+"""
  if(process.env.END_AT&&(Date.now()>=Date.parse(process.env.END_AT)||(report.shots.port&&Date.now()+240000>=Date.parse(process.env.END_AT)))){report.truncated='wall budget';throw Error('window ended between frames')}"""))
