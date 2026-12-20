// Gate for a private M02 multi-service host, not a railway generator. Reuse
// the two existing survey receipts, forbid transfers not verified in them.
import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
const digest=b=>createHash('sha256').update(b).digest('hex');
export function railRecipe(world,root='studio/examples/m02',mode=process.env.WS_U01_REGIONAL??''){
  const north=process.env.WS_U01_NORTH??'',sight=process.env.WS_U01_SIGHT??'';
  assert(sight===''||sight==='1'&&north==='1','Rider sight requires a verified private extension');
  assert(north===''||north==='1'&&mode==='1','North Ring requires the private regional host');
  const extension=process.env.WS_U01_G??'';
  assert(extension===''||extension==='1'&&sight==='1'&&north==='1'&&mode==='1'&&
    process.env.WS_U01_V2_COPY==='1'&&!process.env.WS_U01_MANUAL_LIFT&&!process.env.WS_U01_MANUAL_LIFT_UPPER,
    'U01 G requires isolated v2 storage and no lift aliases');
  if(!mode)return;
  assert(mode==='1'&&process.env.WS_U01_JOINT==='1'&&process.env.WS_M02_DUAL==='1'&&
         process.env.WS_M02_THROUGH==='1'&&!process.env.WS_M02_TEMPLATE&&!process.env.WS_M02_TEMPLATE_OBSTRUCTION,
         'Regional services require a private, dual, through U01 candidate');
  const raw=p=>read(join(root,p+'.json')), manifest=raw('ridge-tide.manifest');
  assert.equal(digest(manifest),'988af1aa2ce1371c53cd8e2d1c43309293799d549943df059a4e401b6c16af18');
  const group=JSON.parse(manifest);
  assert(group.terrain===world&&group.links.length===0&&group.regions.length===2);
  const pins=group.regions.map(r=>{
    assert(r.ports.length===2&&r.ports.every(p=>p.authorized===false&&p.gaugeM===1.06));
    return {name:r.id.slice(4),route:r.routeSha256,works:r.worksSha256};
  });
  pins.push({name:'mirror-lake',route:'04539160a7ba680648ff5739af9801cdfe24e62e8e6c7c9f17ac0439ced94819',
    works:'7998abd951289231f86cd5310e8d29a09c944b45cfa069e0f65e66529d965e3c'});
  assert.deepEqual(pins.map(p=>p.name),['silver-ridge','tide-ledge','mirror-lake']);
  const layers=['L0','L-2','L0'];
  for(const [i,p] of pins.entries()){
    const route=raw(p.name+'.route'),works=raw(p.name+'.earthwork');
    assert.equal(digest(route),p.route,p.name+' route');assert.equal(digest(works),p.works,p.name+' works');
    const {map:m}=JSON.parse(route);
    assert(m.id==='m02.'+p.name&&!m.links.length&&!m.devices.length&&m.ports.length===2);
    assert(m.runs.length===1&&m.runs[0].gaugeM===1.06&&m.runs[0].layer===layers[i]);
  }
  if(north){
    // This is an extension of the same vehicle, not a new service. Both
    // source records stay addressable without rebasing the historical shore.
    const route=raw('north-ring.route'),works=raw('north-ring.earthwork');
    const alignment=digest(raw('north-ring.alignment'));
    assert.equal(alignment,'e0faaec08b8e53439fb3c2e575391f8aef0e030e57b03bb22d889423c609d706');
    assert.equal(digest(route),'5e08e8a45c119bc504e4bc6337ba77643cb8bb231f7d53931d77a137e4874095');
    assert.equal(digest(works),'1fe7875e4e06bc079d462e249deab4c7f5930d7054482410c1b1270bb2f2c42b');
    const m=JSON.parse(route).map;
    assert(m.id==='m02.north-ring'&&m.links.length===1&&m.ports.length===2&&m.devices.length===0&&m.stops.length===1);
    const j=m.links[0];
    assert(j.id==='m02.north-ring.join'&&j.from.regionId===m.id&&j.to.regionId==='m02.mirror-lake'&&
           j.from.portId==='m02.north-ring.shore'&&j.to.portId==='m02.mirror-lake.north');
    assert(m.runs.length===1&&m.runs[0].gaugeM===1.06&&m.runs[0].layer==='L0');
    pins.push({name:'north-ring',route:digest(route),works:digest(works),alignment});
  }
  if(extension){
    const check=(path,expected)=>{
      const bytes=raw(path);
      assert.equal(digest(bytes),expected,path+' fingerprint');
      return JSON.parse(bytes);
    };
    const alignment='b3d1f880e92d988d70fad0681dd83f70c8a9d4d3c3e07ff6506ec3e2ffc1254c';
    const route='047e651407c8af895b4e5455e420009c4fd4ec476e25c18e95bf0c8e588fccc7';
    const works='b23da4199b00a1949c24685118af967e798a46451520481de229307a335fa4c5';
    const geometry='2245bee6f908f51fa99b16ec0e435e4ae42f91894bdec0753332222953e984e1';
    check('silver-foothills.alignment',alignment);
    const foot=check('silver-foothills.route',route), earth=check('silver-foothills.earthwork',works);
    const west=check('jade-west-return.geometry',geometry);
    for(const [m,id,count] of [[foot.map,'m02.silver-foothills',7],[west.map,'m02.jade-west-return',4]]){
      assert(m.id===id&&m.ports.length===2&&!m.devices?.length&&m.stops.length===1&&m.runs.length===1);
      assert(m.runs[0].gaugeM===1.06&&m.runs[0].layer==='L0'&&m.runs[0].edges.length===count);
    }
    const j=foot.map.links[0];
    assert(foot.map.links.length===1&&j.id==='m02.silver-foothills.join'&&
      j.from.portId==='m02.silver-foothills.ring'&&j.to.portId==='m02.north-ring.west');
    assert(earth.benches.length===0&&earth.strips.length===3&&earth.measuredLengthM>41);
    assert(west.map.links.length===0&&west.seam.oldPortId==='m02.jade-south.level.west'&&
      west.seam.newPortId==='m02.jade-west-return.to-jade'&&west.seam.gapM===0&&west.seam.travelDot===1&&
      west.construction.terrainChanges===false&&west.construction.submergedPiers===false);
    pins.push({name:'silver-foothills',route,works,alignment,closed:'m02.silver-foothills.west'},
      {name:'jade-west-return',geometry,closed:'m02.jade-west-return.future-west'});
  }
  return pins;
}
