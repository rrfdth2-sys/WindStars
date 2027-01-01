"""Read the compiled terrain observations and compare them with the byte-pinned 74b4b8c traces.
With --archive, also revalidate the historical A/B receipts from that check directory."""
import hashlib,base64,gzip,json,sys
from pathlib import Path
if not __debug__:raise SystemExit('assertions required')
here=Path(__file__).resolve().parent
def sha(data):return hashlib.sha256(data).hexdigest()
def j(name):return json.loads((here/name).read_bytes())
def h(name):return sha((here/name).read_bytes())
def canon(obj,sort=True):return sha(json.dumps(obj,sort_keys=sort,separators=(',',':'),ensure_ascii=False).encode())
m=j('build.json');s=j('source.json');l=j('launcher.json');b=j('rebuild.json')
r=j('cpu-run.json');host=j('cpu-host.json');c=j('cpu-boundary.json')
assert s['p1']==b['oldSource'] and s['p1web']==b['oldManifest']
assert b['newSource']==m['source']==l['source']==host['source']==s['source']
assert b['newManifest']==m['manifest']==l['web']==host['web']==r['manifest']
assert l['index']==m['index']==r['webAfter']and r['plan']==host['main']==m['indexSHA']
assert host['script']==h('cpu.py') and r['observed']!=r['plan'] and not host['entryOverlay']
assert b['p1ArchivesUnchanged']and b['verifiedFromIndependentPrivateArchive'] and b['allFilesByteMatched']
assert (b['candidateFiles'],b['sourceCount'],b['identicalSourceFiles'],b['assetCount'],b['runtimeCount'])==(121,876,874,70,17)
assert s['defaultOn']and s['duplicateRefused']and s['rollbackVerified']and s['priorTerrainTreeVerified']
assert set(s['changes'])=={'src/land.ts','tools/m04-69.mjs'} and h('terrain.patch')==s['patches']['terrain.patch']=='3f3b740afd9561caf2b0cf2cc936ef905a7c6d7c8bc945aa7804fae831afc5a3'
assert s['changes']['src/land.ts']['after']=='8abb8cccb91074c66bf09399cc38e700b1670b127d7ec99fde084da9c8a90480'
assert all(h(n)==v for n,v in s['patches'].items())
assert (m['pins'],m['effective'],m['rejected'],m['storage'],m['entries'],m['identicalAssets'],m['reachable'],m['chunks'])==(102,57,6,30,101,70,29,29)
assert m['typecheck']and not m['flagsAdded'] and m['direct']and not l['memoryOverlay']
assert c['singleBankBytes']==25992 and len(c['tests'])==15 and c['providerSwitch']and c['reset']and c['retryNonFinite']
assert c['compiled']=='1545eca6a68527aff6ffd9737e983bd51fa3722d92d1f62df929f70ffc8b4a0b'
keys={'gear':'73c78831c31135938357b735e3d2de52f4dc488f60f72d8ac095106d3fd4c5a5','frames':'751e9018e5c26e980fd400dfbed7f16633ec8a3ff29065e7c930b96eab294c00','actions':'1ca6a52c5f75a9f450699ee6520ce00eef3e2915d0adeda252ff3d5994feb6b3','terrain':'04515fefb9b4f3154e532cc831e05bba11c91f58e6a69297022beae975d293ab','negative':'79721edbe1abe8ecd77a92f8534b6ab55c4a9ef8c2a6e31087bbd8d391a85b0b','roster':'3e12b2d7b219e6cdf28ec076f2020493a291ea1cc62b4339102197d59a947f1f'}
for k,v in keys.items():assert canon(r[k])==v,k
if sys.argv[1:]:
 assert len(sys.argv)==3 and sys.argv[1]=='--archive'
 a=Path(sys.argv[2]);blob=(a/'runs.gz.b64').read_bytes()
 assert sha(blob)=='67a419000738c6d4d3767a108786c63e0161ce2c14b47c039520d9e8ae53ee00'
 history=json.loads(gzip.decompress(base64.decodebytes(blob)))
 idx=json.loads((a/'index.json').read_bytes())
 for n in ['route/A1','route/B2','route/A3']:
  entry=history[n].encode()
  assert [len(entry),sha(entry)]==idx[n]
  ref=json.loads(entry)
  for k in [*keys,'inventoryObserver','readyFiles','endFiles']:assert ref[k]==r[k],(n,k)
 prev=json.loads((a/'guard.json').read_bytes())
 for k in ('singleBankBytes','tests','providerSwitch','reset','retryNonFinite'):assert c[k]==prev['guard'][k]
 assert prev['instrumented']['base']['calls']==r['terrainReads']['reads']
 assert prev['instrumented']['seedAfter']==r['immediate']['seed']
 assert json.loads((a/'immediate.json').read_bytes())['immediate']==r['immediate']['digest']
