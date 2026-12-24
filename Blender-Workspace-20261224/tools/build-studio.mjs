// Bundle the original Studio editor offline. No HTTP server, network or write into source/.
import {readFileSync,writeFileSync,existsSync,statSync} from 'node:fs';
import {join} from 'node:path';
import {work,base,source,verify,sha,hash,lib,json,save} from './prepare.mjs';
import {withForge} from './forge-host.mjs';
import assert from 'node:assert/strict';
const {build}=lib('esbuild');
const original=verify();
const out=join(work,'forge/WindStars-Studio.html');
const entry=join(work,'tools/studio-entry.ts');
const projects=[],list=[];
async function add(load,id,title,file,expected,layer="L0"){
  assert.equal(sha(file),expected,id);
  assert(statSync(file).size<=2*1024*1024);
  const raw=json(file),forge=await load();
  const results=forge.compiler()(forge.parseProject(raw));forge.assertReady(results);
  const doc=JSON.stringify(raw);
  projects.push({id,title,project:raw,layer});
  list.push({id,layer,area:raw.areas[0].id,fileSHA256:sha(file),payloadSHA256:hash(Buffer.from(doc)),size:statSync(file).size,features:results.districts[0].features.length});
}
await withForge(async load=>{
  for(const row of json(join(work,'checks/forge-batch.json')).batches){
    const id=row.batch.id;await add(load,id,id==='supply-pair'?'木箱 · 二件组':'木箱 · 三件组',join(work,'forge/'+id+'.project.json'),row.projectSHA256);
  }
  for(const row of json(join(work,'checks/forge-scenes.json')).jobs){
    await add(load,row.id,row.id==='forest-jade'?'栖灯谷 · 青瓦暖灯':'栖灯谷 · 黛瓦冷灯',join(work,'forge/village-pair',row.id,'scene.project.json'),row.projectSHA256);
  }
  const {sceneKinds}=await load('/studio/forge/scenes.ts');
  for(const g of json(join(work,'checks/g04-scenes.json')).jobs){
    await add(load,g.id,sceneKinds[g.template][0]+(g.held?' · 有待审素材':''),join(work,'forge/g04/'+g.id+'.project.json'),g.projectSHA256,g.layer);
  }
});
const encoded=(n,stamp)=>{
  const f=join(work,'exports',n+'.glb');
  assert.equal(sha(f),stamp);
  return readFileSync(f).toString('base64');
};
const models={library:encoded('E09.game-candidate',json(join(work,'checks/forge-physics.json')).pack.candidate),
  hall:encoded('pavilion.blender',json(join(work,'checks/assets.json')).exportSHA256['pavilion.blender.glb'])};
// Recovered Windows tree omits only the asset panel stylesheet.
// Supply layout locally for the exact selectors of the native panel.
const panelLayout=`
.e09-library{font-size:12px}.e09-filters,.e09-card,.e09-other{margin:12px 0}
.e09-summary,.e09-note{color:#aac5cb;margin:8px 0;line-height:1.5}
.e09-library .e09-pair,.e09-tiles,.e09-pager{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px}
.e09-tags{display:flex;flex-wrap:wrap;gap:4px;margin:7px 0}.e09-library .e09-tags button{font-size:11px;padding:3px 5px}
.e09-library button[aria-pressed=true]{background:#24534f;color:#ffdf9c;border-color:#70b9a8}
.e09-library img,.e09-library canvas{display:block;max-width:100%;height:auto;margin:auto}
.e09-tiles button{overflow:hidden;text-overflow:ellipsis;text-align:left}
.e09-pager,.e09-meta,.e09-media-list{margin-top:8px;color:#a8c4ca;overflow-wrap:anywhere}
.e09-pager{grid-template-columns:auto 1fr auto;align-items:center;text-align:center}
.e09-card{padding:8px;border:1px solid #41616b;border-radius:8px}
.e09-image{position:relative}.e09-flag{position:absolute;left:3px;top:3px;background:#19343e;padding:2px 6px}
.e09-heading{font-weight:bold;color:#ffdb99;margin:10px 0}.e09-action{width:100%;margin-top:6px}
.e09-library .e09-choose{background:#24564f}.e09-meta{white-space:pre-line;font-size:11px}
`;
const recoveredPanel={name:'windstars-missing-panel-layout',setup(b){
  b.onResolve({filter:/^\.\/e09-panel\.css$/},a=>{
    if(!a.importer.endsWith('asset-panel.ts')||existsSync(join(source,'studio/e09-panel.css')))return;
    return {path:'e09-panel.css',namespace:'local-layout'};
  });
  b.onLoad({filter:/.*/,namespace:'local-layout'},()=>({contents:panelLayout,loader:'css'}));
}};

