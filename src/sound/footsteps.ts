import {SURFACES,finite,validatePosition,type AudioFrame,type Position,type Surface} from './types.js';
/** Distance cadence uses actual traveled horizontal distance; no catch-up bursts. */
export class Footsteps {
  private previous:Position|null=null; private distance=0; private surface:Surface|null=null;
  reset(){this.previous=null;this.distance=0;this.surface=null;}
  update(f:AudioFrame):Surface|null {
    validatePosition(f.position);
    const dt=finite(f.dt,'dt'),speed=finite(f.speed,'speed');
    if(dt<0||speed<0)throw new RangeError('negative movement');
    if(f.surface!==null&&!SURFACES.includes(f.surface))throw new Error('unknown surface');
    const prior=this.previous;this.previous={...f.position};
    if(f.discontinuity||!f.grounded||f.suppressSteps||f.surface===null||speed<0.35||dt===0||dt>0.25){this.distance=0;this.surface=null;return null;}
    if(!prior||this.surface!==f.surface){this.distance=0;this.surface=f.surface;return null;}
    const moved=Math.hypot(f.position.x-prior.x,f.position.z-prior.z);
    // Reject teleport and large discontinuities; speed is a consistency bound.
    if(moved>Math.max(0.5,speed*dt*1.8+0.15)){this.distance=0;return null;}
    this.distance+=f.relativeDistance??moved;
    const stride=f.stride??Math.min(1.35,0.68+speed*0.075);
    if(this.distance<stride)return null;
    this.distance%=stride;
    return f.surface;
  }
}
