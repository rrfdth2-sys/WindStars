// Exercise the actual gate expressions from both source variants. No simulated
// production build or replacement guard goes into either application.
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
const modes={
  clear:{MOON_WALK:undefined},off:{MOON_WALK:"0"},malformed:{MOON_WALK:"true"},
  public:{private:false},unsealed:{RECOVERY_SEALED_FORGE:""},nonunified:{M02_UNIFIED:""},
  android:{ANDROID_RAIL_PREVIEW:"shaft"},legacyRiver:{M03_RIVER_LOOKOUT:"pinned"},
  notACopy:{U01_V2_COPY:""},enabled:{},both:{MIRROR_NORTH:"1"},oldOnly:{MOON_WALK:"",MIRROR_NORTH:"1"},
};
const rows=[];
for(const [file,branch] of [['source/src/main.ts',false],[process.argv[2],true]]){
  const text=read(file,"utf8");
  const pull=name=>{
    const from=text.indexOf('  const '+name+' = '),to=text.indexOf('    : undefined;',from);
    assert(from>0&&to>from&&to-from<650);
    return text.slice(from,to+16);
  };
  const gate=pull("moonWalk")+(branch?'\n'+pull("mirrorNorthArc"):'');
  assert.equal(text.split('moonWalk?.(p, camera, quality, underground);').length,2);
  const calls={};
  for(const [mode,vars] of Object.entries(modes)){
    const env={VITE_WS_PRIVATE_M03_MOON_WALK:"1",VITE_WS_M02_UNIFIED:"1",
      VITE_WS_RECOVERY_SEALED_FORGE:"1",VITE_WS_U01_V2_COPY:"1"};
    for(const [k,v] of Object.entries(vars))if(k!=="private")env[(k==='MOON_WALK'||k==='MIRROR_NORTH'?'VITE_WS_PRIVATE_M03_':'VITE_WS_')+k]=v;
    const r=await build({stdin:{contents:'export async function check(){let scene,phys,canvas,waters;'+gate+'}',loader:'ts'},
      format:'cjs',bundle:true,platform:'node',write:false,minifySyntax:true,target:'node24',
      define:{__WS_PRIVATE_CREEK__:String(vars.private!==false),'import.meta.env':JSON.stringify(env)},
      plugins:[{name:'count-call',setup(b){
        b.onResolve({filter:/^\.\/cartography\/m03-/},a=>({path:a.path,namespace:'gates'}));
        b.onLoad({filter:/.*/,namespace:'gates'},()=>({contents:
          'export function createMoonWalk(){calls.push("pair");return ()=>{}} export function createMirrorNorth(){calls.push("arc");return ()=>{}}'}));
      }}]});
    const mod={exports:{}},hits=[];
    new Function('module','exports','calls',r.outputFiles[0].text)(mod,mod.exports,hits);
    await mod.exports.check();
    const expected=mode==="enabled"||mode==="both"?["pair"]:mode==="oldOnly"&&branch?["arc"]:[];
    assert.deepEqual(hits,expected,mode);calls[mode]=hits;
  }
  rows.push({entry:branch?'GitHub feature branch':'R20 private isolated',sha256:createHash('sha256').update(text).digest('hex'),calls});
}
write(process.argv[3],JSON.stringify(rows,null,2)+'\n',{flag:'wx'});console.log('gate variants',rows.length*Object.keys(modes).length);
