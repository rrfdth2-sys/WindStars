"""Opt-in, source-faithful alpha coverage adapter. No UV, shader, or collision edits."""
from functools import lru_cache
import io
import hashlib
from PIL import Image,ImageChops,ImageCms

SCHEMA="windstars.e10b.textures.mask-coverage.1"

def cutoff_for(src,image):
    matches=[]
    textures=src.get("textures",[])
    for m in src.get("materials",[]):
        p=m.get("pbrMetallicRoughness",{})
        t=p.get("baseColorTexture",{})
        i=t.get("index")
        if type(i)!=int or textures[i].get("source")!=image:continue
        factor=p.get("baseColorFactor",[1,1,1,1])[3]
        if m.get("alphaMode")!="MASK" or float(factor)!=1 or t.get("extensions"):
            raise ValueError("requires original unmodified alpha MASK use")
        threshold=float(m.get("alphaCutoff",.5))
        if not .1<=threshold<=.8:raise ValueError("review alpha threshold individually")
        matches.append(threshold)
    if len(set(matches))!=1:raise ValueError("opt-in image needs exactly one alpha coverage threshold")
    return matches[0]

@lru_cache(maxsize=12)
def mask_reduce(raw,threshold,limit):
    with Image.open(io.BytesIO(raw)) as img:
        if img.format!="PNG" or img.mode not in ("RGBA","P"):
            raise ValueError("source PNG alpha required")
        icc=img.info.get("icc_profile")
        if icc:
            if len(icc)>8192:
                raise ValueError("RGB color profile exceeds reviewed byte envelope")
            try:
                profile=ImageCms.getOpenProfile(io.BytesIO(icc)).profile
                if profile.xcolor_space.strip()!="RGB":
                    raise ValueError("source color profile is not RGB")
            except (ImageCms.PyCMSError,AttributeError,ValueError,OSError) as e:
                raise ValueError("source color profile needs a separate review") from e
        if type(limit)!=int or not 128<=limit<=1024 or max(img.size)<=limit:
            raise ValueError("invalid explicit mask texture budget")
        source=img.convert("RGBA");a=source.getchannel("A")
        if not a.getextrema()[0]<threshold*255<a.getextrema()[1]:
            raise ValueError("no genuine alpha coverage to filter")
        frac=limit/max(source.size)
        # Filter premultiplied RGB+A so invisible RGB noise cannot cause border halos.
        final=source.convert("RGBa").resize(tuple(max(1,round(v*frac)) for v in source.size),
                    Image.Resampling.LANCZOS).convert("RGBA")
        marker=[255 if x>=threshold*255 else 0 for x in range(256)]
        original=a.point(marker)
        fitted=final.getchannel("A").resize(source.size,Image.Resampling.BILINEAR).point(marker)
        n0=original.histogram()[255];n1=fitted.histogram()[255]
        edge=ImageChops.difference(original,fitted).histogram()[255]
        if (n0+n1+edge)<=0:raise ValueError("coverage disappeared after filtering")
        iou=(n0+n1-edge)/(n0+n1+edge)
        delta=(n1-n0)/max(1,n0)
        if iou<.91 or abs(delta)>.06:
            raise ValueError(f"alpha raster coverage differs too far: IoU {iou:.5f}, fraction {delta:.5f}")
        target=io.BytesIO()
        final.save(target,format="PNG",compress_level=9,optimize=False,**({"icc_profile":icc} if icc else {}))
        data=target.getvalue()
        roundtrip=Image.open(io.BytesIO(data))
        if roundtrip.info.get("icc_profile")!=icc:
            raise ValueError("RGB color profile not preserved bit-for-bit")
        if len(data)>len(raw)*.70:raise ValueError("mask resampling does not meet encoded savings")
        return data,{"policyVersion":SCHEMA,"alphaCutoff":threshold,"sourceMaskPixels":n0,
                     "fitMaskPixels":n1,"rasterMaskIou":round(iou,6),"rasterMaskAreaDelta":round(delta,6),
                     "sourceColorProfileSha256":hashlib.sha256(icc).hexdigest() if icc else None,
                     "colorProfilePreserved":True}
