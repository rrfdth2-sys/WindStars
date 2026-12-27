"""Only process this test's fresh, offline, single-log synthetic profile after close.
Never read a user's browser profile. Emit only counts and SHA-256 hashes."""
from pathlib import Path
import struct,sys,hashlib,json
if not __debug__: raise SystemExit('assertions required')
d=Path(sys.argv[1])
w=json.loads((d/'web.json').read_bytes())
assert w['fresh'] and w['environment']['offline'] and w['before']['preserved']==6
assert w['web'] in ('4056bc3b7dd841edbe46e3c5bf16a7adb9cea1ab195468c9de1fcfcef7634069','70b745f2b2eba2585522f627b307183d5fc98a9eb9adb89a76a8b76af300f5d4')
assert w['after']==w['before'] and w['status'] in ('PASS','REPRODUCED')
candidate='windstars.u01-g-m02-unified-copy-v2.'
counts={}
p=d/'Profile/Default/Local Storage/leveldb'
assert {f.name for f in p.iterdir()}=={'CURRENT','LOG','LOCK','MANIFEST-000001','000003.log'}
data=(p/'000003.log').read_bytes()
assert len(data)<32768
def masked_crc(b):
    crc=0xffffffff
    for k in b:
        crc^=k
        for _ in range(8):crc=(crc>>1)^(0x82f63b78 if crc&1 else 0)
    crc^=0xffffffff
    return (((crc>>15)|(crc<<17))+0xa282ead8)&0xffffffff
def field():
    global i
    n=0
    for shift in range(0,35,7):
        k=data[i];i+=1
        n|=(k&127)<<shift
        if k<128:break
    else:raise ValueError('bad length')
    i+=n
    assert i<=end
    return data[i-n:i]
i=0;seq=1;blocks=0;entries={}
while i<len(data):
    checksum,length,typ=struct.unpack_from('<IHB',data,i)
    i+=7;end=i+length
    assert typ==1 and end<=len(data) and masked_crc(data[i-1:end])==checksum
    start,count=struct.unpack_from('<QI',data,i);i+=12
    assert start==seq
    seq+=count;blocks+=1
    for _ in range(count):
        tag=data[i];i+=1
        assert tag==1
        key=field();value=field()
        if key==b'VERSION' or key.startswith((b'META:',b'METAACCESS:')):continue
        prefix=b'_https://appassets.androidplatform.net\0\1'
        assert key.startswith(prefix) and value.startswith(b'\1')
        name=key[len(prefix):].decode('ascii')
        if not name.startswith(candidate):assert name not in entries
        counts[name]=counts.get(name,0)+1
        entries[name]=hashlib.sha256(value[1:].decode('latin1').encode()).hexdigest()
    assert i==end
names=['windstars.save.2','wind-stars-v1','windstars.backup.pre2','windstars.backup.import','windstars.u01-g-copy-v2.windstars.save.2','windstars.m02-through.windstars.save.2']
assert set(entries)==set(names+['windstars.u01-g-m02-unified-copy-v2.'+k for k in names[:2]])
actual=[entries[k] for k in names]
assert actual==w['before']['hashes']
print(json.dumps(dict(status='PASS',scope='closed synthetic test profile only, one LevelDB write log, no replay',crc32cChecked=blocks,originals=len(actual),unchanged=actual,candidateKeys=len(entries)-len(actual),legacyOverwrites=0,candidateWrites=sum(n for k,n in counts.items() if k.startswith(candidate)),deletions=0),indent=2))
