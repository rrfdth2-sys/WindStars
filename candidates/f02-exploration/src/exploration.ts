import {ensure,object,exact,id,label,range,integer,unique,sorted,location,sameSpace,distance,ok,err,type Location,type Result} from './common.js';
export type Kind='viewpoint'|'landmark'|'collectible';
export type Site=Readonly<{id:string;kind:Kind;name:string;at:Location;radius:number}>;
export type Catalog=Readonly<{id:string;sites:readonly Site[]}>;
export type ExplorationState=Readonly<{schema:1;catalogId:string;revision:number;discovered:readonly string[];collected:readonly string[]}>;
export type ExploreError='UNKNOWN_SITE'|'WRONG_ACTION'|'INVALID_LOCATION'|'OUT_OF_RANGE'|'INVALID_STATE'|'REVISION_LIMIT';
export type Change=Readonly<{state:ExplorationState;changed:boolean}>;
export function validateCatalog(c:Catalog):void {
 ensure(id(c.id)&&Array.isArray(c.sites)&&c.sites.length<=8192&&unique(c.sites.map(s=>s.id)),'invalid catalog');
 for(const s of c.sites) ensure(id(s.id)&&!s.id.startsWith('f02.pin.')&&label(s.name)&&['viewpoint','landmark','collectible'].includes(s.kind)&&location(s.at)&&range(s.radius,0.1,100),'invalid site '+s.id);
}
export function newExploration(c:Catalog):ExplorationState {validateCatalog(c);return {schema:1,catalogId:c.id,revision:0,discovered:[],collected:[]};}
/** Unknown IDs are retained (e.g. an uninstalled content pack), but never counted in the current catalog. */
export function decodeExploration(v:unknown,c:Catalog):ExplorationState {
 validateCatalog(c);
 ensure(object(v)&&exact(v,['schema','catalogId','revision','discovered','collected'])&&v.schema===1&&v.catalogId===c.id&&integer(v.revision),'invalid exploration state');
 const ids=(a:unknown):string[]=>{ensure(Array.isArray(a)&&a.length<=8192&&Array.from(a).every(id)&&unique(a),'invalid ID list');return sorted(a);};
 const discovered=ids(v.discovered),collected=ids(v.collected);
 ensure(discovered.every(x=>!collected.includes(x)),'overlapping site records');
 for(const s of c.sites) ensure(s.kind==='collectible'?!discovered.includes(s.id):!collected.includes(s.id),'site kind mismatch');
 ensure(v.revision>=discovered.length+collected.length,'invalid revision');
 return {schema:1,catalogId:c.id,revision:v.revision,discovered,collected};
}
export function recordSite(c:Catalog,state:ExplorationState,siteId:string,action:'discover'|'collect',player:Location):Result<Change,ExploreError>{
 let s:ExplorationState;try{s=decodeExploration(state,c);}catch{return err('INVALID_STATE');}
 const site=c.sites.find(x=>x.id===siteId);if(!site)return err('UNKNOWN_SITE');
 if(action!==(site.kind==='collectible'?'collect':'discover'))return err('WRONG_ACTION');
 if(!location(player))return err('INVALID_LOCATION');
 if(!sameSpace(player,site.at)||distance(player.xyz,site.at.xyz)>site.radius)return err('OUT_OF_RANGE');
 const key=action==='discover'?'discovered':'collected';
 if(s[key].includes(site.id))return ok({state:s,changed:false});
 if(s.revision===Number.MAX_SAFE_INTEGER||s[key].length>=8192)return err('REVISION_LIMIT');
 return ok({state:{...s,revision:s.revision+1,[key]:sorted([...s[key],site.id])},changed:true});
}
export function discoverNearby(c:Catalog,state:ExplorationState,player:Location):Result<Change,ExploreError>{
 let s:ExplorationState;try{s=decodeExploration(state,c);}catch{return err('INVALID_STATE');}
 if(!location(player))return err('INVALID_LOCATION');
 const seen=new Set(s.discovered);
 const added=c.sites.filter(site=>site.kind!=='collectible'&&!seen.has(site.id)&&sameSpace(player,site.at)&&distance(player.xyz,site.at.xyz)<=site.radius).map(site=>site.id);
 if(s.revision>Number.MAX_SAFE_INTEGER-added.length||s.discovered.length+added.length>8192)return err('REVISION_LIMIT');
 return ok({state:added.length?{...s,revision:s.revision+added.length,discovered:sorted([...s.discovered,...added])}:s,changed:added.length>0});
}
export function completion(c:Catalog,state:ExplorationState){
 const s=decodeExploration(state,c);
 const group=(kind:Kind)=>{const sites=c.sites.filter(x=>x.kind===kind);const done=sites.filter(x=>(kind==='collectible'?s.collected:s.discovered).includes(x.id)).length;return {done,total:sites.length,percent:sites.length?100*done/sites.length:null};};
 const viewpoints=group('viewpoint'),landmarks=group('landmark'),collectibles=group('collectible');
 const done=viewpoints.done+landmarks.done,total=viewpoints.total+landmarks.total;
 return {viewpoints,landmarks,collectibles,exploration:{done,total,percent:total?100*done/total:null}};
}
