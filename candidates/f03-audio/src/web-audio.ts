import type {Ambience,AudioBackend,LoopVoice,SoundId,Surface} from './types.js';
import {unit} from './types.js';
interface Voice {src:AudioBufferSourceNode;gain:GainNode;ended:boolean;stop():void}
/** Borrows host AudioContext and destination. Never closes or suspends shared context. */
export class WebAudioBackend implements AudioBackend {
  private bus:GainNode;private loops=new Map<Ambience,Voice>();private shots=new Set<Voice>();
  private buffers=new Map<SoundId,AudioBuffer>();private dead=false;
  constructor(private readonly context:AudioContext, destination:AudioNode=context.destination,private readonly maxShots=4){
    if(!Number.isInteger(maxShots)||maxShots<1||maxShots>16)throw new RangeError('maxShots');
    this.bus=context.createGain();this.bus.gain.value=0;this.bus.connect(destination);
  }
  register(buffers:ReadonlyMap<SoundId,AudioBuffer>){if(this.dead)throw new Error('disposed');for(const [k,v] of buffers)this.buffers.set(k,v);}
  async resume(){if(this.dead)throw new Error('disposed');if(this.context.state==='closed')throw new Error('context closed');if(this.context.state!=='running')await this.context.resume();}
  private ramp(param:AudioParam,value:number,seconds:number){
    const now=this.context.currentTime;const v=unit(value,'gain');
    if(seconds<=0){param.cancelScheduledValues(now);param.setValueAtTime(v,now);return;}
    // setTargetAtTime replaces previous target without discontinuous value reset.
    if(typeof param.cancelAndHoldAtTime==='function')param.cancelAndHoldAtTime(now);else param.cancelScheduledValues(now);
    param.setTargetAtTime(v,now,seconds/3);
  }
  setMaster(value:number,seconds:number){if(!this.dead)this.ramp(this.bus.gain,value,seconds);}
  private create(buffer:AudioBuffer,loop:boolean,level:number,onEnd:()=>void):Voice{
    const src=this.context.createBufferSource(),gain=this.context.createGain();
    src.buffer=buffer;src.loop=loop;gain.gain.value=level;src.connect(gain);gain.connect(this.bus);
    const v:Voice={src,gain,ended:false,stop:()=>{if(v.ended)return;try{src.stop();}catch{/* already ended */}finish();}};
    const finish=()=>{if(v.ended)return;v.ended=true;src.onended=null;src.disconnect();gain.disconnect();onEnd();};
    src.onended=finish;try{src.start();}catch(e){finish();throw e;}return v;
  }
  loop(id:Ambience):LoopVoice|null{
    if(this.dead)return null;const existing=this.loops.get(id);if(existing)return {setGain:(n,s)=>{if(!existing.ended)this.ramp(existing.gain.gain,n,s);},stop:existing.stop};
    const buffer=this.buffers.get(id);if(!buffer)return null;
    const v=this.create(buffer,true,0,()=>this.loops.delete(id));this.loops.set(id,v);
    return {setGain:(n,s)=>{if(!v.ended)this.ramp(v.gain.gain,n,s);},stop:v.stop};
  }
  step(id:`step.${Surface}`,gain:number):boolean{
    if(this.dead||this.shots.size>=this.maxShots)return false;const b=this.buffers.get(id);if(!b)return false;
    const v=this.create(b,false,unit(gain,'step gain'),()=>this.shots.delete(v));this.shots.add(v);return true;
  }
  stopSteps(){for(const v of [...this.shots])v.stop();}
  /** Exposes counts, not node handles, for diagnostics. */
  diagnostics(){return {loops:this.loops.size,shots:this.shots.size,buffers:this.buffers.size,disposed:this.dead};}
  dispose(){if(this.dead)return;this.dead=true;for(const v of [...this.loops.values()])v.stop();this.stopSteps();this.buffers.clear();this.bus.disconnect();}
}
