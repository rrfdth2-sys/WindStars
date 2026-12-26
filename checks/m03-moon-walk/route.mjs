// Resolve the negative-Z root of the original painted lunar ring on the loaded terrain.
import assert from 'node:assert/strict';
export const silver='m02.silver-foothills',tide='m02.ridge-tide';
export const sign='m03-silver-west-ring.private',arc='m03.mirror-north.moon-arc';
export const faces={silver:[-51.5,11.78,-76.943],moon:[28.5,4.20,-76.45]};
export function plan(dist){
  const rim=x=>{
    let lo=-105,hi=-60;
    for(let j=0;j<40;j++){const z=(hi+lo)/2; if(dist(x,z)>91)lo=z;else hi=z}
    const z=+(0.5*(hi+lo)).toFixed(4); assert(Math.abs(dist(x,z)-91)<.0001);
    return [x,z];
  };
  // Measured original station landing & footpath. No rendered or physical trail is added.
  return [['nose',-40.810,-68.616],['ramp',-41.5192,-68.2575],['foot',-42.6184,-67.7892],
    ['turn',-43.7175,-67.3208],['slope',-46.3152,-69.4104],['west',-48.9128,-71.5],
    ['silver',-50.30,-74.15],['join',-47.2062,-73.5],
    ...[-44,-40,-36,-32,-28,-24,-20,-16,-12,-8,-4,0,4,8,12,16,20,24,28].map(x=>['ring'+x,...rim(x)]),
    ['moon',29.95,-80.32],['overlook',32.8,-80.39]];
}
export const route=goals=>[...goals,...goals.slice(0,-1).reverse()];
