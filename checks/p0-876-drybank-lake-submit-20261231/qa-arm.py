"""Use the same input observer. Replace only isolated observer paths and pinned candidate digests."""
from pathlib import Path
from validation import validate,h
import json,sys
assert __debug__ and sys.argv[1]=='--empty-only'
a,d,out=[Path(k).resolve()for k in sys.argv[2:]]
proof=validate(a,d)
here=Path(__file__).resolve().parent
assert h(here/'capture.mjs')=='d9dcbfaed6adf2fa471671c93e7c417d54ec783e94ca967f7799eaf25f64d2b0'
assert h(here/'observer.mjs')=='61d69c24c19cc03182bb4c0644e91b431bfd864c8cdf28f4a2c80cc52bde078a'
s=(here/'capture.mjs').read_text()
for old,new in [(proof['originalDOM'],proof['testDOM']),(proof['before']['observed'],proof['candidate']['observed']),("new URL('../'+p,import.meta.url)","new URL(p,"+json.dumps(here.parent.as_uri()+'/')+")")]:
 assert s.count(old)==1
 s=s.replace(old,new)
o=(here/'observer.mjs').read_text()
needle='const id=o.id'
assert o.count(needle)==1
o=o.replace('const ids={}', 'const ids={},tiles=[]').replace('return {m,ids}', 'return {m,ids,tiles}').replace('projected:v.m,ids:v.ids','projected:v.m,ids:v.ids,tiles:v.tiles')
o=o.replace(needle,needle+"""
   const attrs=o.geometry?.attributes,keys=Object.keys(attrs??{}).join(',')
   if(!o.name&&o.parent===s&&o.isMesh&&o.material?.isShaderMaterial&&['position,tint,sway','position,shade,softness'].includes(keys)){
    const n=Object.values(attrs).map(a=>a.count)
    const idx=o.geometry.index?.count??-1
    const empty=n.every(k=>k===0)&&(idx===0||idx===-1)
    assert(!o.children.length&&!o.castShadow&&o.visible===!empty)
    tiles.push([id,keys.includes('tint')?'meadow':'under',...n,idx,+o.visible,+o.castShadow])
   }
""")
out.mkdir()
for name,data in [('capture.mjs',s),('observer.mjs',o),('validation.json',json.dumps(proof,indent=1)+'\n')]:
 (out/name).write_text(data)
