"""Replay only the return control probe on unmodified R8-108. The action code remains byte-identical."""
from pathlib import Path
import hashlib,json,sys
if not __debug__:raise SystemExit('enable assertions')
p,a,u=map(Path,sys.argv[1:])
def sha(b):return hashlib.sha256(b).hexdigest()
def pin(path,digest):
    b=path.read_bytes()
    assert sha(b)==digest
    return b.decode()
one='e36bd6dc86102e45b3c6e249bb5a8660492b67268c521f4c5b2bbae24088fe7d'
two='d99bcb6cd3cd03ae9daa8d75c53a1d569118c55ec5354b581e9ebde277c30cf3'
src=json.loads(pin(u/'private/candidate/result.json',one))
dst=json.loads(pin(a/'result.json',two))
original=pin(p/'old.mjs','6d519e9e9f630b8477d1398ebb4005749c0e7ad419196287a9e61588ea75c327')
s=original
for k in ('reference','source','web','launcher'):
    assert s.count(src[k])==1
    s=s.replace(src[k],dst[k])
s=s.replace(one,two).replace('c839ce7573c7f95a285bddc040c40ddb97ad263b','7310308a10c8249d77dec1e48e71d0f444754ebd')
s=s.replace("const wayFile=join(candidate,'../drivers/before.json')","const wayFile=resolve(process.argv[5])")
assert s[s.index('const save='):]==original[original.index('const save='):]
verify=pin(p/'closed.py','c4546dd007e9e3a19c00b282491e0f66dcb27f0c80eb467baf09a7be8363d0e8').replace(src['web'],dst['web'])
for name,data in [('base108.mjs',s),('closed108.py',verify)]:
    with (p/name).open('x') as f:f.write(data)
print('actions',sha(s[s.index('const save='):].encode()),'driver',sha(s.encode()))