tiles=r['terrain'];first=r['immediate'];stats=r['terrainReads']
assert r['node']=='v24.24.0'and r['mode']=='compiled-unified'
assert len(tiles['hashes'])==len(first['hashes'])==123
assert first['digest']==canon(first['hashes'],False)=='4861d14b2eb1a58ed20c56e21c93815f2a0fb65b24151d8239626a7fc726c925'
assert tiles['digest']==canon(tiles['hashes'],False)=='c573175956a6ef72f1ce3f77536a22ec183fa9bb956c8c7acb2487c3b6c3f045'
tinted=[a[:2]for a,b in zip(first['hashes'],tiles['hashes'])if a!=b]
assert tinted==[[-78,130],[-26,130]]
assert [tiles[k]for k in ['base','outer','cuts','stone','high','low','extra','edges']]==[100,23,10,7,539702,106082,32807,11888]
assert first['openings']==tiles['openings']==529 and first['filled']==tiles['filledOpenings']==0
assert tiles['candidateCorners']==tiles['representedCorners']==415
assert r['gear']=={'before':[287,529,8,1],'after':[3162407939,529,8,1]}and first['seed']==3162407939
assert stats=={'tiles':100,'requests':1966300,'reads':323300,'hits':1643000,'seeded':280900,'bankBytes':25992}
assert stats['requests']==stats['reads']+stats['hits']==stats['seeded']*7
assert r['roster']==dict(enrolled=19630,streaming=42,stable=19588)
assert [q['steps']for q in r['frames']]==[6,12,19,25,32,38,45,51,58,64]
observations=[]
for f in r['frames']:
 assert f['grounded'] and f['steps']==f['restored']and f['quality']==2 and f['resolution']==1 and f['size']==[1280,720]
 assert [f[k]for k in ['bodies','sealed','vehicles','lifts','buffers','bones','clips','closed','authority']]==[627,7784,5,2,[True,True],65,28,True,False]
 if 'inventory'not in f:continue
 v=f['inventory']
 assert v['count']==f['colliders']==19588+sum(t for _,t in v['streamed'])==sum(v['types'].values())
 assert len(v['streamed'])==9 and f['support']['standing'] and not f['support']['unsafeAirAccepted']
 observations.append(dict(stage=f['stage'],steps=f['steps'],layer=f['layer'],registered=v['count'],enabled=v['enabled'],active=f['active'],colliderHash=v['digest'],streamHash=v['streamDigest'],standing=True))
assert len(observations)==5
assert r['frames'][0]['renderer']==dict(calls=4755,triangles=6625766)
assert r['negative']==dict(deny=[['outside',True],['lake',True],['invalid',True]],blocked=[True,True,True,False],actorUnmoved=True,restoredCentre='-1,3')
assert len(r['actions'])==14
assert [v[0]for v in r['actions'] if v[0]not in ('settings','close','map','layer')]==['site-6','site-4','windstars.base.strata.crystal','site-0']
print(json.dumps(dict(source=s['source'],manifest=m['manifest'],cpuRaw=h('cpu-run.json'),compiledMain=r['plan'],mode=r['mode'],reference='74b4b8ce44bf0ab7e52bffed52ca677fe6087325',canonicalReferenceHashes=keys,counts=stats,lookupReductionPercent=round(100*stats['hits']/stats['requests'],3),drawListOnly=True,terrainImmediate=first['digest'],m04TintLocations=tinted,readyTerrain=tiles['digest'],terrainProperties={k:v for k,v in tiles.items()if k not in ('hashes','digest')},beforeAfter=r['gear'],boundaryCases=len(c['tests']),providerChanged=True,restoredSteps=64,frames=10,observations=observations,negative=r['negative'],menuHandlerInputs=True,realTouchInCPU=False,graphicsTimingClaim=False,deviceFPS='NOT RUN'),indent=1,ensure_ascii=False))
