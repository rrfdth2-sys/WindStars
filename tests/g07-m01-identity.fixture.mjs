/** Test-only explicit identity adapter. No map, storage, compiler or game import. */
const expectedTranslation=[249000,-10400,171000];
const allowedSource=[-137000,-9000,-18000,-131000,11000,-14000];
const allowedFixture=[112000,-19400,153000,118000,600,157000];
const allowedSourceBySlot={upper:"M01-MAIN-SEAM",lower:"M02-ABANDONED-BRANCH"};
const oldRegionIds=[
  "windstars.base.selenite","windstars.base.network.ore-line",
  "windstars.base.network.prism-atrium","windstars.base.network.vault-link",
];
const fixturePrefix="p3-generated-g07test-";
const syntheticNamespace="windstars.test.g07-m01-fixture-save.v1/";
function strict(v,keys){
  return v!==null&&typeof v==="object"&&!Array.isArray(v)&&
    Object.keys(v).sort().join(",")===keys.slice().sort().join(",");
}
function exactNumberArray(v,a){
  return Array.isArray(v)&&v.length===a.length&&v.every((s,i)=>Number.isSafeInteger(s)&&s===a[i]);
}
function inBounds(p,b){
  return Array.isArray(p)&&p.length===3&&p.every((n,i)=>Number.isSafeInteger(n)&&n>=b[i]&&n<=b[3+i]);
}
function pinned(raw){
  if(typeof raw!=="string"||new TextEncoder().encode(raw).byteLength>2048)throw Error("G07_TEST_CONTRACT_SIZE");
  let v;
  try{v=JSON.parse(raw);}catch{throw Error("G07_TEST_JSON");}
  if(!strict(v,["schema","purpose","translationMm","sourceBoundsMm","fixtureBands"])||
     v.schema!=="windstars.test.g07-source-to-shell.1"||v.purpose!=="metadata-only-isolated-crossing")
    throw Error("G07_TEST_SCOPE");
  if(!exactNumberArray(v.translationMm,expectedTranslation))throw Error("G07_TEST_TRANSLATION");
  if(!exactNumberArray(v.sourceBoundsMm,allowedSource))throw Error("G07_TEST_BOUNDS");
  if(!Array.isArray(v.fixtureBands)||v.fixtureBands.length!==2)throw Error("G07_TEST_BAND_COUNT");
  return v;
}
export function readM01IdentityLab(raw){
  const {fixtureBands}=pinned(raw);
  const bySlot=new Map(), bySource=new Map(), byFixture=new Map(), usedNamespaces=new Set();
  for(const b of fixtureBands){
    if(!strict(b,["slot","sourcePassageId","sourceLayer","fixtureRegionId","fixtureLayer"])||
      !Object.hasOwn(allowedSourceBySlot,b.slot)||typeof b.sourcePassageId!=="string"||typeof b.fixtureRegionId!=="string")
       throw Error("G07_TEST_BAND");
    if(oldRegionIds.includes(b.sourcePassageId)||oldRegionIds.includes(b.fixtureRegionId)||
       b.sourcePassageId.startsWith("windstars.base.")||b.fixtureRegionId.startsWith("windstars.base."))
       throw Error("G07_TEST_LEGACY_REGION_ALIAS");
    if(bySlot.has(b.slot)||bySource.has(b.sourcePassageId)||byFixture.has(b.fixtureRegionId))
       throw Error("G07_TEST_DUPLICATE_BAND");
    const row=Object.freeze({...b,scratchKey:syntheticNamespace+b.slot});
    if(usedNamespaces.has(row.scratchKey)||oldRegionIds.includes(row.scratchKey))
       throw Error("G07_TEST_SLOT_ALIAS");
    usedNamespaces.add(row.scratchKey);
    bySlot.set(b.slot,row);bySource.set(b.sourcePassageId,row);byFixture.set(b.fixtureRegionId,row);
  }
  for(const b of bySlot.values()){
    if(allowedSourceBySlot[b.slot]!==b.sourcePassageId||b.fixtureRegionId!==fixturePrefix+b.slot||
       b.sourceLayer!=="L-1"||b.fixtureLayer!==(b.slot==="upper"?"L-1":"L-2"))
       throw Error("G07_TEST_SOURCE_SLOT_PIN");
  }
  function mapPoint(p,dir){
    const [before,after]=dir===1?[allowedSource,allowedFixture]:[allowedFixture,allowedSource];
    if(!inBounds(p,before))throw Error("G07_TEST_POINT_SCOPE");
    const q=p.map((n,i)=>n+dir*expectedTranslation[i]);
    if(!inBounds(q,after))throw Error("G07_TEST_POINT_SCOPE");
    return q;
  }
  return Object.freeze({
    toFixture:p=>mapPoint(p,1),
    toSource:p=>mapPoint(p,-1),
    fromSource:(id,layer)=>{
      const row=bySource.get(id);
      if(!row||row.sourceLayer!==layer)throw Error("G07_TEST_SOURCE_NOT_PINNED");
      return row;
    },
    fromFixture:(id,layer)=>{
      const row=byFixture.get(id);
      if(!row||row.fixtureLayer!==layer)throw Error("G07_TEST_FIXTURE_NOT_PINNED");
      return row;
    },
  });
}
