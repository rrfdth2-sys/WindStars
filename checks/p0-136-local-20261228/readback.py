"""Compare six local PNG readbacks with the captured WebGL bytes, without exporting screenshots."""
from PIL import Image
from pathlib import Path
import sys,json,math,hashlib
from reduce import load,at
assert __debug__
folder=Path(sys.argv[1])/'pictures'
output=[]
for r in load(folder,'paired'):
    label=r['label']
    assert label in ['spawn','east','walk'] and r['mirrorOrder']==r['mainOrder']==[0,1,2]
    before,after=r['before'],r['after']
    assert after['f']['serial']==before['f']['serial']+1 and after['f']['steps']==after['f']['solverCalls']==6
    assert len(r['view'])==16
    m=r['view']
    row=dict(label=label,serial=after['f']['serial'],cameraYawDeg=round(math.degrees(math.atan2(m[2],m[10])),5),
             stepDistanceXZ=round(at(before['at'],after['at']),6),rgbaSHA256=[])
    for i,side in enumerate('AB'):
        assert r['sides'][i]['path']==side
        with Image.open(folder/(label+'-'+side+'.png')) as img:
            assert img.mode=='RGBA' and img.size==(478,237) and img.format=='PNG'
            pixels=img.tobytes()
            stride=img.width*4
            digest=hashlib.sha256()
            # PNG rows run top to bottom, WebGL's first row is the bottom of the image.
            for k in range(len(pixels)-stride,-1,-stride):digest.update(pixels[k:k+stride])
            text=digest.hexdigest()
            assert text==r['sides'][i]['grade']['hash']
            row['rgbaSHA256'].append(text)
    output.append(row)
assert [r['label'] for r in output]==['spawn','east','walk']
print(json.dumps(output,indent=1))
