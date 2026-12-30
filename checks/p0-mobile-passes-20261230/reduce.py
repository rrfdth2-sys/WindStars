"""Aggregate data without serializing meshes, instance payloads or account data."""
import sys, csv,json,hashlib,collections as c
from pathlib import Path
assert __debug__
four,old,trial,out=map(lambda p:Path(p).resolve(),sys.argv[1:])
read=lambda d,k:json.loads((d/k).read_bytes())
pin=lambda b:hashlib.sha256(b).hexdigest()
def save(name,val):
 (out/name).write_text(json.dumps(val,ensure_ascii=False,separators=(',',':'))+'\n')
def copy(d,src,dest=None):
 (out/(dest or src)).write_bytes((d/src).read_bytes())
def writecsv(name,cols,data):
 with (out/name).open('w',newline='') as f:
  w=csv.writer(f,lineterminator='\n')
  w.writerow(cols.split())
  for k,v in sorted(data.items()):w.writerow([*k,*v])
def inc(table,key,*args):
 row=table.setdefault(key,[0]*len(args))
 for j,val in enumerate(args):row[j]+=val
def owner(r):
 k=r['owner'];name=r['name']
 if k=='scenery':
  for v in ['CommonTree_1','CommonTree_5']:
   if name.startswith('cc0/'+v+'/'):return v
  return 'scenery-rest'
 if k=='rail' and r['branch']:
  if r['branch'][-1]=='m02.ridge-tide.exchange.physical-lab':return 'rail-exchange'
  if r['branch'][-1]=='m02.ridge-tide':return 'rail-tide'
 if k=='world' and r['instances']==477 and r['triangles']==163134 and r['kind']=='instanced':return 'world-rock477'
 return k
def tables(d):
 parts={};space={};bloom={};levels={}
 for step in [42,118,148,160,178,184]:
  rows=read(d,'rows-%d.json'%step)
  for r in rows:
   name=r['name'];view=r['pass'];k=owner(r);t=r['triangles']
   assert k!='?'
   alpha=r['transparent']
   outBox=r.get('out',0)
   hidden=(1-outBox)*r.get('below',0)
   units=r.get('units',{});n=r['instances']
   inc(parts,(step,view,k),1,t,alpha,t*alpha,outBox,t*outBox,hidden,t*hidden,
       n if units else 0,units.get('miss',0),units.get('miss',0)*t//n,units.get('cover',0)*t//n)
   if k=='bower':inc(bloom,(step,view,name.split('/plants/bower-')[1].split('/')[0]),1,t)
   if step!=184:continue
   m=r['d']
   band='screen' if m<0 else 'lt48' if m<48 else '48to144' if m<144 else 'ge144'
   key=(view,band,r['layer'],r['y'],'T' if alpha else 'O',r['test'] if 'test' in r else 'screen')
   inc(space,key,1,t)
   if view!='grade':
    for axis,value in [('range',band),('layer',r['layer']),('zero',r['y']),('sourceMaterial','transparent' if alpha else 'opaque'),
      ('object',r['kind']),('frustumFlag',str(int(r['frustum']))),('primitive',r['mode'])]:
     inc(levels,(view,axis,value),1,t)
 return parts,space,bloom,levels
labels='step pass family calls faces alphaCalls alphaFaces boxOutCalls boxOutFaces terrainCalls terrainFaces testedUnits unitBoxOut unitBoxOutFaces unitTerrainFaces'
primary,space,bloom,levels=tables(four)
mobile,unused,noFlowers,_=tables(old)
assert not noFlowers
writecsv('owners.csv',labels,primary)
writecsv('space.csv','pass distance layer y material bound calls faces',space)
writecsv('flower.csv','step pass part calls faces',bloom)
writecsv('bands.csv','pass axis band calls faces',levels)
delta={}
for key in primary.keys()|mobile.keys():
 a=primary.get(key,[0,0])[:2];b=mobile.get(key,[0,0])[:2]
 if a!=b:delta[key]=[*b,*a]
writecsv('original-delta.csv','step pass family releaseCalls releaseFaces fourCalls fourFaces',delta)
for k in ['frames.json','paired.json','guards.json','identity.json']:copy(four,k)
for k in ['frames.json','paired.json','guards.json']:copy(old,k,'original-'+k)
save('camera.json',{n:read(four,'vp-%d.json'%n)for n in [42,118,148,160,178,184]})
receipt={'exit':int((trial/'trial.exit').read_text()),'utc':(trial/'tried').read_text().splitlines()}
receipt['entry']={}
for name,d in [('four',four),('release',old)]:
 if name=='release':
  r=read(d,'mounted')
  receipt['entry'][name]={k:r[k] for k in ('plugin','transformed','compiled','pins','main','typescript')}
 else:
  receipt['entry'][name]={'transformed':pin((d/'mounted.private.ts').read_bytes()),'pins':99,'main':pin((d/'mounted.private.ts').resolve().parent.joinpath('tree/src/main.ts').read_bytes())}
 receipt['entry'][name]['trial']=pin((d/'tree.mjs').read_bytes())
receipt['profile']='temporary'
if (trial/'entry/run.json').exists():
 raw=read(trial,'entry/run.json')
 assert not raw.get('images')
 for k,v in [('driver','compare.mjs'),('observer','observer.js')]:
  assert pin((trial/v).read_bytes())==raw[k]
 for f,k in [('entry/run.json','web.json'),('trial.log','web.log')]:
  import re
  assert not re.search(r'/(?:workspace|home|mnt)/|libfile[_]',(trial/f).read_text())
  copy(trial,f,k)
save('receipt.json',receipt)
print(len(primary),len(space),len(levels),len(delta),receipt['exit'])
