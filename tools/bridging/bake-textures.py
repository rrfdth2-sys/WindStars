"""Preserve source RGB structure and alpha; apply a controlled sRGB palette."""
import sys
from pathlib import Path
from PIL import Image
root=Path(sys.argv[1]).resolve()
tone={"Stone":(.72,.78,.85), "Wood":(.73,.69,.64), "Metal":(.65,.70,.78)}
def linear(s): return s/12.92 if s<=.04045 else ((s+.055)/1.055)**2.4
def srgb(s): return s*12.92 if s<=.0031308 else 1.055*s**(1/2.4)-.055
for n,contrast in tone.items():
    with Image.open(root/'source'/f'{n}.png') as im:
        image=im.convert('RGBA')
        assert image.size==(128,128)
        out=[]
        for pix in image.getdata():
            out.append(tuple(round(255*srgb(linear(pix[i]/255)*contrast[i])) for i in range(3))+(pix[3],))
        image.putdata(out)
        image.save(root/f"windstars-{n.lower()}-baked.png",optimize=False,compress_level=9)
