import assert from 'node:assert/strict';
import test from 'node:test';
import {TrackPath} from './track-path.ts';
const v=(x,y,z)=>({x,y,z});
const leg=(points,dir=1,edgeId='p')=>({edgeId,dir,points});
const path=(...points)=>new TrackPath([leg(points)],8);
const approx=(a,b,eps=1e-6)=>assert(Math.abs(a-b)<=eps,`${a} != ${b}`);
test('admission rejects empty, malformed direction, NaN, vertical and per-edge collapse early',()=>{
 assert.throws(()=>new TrackPath([],8),/PATH_EMPTY/);
 assert.throws(()=>new TrackPath([leg([v(0,0,0),v(1,0,0)],0)],8),/PATH_EDGE/);
 assert.throws(()=>path(v(0,0,0),v(1,NaN,0)),/PATH_POINT/);
 assert.throws(()=>path(v(0,0,0),v(0,3,0)),/PATH_VERTICAL/);
 assert.throws(()=>path(v(0,0,0),v(0,0,0)),/PATH_DEGENERATE_EDGE/);
 assert.throws(()=>new TrackPath([leg([v(0,0,0),v(1,0,0)]),leg([v(1,0,0),v(1,0,0)],1,'q')],8),/PATH_DEGENERATE_EDGE/);
 assert.throws(()=>new TrackPath([leg([v(0,0,0),v(1,0,0)])],NaN),/PATH_RADIUS/);
 assert.throws(()=>new TrackPath([leg([v(0,0,0),v(1,0,0)])],2,8),/PATH_RADIUS/);
 assert.throws(()=>path(v(Number.MAX_VALUE,0,0),v(-Number.MAX_VALUE,0,0)),/PATH_NONFINITE_SEGMENT/);
});
test('spatial arc grade maximum includes interior rather than only endpoint slopes',()=>{
 const p=path(v(0,0,0),v(5,3,0),v(5,6,5));
 let peak=0,peakQ=-1;
 for(let i=0;i<=5000;i++){
  const q=p.length*i/5000, y=Math.abs(p.sample(q).tangent.y);
  if(y>peak){peak=y;peakQ=q;}
 }
 approx(p.maxGradeSin(),peak);assert(peak>.64699&&peakQ>1&&peakQ<p.length-1);
 assert.throws(()=>path(v(0,0,0),v(1,4,0),v(0,8,0)),/PATH_VERTICAL/);
});
test('invalid queries reject and accepted same geometry detaches from source/readback edits',()=>{
 const pts=[v(0,0,0),v(2,0,0),v(4,0,0)], p=path(...pts);
 pts[1].x=200;
 const snap=p.sample(3);snap.tangent.x=0;
 approx(p.sample(3).pos.x,3);approx(p.sample(3).tangent.x,1);
 assert.throws(()=>p.sample(NaN),/PATH_NONFINITE_ARC/);
 assert.throws(()=>p.toEdge(Infinity),/PATH_NONFINITE_ARC/);
 assert.throws(()=>p.physicalDistance(0,NaN),/PATH_NONFINITE_ARC/);
 assert.throws(()=>p.locate(v(NaN,0,0),0),/PATH_PROJECTION/);
 assert.throws(()=>p.fromEdge("p",7),/PATH_STATION/);
 assert.throws(()=>p.fromEdge("p",1,-1),/PATH_STEP/);
});
test('reverse and repeated edge route preserve stable offsets; tangent extension still exists for tread references',()=>{
 const points=[v(0,0,0),v(4,0,0)];
 const p=new TrackPath([leg(points,-1)],8);
 approx(p.sample(0).pos.x,4);
 approx(p.sample(-.5).pos.x,4.5);
 approx(p.sample(4.5).pos.x,-.5);
 approx(p.fromEdge("p",1),3);
 assert.deepEqual(p.toEdge(3),{edgeId:"p",s:1,dir:-1});
 approx(p.physicalDistance(4.6,-.7),-5.3);
 const vec=[v(0,0,0),v(4,0,0),v(4,0,4),v(0,0,4),v(0,0,0)];
 const r=new TrackPath([leg(vec,1),leg(vec,1)],2);
 approx(r.fromEdge("p",2,1),18);
});
