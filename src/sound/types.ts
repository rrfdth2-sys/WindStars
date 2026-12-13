export const AMBIENCE = ['wind','rain','water','forest','village'] as const;
export const SURFACES = ['grass','stone','wood','shallow-water'] as const;
export type Ambience = typeof AMBIENCE[number];
export type Surface = typeof SURFACES[number];
export type SoundId = Ambience | `step.${Surface}`;
export type Position = Readonly<{x:number;y:number;z:number}>;
export type Weather = Readonly<{rain:number;wind:number}>; // normalized, 0..1
export interface AudioFrame {
  /** Nearest active rock drip impact, 0..1. */
  drip?:number;
  waterfall?:{gain:number;cutoff:number};
  position: Position; hour:number; weather:Weather; indoor:boolean;
  /** Actual horizontal ground speed, not desired input speed. */
  stride?:number; relativeDistance?:number;
  speed:number; grounded:boolean; surface:Surface|null;
  /** True during menus, swimming, climbing, flight, or photo mode. */
  suppressSteps:boolean;
  /** Set on teleport / reload / discontinuous position change. */
  discontinuity?:boolean;
  /** Host-supplied elapsed seconds, never wall-clock time. */
  dt:number;
}
export interface Zone {
  id:string; kind:Ambience; center:Position; inner:number; outer:number; gain:number;
}
export interface Volume { master:number; ambience:number; footsteps:number; muted:boolean }
export type Mix = Record<Ambience,number>;
export interface LoopVoice { setGain(value:number,fadeSeconds:number):void; stop():void }
export interface AudioBackend {
  resume():Promise<void>;
  setMaster(value:number,fadeSeconds:number):void;
  /** Return null for unavailable assets. Never create placeholder audio. */
  loop(id:Ambience):LoopVoice|null;
  /** Returns false if asset missing or polyphony limit reached. */
  step(id:`step.${Surface}`,gain:number):boolean;
  stopSteps():void;
  dispose():void;
}
export const finite=(v:number,name:string):number=>{if(!Number.isFinite(v))throw new RangeError(name);return v;};
export const unit=(v:number,name:string):number=>Math.max(0,Math.min(1,finite(v,name)));
export function validatePosition(p:Position):void { finite(p.x,'x');finite(p.y,'y');finite(p.z,'z'); }
