// Gate for a private M02 multi-service host, not a railway generator. Reuse
// the two existing survey receipts, forbid transfers not verified in them.
import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
const digest=b=>createHash('sha256').update(b).digest('hex');
export function railRecipe(world,root='studio/examples/m02',mode=process.env.WS_U01_REGIONAL??''){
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
  return pins;
}
