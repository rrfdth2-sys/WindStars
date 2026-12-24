// Run from the local M03 root. Authentication, a server and a browser are not required for compilation.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const sha=b=>require('node:crypto').createHash('sha256').update(b).digest('hex');
const root=__dirname,host=path.join(root,'private/host'),out=path.join(host,'checks/p0'),read=p=>fs.readFileSync(p);
assert.equal(fs.realpathSync(host),host);
const pins=JSON.parse(read(path.join(root,'private/before-pins.json')));
const before=JSON.parse(read(path.join(root,'before.json')));
const modulePath='src/world/m03-static-submit.local.ts',main='src/main.ts';
for(const [name,hash] of Object.entries(pins))if(name!==main)assert.equal(sha(read(path.join(host,name))),hash,name);
const flag='VITE_WS_PRIVATE_M03_STATIC_SUBMIT';
const template=read(path.join(host,'tests/p0-build.mjs')).toString()
  .replace('resolve("../../inputs")','resolve(process.env.M03_INPUTS)')
  .replace('GOMAXPROCS:"2", UV_THREADPOOL_SIZE:"2"','GOMAXPROCS:"1", UV_THREADPOOL_SIZE:"1"')
  .replace('const start = Date.now();','if(process.env.M03_OPT==="1")env.'+flag+'="1";\nconst start = Date.now();');
assert(template.includes('env.'+flag)&&template.includes('M03_INPUTS'));
const runner=path.join(host,'tests/m03-score-build.mjs');
if(!fs.existsSync(runner))fs.writeFileSync(runner,template,{flag:'wx'});
assert.equal(read(runner).toString(),template);
function launch(args,vars={}){
 const r=cp.spawnSync(process.execPath,args,{cwd:host,windowsHide:true,stdio:'inherit',
   env:{...process.env,M03_INPUTS:path.resolve('../../inputs'),GOMAXPROCS:'1',UV_THREADPOOL_SIZE:'1',RAYON_NUM_THREADS:'1',...vars}});
 if(r.error)throw r.error;assert.equal(r.status,0);
}
// Audit only. Keep P0's strict repeat-equals-first assertions. Add an independent
// unbatched P0-14 pass in the same paused frame, before the normal repeat.
function checkedAudit(args){
 const plugin=path.join(host,'tests/p0-audit-plugin.mjs'),source=read(plugin).toString();
 assert.equal(sha(source),pins['tests/p0-audit-plugin.mjs']);
 const patch=`
      if(f.endsWith("/tests/p0-replay.mjs")){
        const call="if(covered&&sampled&&state)state.render();";
        const first=inject(source,"function render(covered=true,sampled=true){","function render(covered=true,sampled=true,batch=false){");
        const second=inject(first,call,"if(batch)scene.__m03Submit();else "+call);
        const third=inject(second,"const repeat=render(),","const control=render(),repeat=render(true,true,true),");
        return inject(third,"repeated:repeat.count,","p014:control.count,actualVsP014:compare(main,control.pixels),repeated:repeat.count,");
      }
      if(f.endsWith("/src/main.ts")){
        const at="  const renderStatic = useStaticSubmit && renderSampled ? installStaticSubmit(scene,camera,renderer,renderSampled) : undefined;";
        source=inject(source,at,at+" scene.__m03Submit=renderStatic;");
      }
`;
 const needle='      const measured=watchHeight(source,id);';
 assert.equal(source.split(needle).length,2);
 const next=source.replace(needle,patch+needle);
 try{
   fs.writeFileSync(plugin,next);
   launch(args,{M03_OPT:'1'});
 }finally{
   assert.equal(sha(read(plugin)),sha(next));
   fs.writeFileSync(plugin,source);
   assert.equal(sha(read(plugin)),pins['tests/p0-audit-plugin.mjs']);
 }
}
const commands=process.argv.slice(2);
assert(commands.length>0);
for(const command of commands){
 if(command==='tsc'){
   launch([path.resolve('node_modules/typescript/bin/tsc'),'--noEmit','--incremental','false']);continue;
 }
 const [tag,mode]=command.split('=');
 assert(/^[a-z][a-z0-9-]{1,18}$/.test(tag)&&['off','on','audit'].includes(mode));
 const enabled=mode!=='off',audit=mode==='audit'?'audit':'clean';
 if(mode==='audit')checkedAudit([runner,tag,'samples',audit]);
 else launch([runner,tag,'samples',audit],{M03_OPT:enabled?'1':'0'});
 const dir=path.join(out,'work',tag),record=JSON.parse(read(path.join(out,tag+'.build.json')));
 const inv=fs.readdirSync(dir,{recursive:true}).map(s=>s.replaceAll('\\','/')).sort().flatMap(name=>{
   const f=path.join(dir,name),st=fs.lstatSync(f);assert(!st.isSymbolicLink());
   return st.isFile()?[{name,bytes:st.size,sha256:sha(read(f))}]:[];
 });
 const receipt=record.receipt;
 assert.equal(receipt.source.closedReturn.authorized,false);
 assert.equal(receipt.android,'NOT RUN');assert.equal(receipt.signing,'NOT RUN');
 assert.deepEqual(receipt.result,{files:inv.length,bytes:inv.reduce((a,f)=>a+f.bytes,0),sha256:sha(JSON.stringify(inv))});
 const js=inv.filter(o=>o.name.endsWith('.js')).map(o=>read(path.join(dir,o.name)).toString());
 const hits=js.filter(c=>c.includes('m03.static-submit')).length;
 const nonCode=inv.filter(o=>o.name!=='index.html'&&!o.name.endsWith('.js'));
 const data={tag,mode,enabled,entry:'tools/m02-unified-web.mjs',flag,source:before.revision,
   baseline:before.originalBuild,main:sha(read(path.join(host,main))),module:sha(read(path.join(host,modulePath))),
   result:receipt.result,nonCodeFiles:nonCode.length,nonCodeDigest:sha(JSON.stringify(nonCode)),hits,
   receiptSHA256:sha(read(dir+'.receipt.json')),world:receipt.source.world,closedReturnAuthorized:false,android:'NOT RUN',signing:'NOT RUN'};
 fs.writeFileSync(path.join(root,'private',tag+'.json'),JSON.stringify(data,null,2)+'\n',{flag:'wx'});
 assert.equal(hits,Number(enabled));
 if(!enabled)assert.deepEqual(receipt.result,before.originalBuild);
 console.log('PASS',tag,receipt.result.sha256);
}