const buildResult=await build({plugins:[recoveredPanel],
  absWorkingDir:source,stdin:{contents:readFileSync(entry,'utf8'),resolveDir:source,sourcefile:'studio-entry.ts',loader:'ts'},
  bundle:true,write:false,format:'iife',platform:'browser',target:'es2022',minify:true,legalComments:'inline',logLevel:'silent',
  outfile:join(work,'cache/studio.js'),define:{'import.meta.env':'{"DEV":true,"PROD":false}',__WS_PRIVATE_CREEK__:'false',__WS_PRIVATE_FACADES__:'false'},
  metafile:true
});
const {outputFiles,metafile}=buildResult;
assert(Object.keys(metafile.inputs).some(k=>k.endsWith('studio/forge/editor.ts')));
const find=ext=>outputFiles.find(f=>f.path.endsWith(ext)).text;
const css=find('.css'),js=find('.js');
const packet=JSON.stringify({models,projects}).replaceAll('<','\\u003c');
const html=`<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; connect-src blob: data:; worker-src blob:; object-src 'none'; base-uri 'none'; form-action 'none'">
<title>WindStars · 星图工坊 · 本地 Blender 素材</title><style>
*{box-sizing:border-box}body{margin:0;display:grid;height:100vh;overflow:hidden;font-family:system-ui,'Microsoft YaHei',sans-serif}
header,#bar{display:flex;align-items:center;padding:0 15px;gap:12px}header i,#bar i{flex:1}#workspace{display:grid;min-height:0}
main{min-width:0;position:relative;overflow:hidden;background:#192e38}#view{width:100%;height:100%;display:block;touch-action:none}
main nav{position:absolute;top:12px;left:12px;display:flex;gap:5px;flex-wrap:wrap;right:10px}
aside{min-height:0;overflow:auto}button{color:inherit;cursor:pointer}input,select,button{font:inherit}label{display:block;margin:9px 0 4px}
#status{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:55vw}
#ws-loading{position:fixed;inset:0;background:#0e202b;color:#ffda95;display:grid;place-items:center;z-index:100}
${css}
.forge header #ws-project{max-width:192px;width:20vw}.forge header{overflow:auto}.forge main nav button{background:#142e39ed}
#bar small{white-space:nowrap}#bar{border-top:1px solid #304956}
</style></head><body><header></header>
<div id="workspace"><aside></aside><main><canvas id="view"></canvas><nav></nav><div id="compass"></div></main><aside></aside></div>
<footer id="bar"><span id="status"></span><i></i><span id="pos"></span><small>本机素材 · 未发布</small></footer>
<div id="ws-loading">星图工坊 · 正在读取本机 E09 素材与配方</div>
<script type="application/json" id="ws-bundle">${packet}</script><script>${js.replaceAll('</script','<\\/script')}</script></body></html>`;
if(existsSync(out)){
  const previous=json(join(work,'checks/offline-studio.json'));
  assert.equal(sha(out),previous.applicationSHA256,'retain locally edited editor');
  if(hash(Buffer.from(html))!==previous.applicationSHA256){
    const backup=join(work,'cache','studio-'+previous.applicationSHA256+'.html');
    if(!existsSync(backup))writeFileSync(backup,readFileSync(out),{flag:'wx'});
    assert.equal(sha(backup),previous.applicationSHA256);
    writeFileSync(out,html);
  }
}else writeFileSync(out,html,{flag:'wx'});
assert.deepEqual(verify(),original);
const stamp={inventory:original,sourceEditorSHA256:sha(join(source,'studio/forge/editor.ts')),wrapperSHA256:sha(entry),
  originalComponentCount:Object.keys(metafile.inputs).length,applicationSHA256:sha(out),offline:true,privateOutput:true,
  documents:list,exportedE09Models:15,trialRuntimeIncluded:false};
save('checks/offline-studio.json',stamp);
console.log('LOCAL STUDIO',stamp.documents.length,stamp.originalComponentCount,stamp.applicationSHA256);
