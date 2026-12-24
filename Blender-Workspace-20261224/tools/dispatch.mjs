// Only invokes this workspace's pinned offline preparation, authoring and validation tools.
import {spawnSync} from 'node:child_process';
import {existsSync,writeFileSync,realpathSync,lstatSync} from 'node:fs';
import {resolve,join,relative,isAbsolute,sep} from 'node:path';
import {freemem} from 'node:os';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {work,verify,json,hash,sha} from './prepare.mjs';

const command=process.argv.slice(2);
const native=join(process.env.ProgramFiles||'','Blender Foundation','Blender 5.3','blender.exe');
const env={...process.env,OMP_NUM_THREADS:'1',MKL_NUM_THREADS:'1',BLIS_NUM_THREADS:'1',OPENBLAS_NUM_THREADS:'1',
  UV_THREADPOOL_SIZE:'1',GOMAXPROCS:'1',PYTHONUTF8:'1',PYTHONDONTWRITEBYTECODE:'1',PYTHONOPTIMIZE:'',
  BLENDER_USER_RESOURCES:join(work,'cache','blender'),TEMP:join(work,'cache'),TMP:join(work,'cache')};
const here=realpathSync(work);
export function inside(...parts){
  const result=resolve(work,...parts),p=relative(work,result);
  assert(p&&!isAbsolute(p)&&p!=='..'&&!p.startsWith('..'+sep),'Outside workspace');
  let path=work;
  for(const part of p.split(sep)){
    path=join(path,part);
    if(existsSync(path)){
      assert(!lstatSync(path).isSymbolicLink()&&realpathSync(path).startsWith(here+sep),'Link in output path');
    }
  }
  return result;
}
export function checkID(id){
  assert(typeof id==='string'&&/^[a-z][a-z0-9-]{1,34}$/.test(id)&&!/^(?:con|prn|aux|nul|com\d|lpt\d)$/.test(id),'Use a unique lower-case ID, 2-35 letters, digits and hyphens');
  return id;
}
function execute(exe,args){
  console.log('>',args.join(' '));
  const p=spawnSync(exe,args,{cwd:work,env,stdio:'inherit',shell:false,windowsHide:true});
  if(p.error)throw p.error;
  if(p.status!==0)throw new Error('Stopped at '+args.join(' ')+' (exit '+p.status+')');
}
export function free(minimum){
  const n=Math.floor(freemem()/1048576);
  if(n<minimum)throw Error('HOLD '+n+' MiB free. Resume after '+minimum+' MiB is available.');
}
export function node(script,...args){execute(process.execPath,['--max-old-space-size=650','tools/'+script+'.mjs',...args]);}
export function python(script,...args){execute('python',['-B','tools/'+script+'.py',...args]);}
export function blender(script,target,...args){
  free(2450);
  const load=target?[inside('blends',target+'.blend')]:[];
  if(target)assert(existsSync(load[0]),'Missing .blend');
  assert(existsSync(native),'Blender 5.3 required');
  execute(native,['-b','--factory-startup','--disable-autoexec','--offline-mode','-t','1',...load,
    '--python-exit-code','47','--python','tools/'+script+'.py','--',...args]);
}
export function pair(script,target,...args){
  assert(!existsSync(inside('blends',target+'.blend')),'Keep existing .blend');
  blender(script,null,'build',...args);blender(script,target,'audit',...args);
}
export function generate(name,palette,pines,flowers,seed,scale,warm){
  checkID(name);
  assert(!['scene-recipes','variants','village-pair','g04'].includes(name));
  assert(!existsSync(inside('forge',name))&&!existsSync(inside('blends','07_'+name+'.blend')),'Choose an unused ID');
  assert(['jade','indigo'].includes(palette)&&['warm','cool'].includes(warm));
  const spec={schema:1,id:name,area:'jade-valley',jobs:[{id:name,house:palette,pines:+pines,flowers:+flowers,seed:+seed,lamp:{scale:+scale,warm:warm==='warm'}}]};
  for(const [v,limit] of [[+pines,23],[+flowers,20],[+seed,2147483640]])assert(Number.isInteger(v)&&v>0&&v<=limit);
  assert(+scale>=.85&&+scale<=1);
  writeFileSync(inside('tools',name+'.json'),JSON.stringify(spec,null,2)+'\n',{flag:'wx'});
}
export function batch(config){
  const file=inside('tools',checkID(config)+'.json'),plan=json(file),id=checkID(plan.id);
  assert(plan.schema===1&&plan.area==='jade-valley'&&Array.isArray(plan.jobs)&&plan.jobs.length>=1&&plan.jobs.length<=4);
  for(const row of plan.jobs)checkID(row.id);
  assert((id==='village-pair')===(config==='scene-recipes'),'Reserved sample name');
  const root=inside('forge',id),index=inside(root,'studio-index.json'),check=inside(root,'blender-check.json');
  const target=id==='village-pair'?'07_Forge_Villages':'07_'+id,path=inside('blends',target+'.blend');
  const digest=hash(Buffer.from(JSON.stringify(plan)));
  if(!existsSync(index)){
    assert(!existsSync(root)&&!existsSync(path),'Preserving previous files. Use a different ID.');
    free(2550);
    node('forge-scenes',config);
  }
  const proof=json(index);
  assert.equal(proof.input,digest,'Existing batch uses a different configuration. Choose a new ID.');
  assert.deepEqual(proof.source,verify());
  assert.deepEqual(proof.jobs.map(j=>j.id),plan.jobs.map(j=>j.id));
  assert(!proof.routeGrant&&!proof.activated&&proof.nativeSchema===2);
  for(const item of proof.jobs){
    assert.equal(sha(inside(root,item.id,'scene.project.json')),item.projectSHA256);
    assert.equal(sha(inside(root,item.id,'plants-props.glb')),item.assemblySHA256);
  }
  if(!existsSync(path)){
    assert(!existsSync(check),'Retain previous Blender receipt');
    blender('villages',null,'build',id);
  }
  if(!existsSync(check))blender('villages',target,'audit',id);
  const post=json(check);
  assert(post.reopened&&!post.missing&&!post.routeGrant&&post.jobs.length===plan.jobs.length);
  assert.equal(sha(path),post.fileSHA256,'Changed .blend retained. Use a new batch name.');
  assert.deepEqual(post.jobs.map(j=>j.job),proof.jobs.map(j=>j.id));
  assert.deepEqual(proof.source,verify());
  console.log('BATCH VERIFIED',id,'|',relative(work,path),'|',post.fileSHA256);
}
function main([mode,name,...args]){
  const cmd=(mode||'verify').toLowerCase();
  if(cmd==='fresh'||cmd==='continue')return import('./rebuild.mjs').then(m=>m.rebuild(cmd,{inside,free,node,python,blender,batch}));
  console.log('SOURCE',verify());
  if(cmd==='find'){assert(name);return python('workshop_index','find',name);}
  if(cmd==='verify')return python('workspace_check');
  if(cmd==='clips'){assert(args[0]);return node('clip-set',checkID(name),...args);}
  if(cmd==='batch')return batch(name||'scene-recipes');
  if(cmd==='newbatch'){free(2700);generate(name,...args);return batch(name);}
  if(cmd==='studiocheck'){free(3450);return node('studio-smoke');}
  if(cmd==='assemble'){
    const key=checkID(name);
    assert(args[0]&&args[0].split(',').every(v=>/^[0-9]{2}_[A-Za-z0-9_-]+(?:\/[a-f0-9]{16})?$/.test(v)));
    const target='08_'+key;
    const out=inside('blends',target+'.blend');
    if(existsSync(out))return blender('assemble',target,'audit',key,args[0]);
    return pair('assemble',target,key,args[0]);
  }
  throw new Error('Unknown operation');
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))await main(command);
