import {ensure,object,exact,range,vec,integer,ok,err,type Vec3,type Result} from './common.js';
export type Grid='none'|'thirds'|'center'|'both';
/** Degrees, metres, seconds; overlay coordinates are normalized viewport coordinates. */
export type Camera=Readonly<{position:Vec3;yaw:number;pitch:number;roll:number;fov:number;moveSpeed:number}>;
export type PhotoSettings=Readonly<{grid:Grid;hideUI:boolean}>;
export type HostView=Readonly<{camera:Camera;uiHidden:boolean}>;
export type PhotoSession=Readonly<{schema:1;active:boolean;revision:number;camera:Camera;settings:PhotoSettings;before:HostView|null}>;
export type PhotoError='ALREADY_ACTIVE'|'INACTIVE'|'INVALID_INPUT'|'STALE'|'REVISION_LIMIT';
export function cameraValid(v:unknown):v is Camera{return object(v)&&exact(v,['position','yaw','pitch','roll','fov','moveSpeed'])&&vec(v.position)&&range(v.yaw,-180,180)&&range(v.pitch,-89,89)&&range(v.roll,-180,180)&&range(v.fov,20,100)&&range(v.moveSpeed,0.1,30);}
const settingsValid=(v:unknown):v is PhotoSettings=>object(v)&&exact(v,['grid','hideUI'])&&['none','thirds','center','both'].includes(v.grid as string)&&typeof v.hideUI==='boolean';
const hostValid=(v:unknown):v is HostView=>object(v)&&exact(v,['camera','uiHidden'])&&cameraValid(v.camera)&&typeof v.uiHidden==='boolean';
const copyCam=(v:Camera):Camera=>({...v,position:[...v.position]});
export function decodePhoto(v:unknown):PhotoSession{
 ensure(object(v)&&exact(v,['schema','active','revision','camera','settings','before'])&&v.schema===1&&typeof v.active==='boolean'&&integer(v.revision)&&cameraValid(v.camera)&&settingsValid(v.settings),'invalid photo session');
 const before=v.before;
 ensure(v.active?hostValid(before):before===null,'invalid photo restore state');
 return {schema:1,active:v.active,revision:v.revision,camera:copyCam(v.camera),settings:{...v.settings},before:hostValid(before)?{camera:copyCam(before.camera),uiHidden:before.uiHidden}:null};
}
export function newPhoto(camera:Camera):PhotoSession{ensure(cameraValid(camera),'invalid camera');return {schema:1,active:false,revision:0,camera:copyCam(camera),settings:{grid:'thirds',hideUI:false},before:null};}
export type PhotoCommand=Readonly<{type:'enter';host:HostView}|{type:'setCamera';camera:Camera}|{type:'setSettings';settings:PhotoSettings}|{type:'exit'}>;
/** Host applies the returned view only on a successful transition. Never writes the player position. */
export function changePhoto(session:PhotoSession,expectedRevision:number,cmd:PhotoCommand):Result<{session:PhotoSession;view:HostView},PhotoError>{
 let s:PhotoSession;try{s=decodePhoto(session);}catch{return err('INVALID_INPUT');}
 if(expectedRevision!==s.revision)return err('STALE');
 if(s.revision===Number.MAX_SAFE_INTEGER)return err('REVISION_LIMIT');
 if(cmd.type==='enter'){
  if(s.active)return err('ALREADY_ACTIVE');if(!hostValid(cmd.host))return err('INVALID_INPUT');
  const before={camera:copyCam(cmd.host.camera),uiHidden:cmd.host.uiHidden};
  const next={...s,active:true,revision:s.revision+1,before,camera:copyCam(cmd.host.camera)};
  return ok({session:next,view:{camera:copyCam(next.camera),uiHidden:next.settings.hideUI}});
 }
 if(!s.active||!s.before)return err('INACTIVE');
 if(cmd.type==='exit')return ok({session:{...s,active:false,revision:s.revision+1,camera:copyCam(s.before.camera),before:null},view:{camera:copyCam(s.before.camera),uiHidden:s.before.uiHidden}});
 if(cmd.type==='setCamera') {if(!cameraValid(cmd.camera))return err('INVALID_INPUT');s={...s,camera:copyCam(cmd.camera)};}
 else if(cmd.type==='setSettings'){if(!settingsValid(cmd.settings))return err('INVALID_INPUT');s={...s,settings:{...cmd.settings}};}
 else return err('INVALID_INPUT');
 return ok({session:{...s,revision:s.revision+1},view:{camera:copyCam(s.camera),uiHidden:s.settings.hideUI}});
}
export type Line=readonly [number,number,number,number];
export function guideLines(grid:Grid):readonly Line[]{
 ensure(['none','thirds','center','both'].includes(grid),'invalid grid');
 const lines:Line[]=[];if(grid==='thirds'||grid==='both')for(const n of [1/3,2/3])lines.push([n,0,n,1],[0,n,1,n]);
 if(grid==='center'||grid==='both')lines.push([0.47,0.5,0.53,0.5],[0.5,0.47,0.5,0.53]);return lines;
}
