"""Opt-in role-aware village PBR atlas review; preserves original material semantics."""
from functools import lru_cache
import hashlib
import io
import math
from PIL import Image, ImageCms

SCHEMA="windstars.e10b.textures.opaque-pbr.1"
ROLES={"albedo-srgb","normal-linear","metal-rough-linear"}

@lru_cache(maxsize=12)
def pbr_reduce(raw,role,edge):
    if not (role in ROLES and type(edge)==int and 128<=edge<=1024):
        raise ValueError("unsupported authored texture role or budget")
    with Image.open(io.BytesIO(raw)) as im:
        if im.format!="PNG" or im.mode!="RGB" or max(im.size)<=edge:
            raise ValueError("require opaque source RGB PNG larger than review target")
        profile=im.info.get("icc_profile")
        if profile:
            if role!="albedo-srgb" or len(profile)>8192:
                raise ValueError("linear PBR data needs no ICC conversion")
            if ImageCms.getOpenProfile(io.BytesIO(profile)).profile.xcolor_space.strip()!="RGB":
                raise ValueError("non-RGB color profile needs individual review")
        factor=edge/max(im.size)
        dims=tuple(max(1,round(k*factor)) for k in im.size)
        mode=Image.Resampling.LANCZOS if role=="albedo-srgb" else Image.Resampling.BOX
        out=im.resize(dims,mode)
        stats={}
        if role=="normal-linear":
            # Average directions rather than changing axes/sign or treating channels
            # as colors. Restore a unit normal before GPU bilinear sampling.
            rays=out.tobytes(); buf=bytearray(len(rays))
            floor=1.0; dev=0.0; cancelled=0
            for j in range(0,len(rays),3):
                xyz=[2*k/255-1 for k in rays[j:j+3]]
                length=math.sqrt(sum(x*x for x in xyz))
                floor=min(floor,length)
                if length<.12:
                    # Opposite directions in a single small footprint can
                    # cancel. Choose a real source texel whose direction is
                    # best aligned with the aggregate. Never synthesize one.
                    i=j//3;x=i%dims[0];y=i//dims[0]
                    x0,x1=x*im.width//dims[0],math.ceil((x+1)*im.width/dims[0])
                    y0,y1=y*im.height//dims[1],math.ceil((y+1)*im.height/dims[1])
                    choices=[]
                    for sy in range(y0,y1):
                        for sx in range(x0,x1):
                            v=[2*u/255-1 for u in im.getpixel((sx,sy))]
                            span=math.sqrt(sum(u*u for u in v))
                            if span>=.12:
                                score=sum(a*b for a,b in zip(xyz,v))/span
                                choices.append((score,-((2*sx-x0-x1+1)**2+(2*sy-y0-y1+1)**2),v,span))
                    if not choices:raise ValueError("cancelled texel has no valid source normal")
                    _,_,xyz,length=max(choices);cancelled+=1
                for n,v in enumerate(xyz):
                    buf[j+n]=max(0,min(255,round((v/length*.5+.5)*255)))
                q=math.sqrt(sum((2*k/255-1)**2 for k in buf[j:j+3]))
                dev=max(dev,abs(1-q))
            if dev>.01 or cancelled>dims[0]*dims[1]*.001:
                raise ValueError("normal resample needs separate directional/mip review")
            out=Image.frombytes("RGB",dims,bytes(buf))
            stats={"normalMinBeforeRenormalization":round(floor,6),"normalMaxUnitError":round(dev,6),
                   "sourceMedoidFallbackTexels":cancelled,"totalTexels":dims[0]*dims[1]}
        if role=="metal-rough-linear":
            span=out.getextrema()
            original=im.getextrema()
            if any(lo<minimum or hi>maximum for (lo,hi),(minimum,maximum) in zip(span,original)):
                raise ValueError("packed data filtering escaped original channel ranges")
            stats={"sourceChannelRanges":list(original),"targetChannelRanges":list(span)}
        target=io.BytesIO()
        out.save(target,format="PNG",compress_level=9,optimize=False,**({"icc_profile":profile} if profile else {}))
        data=target.getvalue()
        if Image.open(io.BytesIO(data)).info.get("icc_profile")!=profile or len(data)>len(raw)*.6:
            raise ValueError("texture optimization must retain color encoding and produce material savings")
        return data,{"policyVersion":SCHEMA,"textureRole":role,"sourceColorProfileSha256":
            hashlib.sha256(profile).hexdigest() if profile else None,**stats}
