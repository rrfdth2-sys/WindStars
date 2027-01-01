"""Human-readable extract. Order is as observed. Repeated step numbers around the settings panel are intentional."""
from pathlib import Path
from hashlib import sha256
import lzma,json
root=Path(__file__).resolve().parent
raw=lzma.decompress((root/'touch.jsonl.xz').read_bytes())
if sha256(raw).hexdigest()!=json.loads((root/'stream.json').read_text())['streamSHA256']:raise SystemExit('trace mismatch')
columns='step wallMs tag event control pointer primary trusted hit touchX touchY menu X Y Z grounded anim pose controlYawRad modelYawRad stick energy'.split()
print(*columns,sep='\t')
def short(a):return round(a,6)
for row in map(json.loads,raw.splitlines()):
 d=dict(step=row.get('n',''),wallMs=row['ms'],tag=row['tag'],menu=row.get('open',''))
 if row['tag']=='frame':
  a,b,c=map(short,row['p'])
  d.update(X=a,Y=b,Z=c,grounded=row['ground'],anim=row['anim'],pose=row['pose'],controlYawRad=short(row['controlYaw']),
    modelYawRad=short(row['modelYaw']),stick=row['axis']or 'center',energy=row['energy'])
 elif row['tag']=='input':
  d.update(event=row['event'],control=row['control'],pointer=row.get('id',''),primary=row.get('primary',''),trusted=row['trusted'],
    hit=row['hit'],touchX=short(row['x']),touchY=short(row['y']))
 else:continue
 print(*(d.get(k,'')for k in columns),sep='\t')
