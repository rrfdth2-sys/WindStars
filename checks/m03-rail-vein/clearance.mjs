// Read only real local output and the M02 cartography delta files. Distances are in metres.
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const read=p=>fs.readFileSync(p),json=p=>JSON.parse(read(p)),sha=b=>createHash('sha256').update(b).digest('hex');
const blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
export const other={
  "ref": "68fba3883efae8b87afbae7d980cad8742a45209",
  "areas": [
    [
      "windcomb",
      [
        [
          -37.83966,
          16.47456,
          118.0094
        ],
        [
          -20.05125,
          26.77732,
          133.26036
        ]
      ]
    ],
    [
      "petalshade",
      [
        [
          -62.83812,
          9.07884,
          114.71404
        ],
        [
          -43.05691,
          24.72191,
          132.31095
        ]
      ]
    ],
    [
      "mica-brow",
      [
        [
          -117.882,
          -9.473356,
          -100.263445
        ],
        [
          -105.818,
          -3.430721,
          -98.618783
        ]
      ]
    ],
    [
      "copper-slit",
      [
        [
          -90.226573,
          -9.452155,
          -104.188
        ],
        [
          -88.80422,
          -6.331645,
          -97.702479
        ]
      ]
    ],
    [
      "swallow-pass",
      [
        [
          118.33277,
          6.55318,
          -47.11553
        ],
        [
          153.0601,
          26.686,
          -10.35467
        ]
      ]
    ],
    [
      "ridge-dye",
      [
        [
          -130.22945,
          26.71512,
          -229.22899
        ],
        [
          -120.39725,
          30.4028,
          -219.01835
        ]
      ]
    ]
  ]
};
export const railSource={commit:'3016d7acefe36c0010bb9dc8c5729e240f1d48e5',files:{'surface.json':'fb36699acd660d2b88583b2a67b9e09a61bdbf2c','below.json':'a1642e7bdfb9c564fe293420d612f6eeabb8eb33'}};
const distance=(a,b)=>Math.hypot(...a[0].map((x,i)=>Math.max(0,x-b[1][i],b[0][i]-a[1][i])));
const rail=[];
let count=0;
for(const [name,h]of Object.entries(railSource.files)){
 const data=read('private/'+name);assert.equal(blob(data),h,name);
 for(const [id,rows]of Object.entries(JSON.parse(data))){
   assert.equal(rows.length%4,0);let prev,xyz=[0,0,0,0];const points=[];
   for(let i=0;i<rows.length;i+=4){
    xyz=xyz.map((x,k)=>x+rows[i+k]);
    const [s,...p]=xyz.map(n=>n/10000);
    if(prev)assert(s>prev.s);
    const step=prev?Math.hypot(...p.map((x,j)=>x-prev.p[j])):0;
    points.push({id,s,p,step});prev=points.at(-1);
   }
   rail.push(points);count+=points.length;
 }
}
assert.equal(rail.length,104);
export function clearance(box){
 const sites=other.areas.map(([id,region])=>({id,gap:distance(box,region)}));
 let min=Infinity,nearest;
 for(const pts of rail){
   const margin=Math.max(...pts.map(t=>t.step))*.5+.002;
   for(const point of pts){
    const delta=distance(box,[point.p,point.p])-margin;
    if(delta<min){min=delta;nearest={id:point.id,s:point.s,xyz:point.p,margin,lowerSampleM:delta}}
   }
 }
 return {box,sites,axes:rail.length,count,nearest,after1_28m:min-1.28,buffer3d:distance(box,Array(2).fill([-72.25243308,30.44546425,-177.98797371]))};
}
if(process.argv[2]==='survey'){
 const initial=json('private/field.json'),lamp=initial.lamps.find(q=>Math.abs(q[0]+120.5)<.001);
 const source=['src/main.ts','src/world/world.ts','src/physics.ts','src/game.ts','src/cartography/karst.ts','src/cartography/regional-rock.ts',
  'src/cartography/galleries.ts','src/cartography/excavation.ts','src/cartography/rock-finish.ts','src/cartography/miner-lanterns.ts',
  'studio/examples/m02/tide-ledge.route.json','studio/examples/m02/tide-ledge.earthwork.json','tests/m03-creekwind-host.local.mjs','tests/m03-jade-link-host.local.mjs'];
 const files=Object.fromEntries(source.map(f=>[f,sha(read('source/'+f))]));
 const recovery=sha(read('recovery/WindStars-Local-Workspace-20261223.zip'));
 assert.equal(recovery,'26b33bf6d49e63a65ec6a7366d24fec174cf86bd56b508af6a9cec0656665811');
 assert.equal(initial.station,'m02.tide-ledge.b');assert.equal(initial.draw,50418);
 const pre=clearance([[-126.5,-23.74,-203.4],[-115,-21,-201.3]]);
 assert(pre.sites.every(v=>v.gap>35)&&pre.after1_28m>8&&pre.buffer3d>50);
 const evidence={base:'5199ac4c8317842474c47dfaadbc929b450591b1',recovery,files,other:other.ref,railSource,source:'R20 isolated survey. M02 R8 axes cross-check only. No traffic authority or test outside this site.',
  entry:'src/cartography/m02-dual-entry.ts',nativeHost:'tests/m03-jade-link-host.local.mjs',fixture:'synthetic start at existing S12, original Rapier shell, 3 parked services, no WebGL',
  input:sha(read('private/field.json')),station:initial.station,start:initial.position,roster:initial.roster,existingLantern:lamp,
  crossSection:'Rows [x,down,up,north*4,south*4] from z=-200. Vertical origin y=-24.6. Horizontal y=-25.8,-24.8,-23.8,-22.8. Ray [distance,nx,ny,nz,shape].',
  rays:initial.rows.length*10,nearLamp:initial.rows.filter(row=>Math.abs(row[0]+120.5)<=1.01),
  pre,retainedHolds:['prior station seams and shaft constraints','prior M03 whole-frame timing and screenshot','P0 integration','Android']};
 assert(lamp);assert.equal(initial.rows.length,61);
 fs.writeFileSync(new URL('survey.json',import.meta.url),JSON.stringify(evidence,null,2)+'\n',{flag:'wx'});
 console.log('survey PASS',pre.nearest,pre.sites);
}
