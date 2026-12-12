import {ensure,object,exact} from './common.js';
import {decodeExploration,newExploration,type Catalog,type ExplorationState} from './exploration.js';
import {decodePins,type Pin} from './interactions.js';
/** Sidecar payload only; does not extend or change WindStars SaveBook. */
export type Snapshot=Readonly<{schema:1;exploration:ExplorationState;pins:readonly Pin[]}>;
export function newSnapshot(c:Catalog):Snapshot{return {schema:1,exploration:newExploration(c),pins:[]};}
export function decodeSnapshot(v:unknown,c:Catalog):Snapshot{ensure(object(v)&&exact(v,['schema','exploration','pins'])&&v.schema===1,'invalid F02 snapshot');return {schema:1,exploration:decodeExploration(v.exploration,c),pins:decodePins(v.pins)};}
export function serializeSnapshot(s:Snapshot,c:Catalog):string{return JSON.stringify(decodeSnapshot(s,c));}
export function parseSnapshot(raw:string,c:Catalog):Snapshot{ensure(typeof raw==='string'&&raw.length<=4*1024*1024,'invalid snapshot length');return decodeSnapshot(JSON.parse(raw),c);}
