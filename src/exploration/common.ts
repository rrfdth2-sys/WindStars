export type Vec3 = readonly [number, number, number];
export type Result<T, E extends string> = {ok:true;value:T}|{ok:false;error:E};
export const ok = <T>(value:T) => ({ok:true as const,value});
export const err = <E extends string>(error:E) => ({ok:false as const,error});
export function ensure(value:unknown,message:string):asserts value { if (!value) throw new Error(message); }
export function object(v:unknown):v is Record<string,unknown> { return typeof v==='object'&&v!==null&&!Array.isArray(v); }
export function exact(v:Record<string,unknown>,ks:readonly string[]) {return Object.keys(v).length===ks.length&&ks.every(k=>Object.hasOwn(v,k));}
export const id = (v:unknown):v is string => typeof v==='string'&&/^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,127}$/.test(v);
export const label = (v:unknown):v is string => typeof v==='string'&&v.trim().length>0&&v.length<=512;
export const finite = (v:unknown):v is number => typeof v==='number'&&Number.isFinite(v);
export const range = (v:unknown,min:number,max:number):v is number=>finite(v)&&v>=min&&v<=max;
export const vec = (v:unknown):v is Vec3 => Array.isArray(v)&&v.length===3&&[v[0],v[1],v[2]].every(x=>range(x,-4096,4096));
export const integer = (v:unknown):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=0;
export const unique = <T>(v:readonly T[])=>new Set(v).size===v.length;
export const sorted = (v:readonly string[])=>[...v].sort();
export const distance = (a:Vec3,b:Vec3)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
export const LAYERS = ['L-2','L-1','L0','L+1','L+2'] as const;
export type Layer = typeof LAYERS[number];
export type Location = Readonly<{region:string;layer:Layer;xyz:Vec3}>;
export const location = (v:unknown):v is Location=>object(v)&&exact(v,['region','layer','xyz'])&&id(v.region)&&LAYERS.includes(v.layer as Layer)&&vec(v.xyz);
export const sameSpace = (a:Location,b:Location)=>a.region===b.region&&a.layer===b.layer;
export function copyLocation(v:Location):Location {return {region:v.region,layer:v.layer,xyz:[...v.xyz]};}
