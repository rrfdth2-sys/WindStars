import {AMBIENCE,SURFACES,type SoundId} from './types.js';
export const SOUND_IDS:readonly SoundId[]=[...AMBIENCE,...SURFACES.map(s=>`step.${s}` as const)];
export interface AssetSpec { id:SoundId; url:string; author:string; source:string; license:string; licenseUrl:string; }
/** License metadata is mandatory; this cannot verify ownership or permission. */
export function validateManifest(entries:readonly AssetSpec[]):AssetSpec[]{
  const ids=new Set<SoundId>();
  return entries.map(e=>{
    if(!SOUND_IDS.includes(e.id)||ids.has(e.id))throw new Error('invalid/duplicate asset '+e.id);
    for(const k of ['url','author','source','license','licenseUrl'] as const)if(typeof e[k]!=='string'||!e[k].trim())throw new Error('missing '+k+' for '+e.id);
    if(!/^(https?:\/\/|\.?\.?\/|[\w-])/.test(e.url)||/^[a-z][a-z0-9+.-]*:/i.test(e.url)&&!/^https?:\/\//i.test(e.url))throw new Error('unsupported asset URL');
    ids.add(e.id);return {...e};
  });
}
export type AssetResult={id:SoundId;status:'loaded'|'failed'|'aborted';detail?:string};
/** Sequential loading bounds concurrent fetch/decode. Host must supply reviewed manifest. */
export async function loadAssets(context:BaseAudioContext,entries:readonly AssetSpec[],signal:AbortSignal,fetcher:typeof fetch=fetch):Promise<{buffers:Map<SoundId,AudioBuffer>;results:AssetResult[]}>{
  const manifest=validateManifest(entries),buffers=new Map<SoundId,AudioBuffer>(),results:AssetResult[]=[];
  for(const e of manifest){
    if(signal.aborted){results.push({id:e.id,status:'aborted'});continue;}
    try{
      const res=await fetcher(e.url,{signal});if(!res.ok)throw new Error(`HTTP ${res.status}`);
      const bytes=await res.arrayBuffer();if(signal.aborted){results.push({id:e.id,status:'aborted'});continue;}
      const buffer=await context.decodeAudioData(bytes);
      if(signal.aborted){results.push({id:e.id,status:'aborted'});continue;}
      const max=e.id.startsWith('step.')?2:120;
      if(!Number.isFinite(buffer.duration)||buffer.duration<=0||buffer.duration>max)throw new Error(`duration outside (0,${max}] s`);
      buffers.set(e.id,buffer);results.push({id:e.id,status:'loaded'});
    }catch(err){results.push({id:e.id,status:signal.aborted?'aborted':'failed',detail:String(err)});}
  }
  if(signal.aborted)buffers.clear();return {buffers,results};
}
