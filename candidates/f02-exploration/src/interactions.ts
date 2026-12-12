import {ensure,id,label,unique,location,sameSpace,distance,range,object,exact,copyLocation,type Location} from './common.js';
import {decodeExploration,type Catalog,type ExplorationState} from './exploration.js';
export type Hint=Readonly<{id:string;at:Location;radius:number;priority:number;text:string;kind:'npc'|'inspect'|'collect';targetId:string}>;
export function nearestHint(hints:readonly Hint[],player:Location,visible:(hint:Hint)=>boolean=()=>true): (Hint & {distance:number})|null {
 ensure(location(player)&&unique(hints.map(h=>h.id)),'invalid hint input');
 for(const h of hints)ensure(id(h.id)&&id(h.targetId)&&location(h.at)&&range(h.radius,0.1,100)&&range(h.priority,0,100)&&label(h.text)&&['npc','inspect','collect'].includes(h.kind),'invalid hint');
 const candidates=hints.filter(h=>sameSpace(h.at,player)&&visible(h)).map(h=>({...h,at:copyLocation(h.at),distance:distance(h.at.xyz,player.xyz)})).filter(h=>h.distance<=h.radius);
 candidates.sort((a,b)=>b.priority-a.priority||a.distance-b.distance||(a.id<b.id?-1:a.id>b.id?1:0));return candidates[0]??null;
}
export type Marker=Readonly<{id:string;name:string;at:Location;kind:'viewpoint'|'landmark'|'collectible'|'pin';completed:boolean}>;
/** Markers use local coordinates; host projects them to the map. Undiscovered locations are not spoiled. */
export function mapMarkers(c:Catalog,state:ExplorationState,pins:readonly Pin[]=[]):readonly Marker[]{const s=decodeExploration(state,c);const p=decodePins(pins);return [...c.sites.filter(x=>x.kind==='collectible'?s.collected.includes(x.id):s.discovered.includes(x.id)).map(x=>({id:x.id,name:x.name,at:copyLocation(x.at),kind:x.kind,completed:true})),...p.map(x=>({id:x.id,name:x.name,at:x.at,kind:'pin' as const,completed:false}))].sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);}
export type Pin=Readonly<{id:string;name:string;at:Location}>;
export const MAX_PINS=32;
export function decodePins(v:unknown):readonly Pin[]{ensure(Array.isArray(v)&&v.length<=MAX_PINS,'invalid pins');const pins=v.map((p:unknown)=>{ensure(object(p)&&exact(p,['id','name','at'])&&id(p.id)&&p.id.startsWith('f02.pin.')&&label(p.name)&&location(p.at),'invalid pin');return {id:p.id,name:p.name,at:copyLocation(p.at)};});ensure(unique(pins.map(p=>p.id)),'duplicate pins');return pins.sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);}
export function putPin(pins:readonly Pin[],pin:Pin):readonly Pin[]{const before=decodePins(pins);return decodePins([...before.filter(p=>p.id!==pin.id),pin]);}
export function removePin(pins:readonly Pin[],pinId:string):readonly Pin[]{return decodePins(pins).filter(p=>p.id!==pinId);}
