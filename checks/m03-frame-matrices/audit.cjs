// These changes are confined to the local audit builder. No harness enters stock or live bundles.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const hash=s=>require('node:crypto').createHash('sha256').update(s).digest('hex');
function insertAudit(){
  const gate='import.meta.env.VITE_WS_PRIVATE_M03_FRAME_MATRICES === "1"';
  if(f.endsWith('/src/sky.ts')){
    const mark='      r.setRenderTarget(target);';
    const next=inject(source,mark,"      scene.__m03Target=target;scene.__m03Dome=sky;\n"+mark);
    return inject(next,gate,'scene.__m03Enabled!==false&&'+gate);
  }
  if(f.endsWith('/src/main.ts')){
    const at='    sky.reflect(',start=source.indexOf(at),end=source.indexOf('    if (quality >= 2)',start);
    assert(start>0&&end>start);
    // Replay the exact original dispatch, including all enabled P0 and static submission hooks.
    const body=inject(source.slice(start,end),gate,'enabled').replace('sky.reflect(','sky["reflect"](');
    const define='    if(canvas.dataset.p0Request){scene.__m03Submit=renderStatic;'+
      'scene.__m03Pair=(enabled:boolean)=>{scene.__m03Enabled=enabled;try{\n'+body+
      '}finally{delete scene.__m03Enabled;}};}\n';
    source=inject(source,at,define+at);
  }
  if(f.endsWith('/tests/p0-replay.mjs')){
    let code=inject(source,'if(covered&&sampled&&state)state.render();','if(covered&&sampled&&state)scene.__m03Submit();');
    const at='  function render(covered=true,sampled=true){';
    code=inject(code,at,'  const paired=measurePair(scene,camera,r,read,compare,main);\n'+at);
    return 'import {measurePair} from "./m03-paired.mjs";\n'+inject(code,'return {t,quality,aligned,','return {t,quality,paired,aligned,');
  }
  if(f.endsWith('/tests/p0-audit.mjs')){
    return inject(source,'safety(host).then(checks=>canvas.__p0Snapshot={...data,checks},',
      'Promise.all([safety(host),scene.__m03Gpu]).then(([checks,gpu])=>canvas.__p0Snapshot={...data,checks,gpu},');
  }
}
module.exports=function(host,pins,build){
  const name='tests/p0-audit-plugin.mjs',plugin=path.join(host,name),original=fs.readFileSync(plugin,'utf8');
  assert.equal(hash(original),pins[name]);
  const code=insertAudit.toString(),hook=code.slice(code.indexOf('{')+1,code.lastIndexOf('}'));
  const needle='      const measured=watchHeight(source,id);';
  assert.equal(original.split(needle).length,2);
  const next=original.replace(needle,()=>hook+'\n'+needle);
  const bench=fs.readFileSync(path.join(__dirname,'paired.mjs')),out=path.join(host,'tests/m03-paired.mjs');
  if(!fs.existsSync(out))fs.writeFileSync(out,bench,{flag:'wx'});
  assert.equal(hash(fs.readFileSync(out)),hash(bench));
  try{fs.writeFileSync(plugin,next);build()}
  finally{
    assert.equal(hash(fs.readFileSync(plugin)),hash(next));
    fs.writeFileSync(plugin,original);assert.equal(hash(fs.readFileSync(plugin)),pins[name]);
  }
};
