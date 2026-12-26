// Resolve the negative-Z root of the original painted lunar ring on the loaded terrain.
import assert from 'node:assert/strict';
export const silver='m02.silver-foothills',tide='m02.ridge-tide';
export const sign='m03-silver-west-ring.private',arc='m03.mirror-north.moon-arc';
export const faces={silver:[-51.5,11.78,-76.943],moon:[28.5,4.20,-76.45]};
export function paintedPlan(dist){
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
// The painted ring crosses the original corner pavilion at (-34,-81).
// Walk its north shoulder on existing ground. No level or collider edits.
export function plan(dist){
  const bends={
    'ring-40':[['ring-40',-40.25,-81.2],['ring-39',-39.9,-84.15],['ring-38',-38.65,-86.05]],
    'ring-36':[['ring-36',-36,-86.8]],
    'ring-32':[['ring-32',-32,-86.8]],
  };
  return paintedPlan(dist).flatMap(row=>bends[row[0]]??[row]);
}
export const route=goals=>[...goals,...goals.slice(0,-1).reverse()];

export function sections(dist){
  const rows=[];
  let back=false,guide=[];
  for(const goal of route(plan(dist))){
    const [name]=goal;
    if(name.startsWith('ring')){
      guide.push(goal);
      if(!(back?['ring0','ring-32','ring-40','ring-44']:['ring-38','ring-32','ring0','ring28']).includes(name))continue;
    }
    const tolerance=['foot','ramp','turn','nose'].includes(name)?.105:['moon','silver'].includes(name)?.145:.22;
    rows.push({goal,tolerance,guide,back});guide=[];
    if(name==='overlook')back=true;
  }
  return rows;
}
export function pace(tol,steer,aim,l,x){
  const corner=steer&&x< -33&&x> -42;
  return Math.max(tol<.05?.013:.03,Math.min(steer?(aim.drift>.65?.51:corner?.64:.85):.975,l*(tol<.05?.55:.68)));
}
// Look ahead along the existing path using only live XZ feedback from the game.
export function guidePath(origin,goals){
  const pts=[[origin[0],origin[2]],...goals.map(q=>q.slice(1))],segments=[];
  let sum=0;
  for(const [i,[x,z]]of pts.slice(1).entries()){
    const [a,b]=pts[i],u=x-a,v=z-b,len=Math.hypot(u,v);
    assert(len>0);segments.push({a,b,u,v,len,at:sum});sum+=len;
  }
  return p=>{
    let drift=Infinity,pos=0;
    for(const {a,b,u,v,len,at}of segments){
      const t=Math.max(0,Math.min(1,((p[0]-a)*u+(p[2]-b)*v)/(len*len)));
      const cross=Math.hypot(p[0]-a-u*t,p[2]-b-v*t);
      if(cross<drift){drift=cross;pos=at+len*t;}
    }
    const look=Math.min(sum,pos+(drift>.65?.65:1.95));
    const segment=segments.find(q=>q.at+q.len>=look)??segments.at(-1);
    const f=(look-segment.at)/segment.len;
    return {x:segment.a+segment.u*f,z:segment.b+segment.v*f,drift,pos};
  };
}
