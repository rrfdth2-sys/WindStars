import json
from pathlib import Path
import struct
import sys
sys.path.insert(0,str(Path("tests").resolve()))
from m2_b3_leadin import generate, verify, geometry
from m2_b3_contract import read_glb
base,candidate = [Path(p).read_bytes() for p in sys.argv[1:]]
assert generate(base)==candidate
expected=verify(base,candidate)
c,_=read_glb(candidate)
n,p,root=geometry(c)
view=c['bufferViews'][c['accessors'][p['attributes']['POSITION']]['bufferView']]
start=28+struct.unpack_from("<I",candidate,12)[0]
def mutate(i,axis,m):
    out=bytearray(candidate)
    k=start+view["byteOffset"]+i*12+axis*4
    struct.pack_into("<f",out,k,struct.unpack_from("<f",out,k)[0]+m)
    return bytes(out)
negative = {"wrongBaseline": None, "unmodified":base, "outsideBlade":mutate(313,1,-.003),
            "alteredHeight":mutate(33,1,.003), "missingSharedCorner":mutate(35,0,-.002)}
try:
    generate(candidate)
except ValueError as e:
    negative['wrongBaseline']=str(e)
else:
    raise AssertionError('bad base permitted')
for k,v in list(negative.items())[1:]:
    try:
        verify(base,v)
    except ValueError as e:
        negative[k]=str(e)
    else:
        raise AssertionError('invalid geometry permitted '+k)
print(json.dumps({'deterministic':True,'sha256':expected['sha256'],'rejected':negative,'scope':'static evidence, not running acceptance'},indent=2))

