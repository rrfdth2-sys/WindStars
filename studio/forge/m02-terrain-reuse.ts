// Two opt-in Forge civil profiles. Same rail station frames, strip rows and
// upward render/collider winding as M02-01; no separate map or physics system.
import { assertStripWinding, offset, type GroundProbe, type RailSurveyLane, type Row, type TerrainGuard, type WorldPoint } from './m02-earthwork';
export type WaterColumn = (x:number,z:number)=>{id:string; surfaceY:number; bedY:number}|null;
type SurveyTerrain = {height:GroundProbe; protect:TerrainGuard; water:WaterColumn};
type Layout = {id:string; halfWidthM:number; topOffsetM:number; stepM:number};
type SlopeLayout = Layout & {kind:'SIDE_SLOPE';cutLimitM:number;fillLimitM:number;featherM:number;cutClearanceM:number;};
type Abutment = {id:string;sM:number;halfLengthM:number;halfWidthM:number};
type CrossingLayout = Layout & {kind:'WATER_SPAN';span:readonly[number,number];beamDepthM:number;
  minFreeboardM:number; shoreBufferM:number; minBedGapM:number; heightLimitM:number; footings:readonly Abutment[] };
const okay=(v:unknown,m:string)=>{if(!v)throw Error('M02 reuse: '+m)};
const rd=(n:number)=>Number(n.toFixed(5));
const v=(p:WorldPoint):WorldPoint=>[rd(p[0]),rd(p[1]),rd(p[2])];
const lerp=(a:number,b:number,u:number)=>a+(b-a)*u;
const clamp=(x:number)=>Math.max(0,Math.min(1,x));
const ease=(x:number)=>clamp(x)**2*(3-2*clamp(x));
function stations(lane:RailSurveyLane, layout:Layout) {
  okay(Number.isFinite(lane.lengthM)&&lane.lengthM>4&&layout.halfWidthM>=1.15&&layout.halfWidthM<=3&&layout.stepM>=.14&&layout.stepM<=.5,
    'invalid or incomplete survey layout');
  const n=Math.ceil(lane.lengthM/layout.stepM);
  return Array.from({length:n+1},(_,i)=>{
    const s=lane.lengthM*i/n,p=lane.at(s);
    return {s,...p,y:p.position[1]+layout.topOffsetM};
  });
}
type CutCenter = {p:WorldPoint; capY:number};
export type SlopeCut = {path:CutCenter[];halfWidthM:number;featherM:number;cutLimitM:number};
export function applySlopeCut(cut:SlopeCut,height:GroundProbe):GroundProbe {
  return (x,z)=>{
    const h=height(x,z);
    let min=Infinity,cap=Infinity;
    for(let i=1;i<cut.path.length;i++){
      const a=cut.path[i-1],b=cut.path[i],dx=b.p[0]-a.p[0],dz=b.p[2]-a.p[2],dd=dx*dx+dz*dz;
      const u=clamp(((x-a.p[0])*dx+(z-a.p[2])*dz)/dd);
      const d=Math.hypot(x-a.p[0]-dx*u,z-a.p[2]-dz*u);
      if(d<min){min=d;cap=lerp(a.capY,b.capY,u);}
    }
    if(min>=cut.halfWidthM+cut.featherM) return h;
    // Bounded cut only. Actual foundation rows carry their positive fill/pier
    // height separately and do not replace the underlying world at all.
    return h-Math.min(cut.cutLimitM,Math.max(0,h-cap))*(1-ease((min-cut.halfWidthM)/cut.featherM));
  };
}
export function reuseHillside(lane:RailSurveyLane, layout:SlopeLayout, terrain:SurveyTerrain){
  okay(layout.featherM>0&&layout.featherM<=.55&&layout.cutLimitM>0&&layout.fillLimitM>0&&layout.cutClearanceM>.01,
    'invalid dry bench limits');
  const frames=stations(lane,layout), cut={path:frames.map(p=>({p:p.position,capY:p.y-layout.cutClearanceM})),
    halfWidthM:layout.halfWidthM,featherM:layout.featherM,cutLimitM:layout.cutLimitM};
  const ground=applySlopeCut(cut,terrain.height);
  const m={checked:0,cutMaxM:0,fillMaxM:0,soilClearM:Infinity,changedProbes:0};
  const rows=frames.map(f=>{
    for(const v0 of [-1,-.88,-.72,-.45,0,.45,.72,.88,1]){
      const P=offset(f.position,f.tangent,0,v0*layout.halfWidthM,f.y), x=P[0],z=P[2],orig=terrain.height(x,z),g=ground(x,z);
      okay(!terrain.protect(x,z)&&!terrain.water(x,z),'hillside bench hits a road, asset or wet cell');
      okay(orig-(f.y-layout.cutClearanceM)<=layout.cutLimitM,'excavation exceeds dry bench cut budget');
      okay(f.y-g>=-.001&&f.y-g<=layout.fillLimitM,'slope shoulder lacks physical clearance or support');
      m.checked++;m.cutMaxM=Math.max(m.cutMaxM,orig-g);m.changedProbes+=+(orig-g>1e-7);
      m.fillMaxM=Math.max(m.fillMaxM,f.y-g);m.soilClearM=Math.min(m.soilClearM,f.y-g);
    }
    for(const b of [-1,1]){
      const [x,,z]=offset(f.position,f.tangent,0,b*(layout.halfWidthM+layout.featherM));
      okay(!terrain.protect(x,z)&&!terrain.water(x,z),'cut feather reaches protected ground');
    }
    const left=offset(f.position,f.tangent,0,-layout.halfWidthM,f.y),right=offset(f.position,f.tangent,0,layout.halfWidthM,f.y);
    return {left:v(left),right:v(right),leftGroundY:rd(ground(left[0],left[2])),rightGroundY:rd(ground(right[0],right[2]))};
  });
  return {id:layout.id,kind:layout.kind,cut,rows,measurements:{...m,triangles:assertStripWinding(layout.id,rows)},
    footing:'continuous low-sided retaining/ballast section'};
}
export function reuseShoreSpan(lane:RailSurveyLane, layout:CrossingLayout, terrain:SurveyTerrain){
  const [start,end]=layout.span;
  okay(start>0&&end<lane.lengthM&&end-start>=4&&layout.beamDepthM>=.18&&layout.minFreeboardM>=.50&&layout.shoreBufferM>=.75,
    'invalid crossing envelope');
  okay(layout.footings.length===2&&layout.footings[0].sM===start&&layout.footings[1].sM===end&&
    new Set(layout.footings.map(f=>f.id)).size===2,'empty, missing or disconnected dry abutment');
  const m={wetProbes:0,waterIds:new Set<string>(),drySupportProbes:0,minFreeboardM:Infinity,minBedGapM:Infinity,
    footHeightMinM:Infinity,footHeightMaxM:0,shoreYDeltaM:0,firstWetM:Infinity,lastWetM:-Infinity};
  const frames=stations(lane,layout);
  const wet=(s:number,o:number,dy=0)=>{
    const f=lane.at(s),[x,,z]=offset(f.position,f.tangent,0,o);
    return terrain.water(x+dy,z);
  };
  const support=layout.footings.map(f=>{
    okay(f.halfLengthM>=.28&&f.halfLengthM<=1.2&&f.halfWidthM>=layout.halfWidthM&&f.halfWidthM<=layout.halfWidthM+.4,
      'abutment is absent or does not carry the deck');
    const field=[];
    for(const u of [-f.halfLengthM,0,f.halfLengthM])for(const x0 of [-f.halfWidthM,0,f.halfWidthM]){
      const p=lane.at(f.sM+u),top=p.position[1]+layout.topOffsetM-layout.beamDepthM;
      const Q=offset(p.position,p.tangent,0,x0,top), h=terrain.height(Q[0],Q[2]),rise=top-h;
      okay(!terrain.protect(Q[0],Q[2]),'abutment would alter a protected road or structure');
      okay(!terrain.water(Q[0],Q[2]),'abutment penetrates a wet cross section');
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4,b=layout.shoreBufferM;
        okay(!terrain.water(Q[0]+b*Math.cos(a),Q[2]+b*Math.sin(a)),'abutment lacks required dry shoreline margin');
      }
      okay(rise>=.06&&rise<=layout.heightLimitM,'unsupported abutment or excessive retaining height');
      m.drySupportProbes++;m.footHeightMinM=Math.min(m.footHeightMinM,rise);m.footHeightMaxM=Math.max(m.footHeightMaxM,rise);
      field.push({deck:v(Q),foot:v([Q[0],h,Q[2]])});
    }
    return {id:f.id,sM:f.sM,field};
  });
  const rows=frames.map(f=>{
    for(const v0 of [-1,-.66,-.33,0,.33,.66,1]){
      const [x,,z]=offset(f.position,f.tangent,0,v0*layout.halfWidthM),h=terrain.height(x,z), w=terrain.water(x,z);
      // Protected existing road/bridge remains out of this independent rail strip.
      okay(!terrain.protect(x,z),'crossing uses a protected road or structure');
      if(w){
        okay(f.s>start+layout.footings[0].halfLengthM&&f.s<end-layout.footings[1].halfLengthM,'wet foundation outside open clear span');
        const bottom=f.y-layout.beamDepthM, margin=bottom-w.surfaceY;
        okay(margin>=layout.minFreeboardM&&bottom-w.bedY>=layout.minBedGapM,'deck blocks water, visual freeboard or riverbed clearance');
        m.wetProbes++;m.waterIds.add(w.id);m.firstWetM=Math.min(m.firstWetM,f.s);m.lastWetM=Math.max(m.lastWetM,f.s);
        m.minFreeboardM=Math.min(m.minFreeboardM,margin);m.minBedGapM=Math.min(m.minBedGapM,bottom-w.bedY);
      }else if(f.s<start||f.s>end){
        okay(f.y-h>=-.06&&f.y-h<=layout.heightLimitM+layout.beamDepthM,'unsupported bank approach or unapproved earth cut');
      }
    }
    const left=offset(f.position,f.tangent,0,-layout.halfWidthM,f.y),right=offset(f.position,f.tangent,0,layout.halfWidthM,f.y);
    return {left:v(left),right:v(right),leftGroundY:rd(terrain.height(left[0],left[2])),rightGroundY:rd(terrain.height(right[0],right[2]))};
  });
  okay(m.wetProbes>15&&m.waterIds.size===1,'does not bridge one complete actual water body');
  okay(!wet(0,0)&&!wet(lane.lengthM,0),'water body does not have two dry ends');
  return {id:layout.id,kind:layout.kind,span:layout.span,beamDepthM:layout.beamDepthM,rows,abutments:support,
    measurements:{...m,waterIds:[...m.waterIds],triangles:assertStripWinding(layout.id,rows)},
    terrainChanges:false, submergedPiers:false };
}
