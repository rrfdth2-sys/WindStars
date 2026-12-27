"""Read only the two sealed synthetic test logs of this run. Print counts and equality checks only."""
from pathlib import Path
import json,hashlib,sys,struct,io
if not __debug__:raise SystemExit("do not use -O")
def sha(b):return hashlib.sha256(b).hexdigest()
p=Path(sys.argv[1])
assert p.name=='private' and p.parent.name=='m02-68-preflight-20261227-1129'
proof={'empty':'26e57a714d33c828e7f2aeaff5ecd58952ceb69bb232cd3f16bc1782e18c9b09',
       'station':'bb4b2ab4d13784292ff1cbad76f87981ca0916ffb8cc669e31a71635966370de',
       'resume':'c6cade305d170d0d44d9cea9333bc068ab454832529848119f943d492007a6de'}
records={}
for k,v in proof.items():
 raw=(p/('empty'if k=='empty'else 'station')/(k+'.json')).read_bytes()
 assert sha(raw)==v
 report=json.loads(raw)
 assert report['closed'] and report['status']=='CAPTURED'
 records[k]=report
def field(stream):
 n=0
 for i in range(5):
  t=stream.read(1)[0];n|=(t&127)<<(7*i)
  if t<128:
   b=stream.read(n);assert len(b)==n
   return b
 raise ValueError('invalid variable length')
def verifiedBlocks(raw):
 # LevelDB uses masked CRC32C over the physical record type byte followed by its payload.
 def masked(chunk):
  c=0xffffffff
  for value in chunk:
   c^=value
   for _ in range(8): c=(c>>1)^(0x82f63b78 if c&1 else 0)
  c^=0xffffffff
  return (((c>>15)|(c<<17))+0xa282ead8)&0xffffffff
 assert masked(b'123456789')==((((0xe3069283>>15)|(0xe3069283<<17))+0xa282ead8)&0xffffffff)
 offset=count=0
 while offset<len(raw):
  digest,length,typ=struct.unpack_from('<IHB',raw,offset)
  end=offset+7+length
  assert typ==1 and end<=len(raw) and masked(raw[offset+6:end])==digest
  offset=end
  count+=1
 assert offset==len(raw) and count
 return count
def entries(data):
 # These new directories have a single log under one block, only complete WriteBatch records.
 assert len(data)<32768
 offset=0;seq=1
 while offset<len(data):
  length,typ=struct.unpack_from('<HB',data,offset+4)
  assert typ==1 and length>=12
  r=io.BytesIO(data[offset+7:offset+7+length]);offset+=7+length
  first,count=struct.unpack('<QI',r.read(12))
  assert first==seq
  seq+=count
  for _ in range(count):
   op=r.read(1)[0];assert op in (0,1)
   key=field(r);val=field(r) if op else None
   if key.startswith(b'_'):
    prefix=b'_https://appassets.androidplatform.net\x00\x01'
    assert key.startswith(prefix) and val is not None and val[:1]==b'\1'
    yield key[len(prefix):].decode(),val[1:].decode('latin-1')
  assert r.tell()==length
 assert offset==len(data)
slot='windstars.save.2';current='windstars.u01-g-m02-unified-copy-v2.'
old=[slot,'wind-stars-v1','windstars.backup.pre2','windstars.backup.import','windstars.u01-g-copy-v2.'+slot,
 'windstars.u01-g-ridge-link-copy-v2.'+slot,'windstars.m02-coach47.'+current+slot,'windstars.u01-g-jade-mirror-copy-v2.'+slot]
out={}
for kind in ('empty','station'):
 root=p/kind/'Profile'/'Default'/'Local Storage'/'leveldb'
 assert root.resolve().is_relative_to(p.resolve()) and not root.is_symlink()
 target=root/'000003.log'
 assert not target.is_symlink() and list(root.glob('*.log'))==[target] and not list(root.glob('*.ldb'))
 data=target.read_bytes()
 assert sha(data)=={'empty':'33134121a2661e645805f35ffac1bf15bd479257c3fe9594831d6a87db041493','station':'cb22e887c7be697100a62555797bc01a68cacba5f906f32fa49ff7cc05be7a04'}[kind]
 rows=list(entries(data));values=dict(rows)
 import math
 guide='windstars.u01-g-copy-v2.wayfinding.1'
 baseline={current+slot,current+'wind-stars-v1'}
 assert set(values)==baseline|({guide}if kind=='empty'else set(old))
 reference=records[kind]['marks'][-1]['saved']
 saves=[v for k,v in rows if k==current+slot]
 assert any(sha(v.encode())==records[kind]['savedEndHash']for v in saves)
 final=json.loads(saves[-1])
 distance=math.dist(final['position']['xyz'],reference['position']['xyz'])
 assert distance<.001 and final['position']['yaw']==reference['position']['yaw']
 assert final['prefs']['quality']==2 and final['prefs']['adaptive']==reference['adaptive']
 if kind=='station':
  assert len(rows)==10 and distance==0 and final['position']==records['resume']['initial']['initial']['position']
  raw=json.dumps([[k,values[k]]for k in old],ensure_ascii=False,separators=(',',':')).encode()
  assert sha(raw)==records[kind]['checkpoint']==records['resume']['checkpoint']
  assert sha(saves[-1].encode())==records['resume']['savedEndHash']
 else:
  assert all(k not in values for k in old)
  assert sorted(json.loads(values[guide]))==['signs','target']
 out[kind]=dict(sealedLog=sha(data),crc32cRecords=verifiedBlocks(data),applicationRecords=len(rows),distinctKeys=len(values),legacyKeysMatched=8 if kind=='station'else 0,
  guidePreference=guide in values,candidateKeys=len(baseline),preCloseDigestPresent=True,
  preCloseDigestIsLast=sha(saves[-1].encode())==records[kind]['savedEndHash'],lastVsMarkedLocalXYZ_M=distance,
  persistedHigh=True,originalAdaptiveSetting=final['prefs']['adaptive'])
print(json.dumps(out,indent=2))
