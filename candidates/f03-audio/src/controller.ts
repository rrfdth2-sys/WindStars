import {AMBIENCE,finite,unit,validatePosition,type AudioBackend,type AudioFrame,type Ambience,type LoopVoice,type Volume,type Zone} from './types.js';
import {computeMix,validateZones} from './mix.js';
import {Footsteps} from './footsteps.js';
export class EnvironmentAudio {
  private zones:Zone[]; private volumes:Volume={master:0.7,ambience:0.65,footsteps:0.65,muted:false};
  private voices=new Map<Ambience,LoopVoice>(); private missing=new Set<Ambience>();
  private targets=new Map<Ambience,number>(); private steps=new Footsteps();
  private active=false;private dead=false;private generation=0;private pending:Promise<boolean>|null=null;
  constructor(private readonly backend:AudioBackend,zones:readonly Zone[]=[]){this.zones=validateZones(zones);}
  /** Call from a trusted user gesture. Returns false if paused/disposed during resume. */
  start():Promise<boolean>{
    if(this.dead)return Promise.reject(new Error('disposed'));
    if(this.active)return Promise.resolve(true);
    if(this.pending)return this.pending;
    const token=++this.generation;
    // Invoke resume synchronously from the gesture, not after an asset fetch.
    const p=(async()=>{await this.backend.resume();if(this.dead||token!==this.generation)return false;this.active=true;this.applyMaster();return true;})();
    this.pending=p;
    void p.then(()=>{if(this.pending===p)this.pending=null;},()=>{if(this.pending===p)this.pending=null;});
    return p;
  }
  private applyMaster(){this.backend.setMaster(this.volumes.muted?0:this.volumes.master,0.12);}
  setVolume(v:Partial<Volume>){
    if(this.dead)throw new Error('disposed');
    const n={...this.volumes,...v};
    n.master=unit(n.master,'master');n.ambience=unit(n.ambience,'ambience');n.footsteps=unit(n.footsteps,'footsteps');
    if(typeof n.muted!=='boolean')throw new Error('muted');
    this.volumes=n;if(this.active)this.applyMaster();
  }
  setZones(zones:readonly Zone[]){if(this.dead)throw new Error('disposed');this.zones=validateZones(zones);}
  /** Explicitly call after newly loaded assets become available. */
  retryMissing(){this.missing.clear();}
  update(f:AudioFrame){
    if(this.dead||!this.active)return;
    validatePosition(f.position);if(finite(f.dt,'dt')<0||finite(f.speed,'speed')<0)throw new RangeError('movement');
    const mix=computeMix(f,this.zones);
    const step=this.steps.update(f);
    for(const id of AMBIENCE){
      const value=mix[id]*this.volumes.ambience;
      let voice=this.voices.get(id);
      if(!voice&&value>0&&!this.missing.has(id)){
        voice=this.backend.loop(id)??undefined;
        if(voice)this.voices.set(id,voice);else this.missing.add(id);
      }
      if(voice&&Math.abs((this.targets.get(id)??-1)-value)>0.001){voice.setGain(value,0.35);this.targets.set(id,value);}
    }
    if(step&&!this.volumes.muted&&this.volumes.master>0&&this.volumes.footsteps>0)this.backend.step(`step.${step}`,this.volumes.footsteps*0.35);
  }
  pause(){
    if(this.dead)return;this.generation++;this.pending=null;this.active=false;this.steps.reset();
    this.backend.setMaster(0,0);for(const v of this.voices.values())v.stop();this.voices.clear();this.targets.clear();this.backend.stopSteps();
  }
  dispose(){if(this.dead)return;this.pause();this.dead=true;this.missing.clear();this.backend.dispose();}
}
