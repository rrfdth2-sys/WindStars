// In-memory, development-only view adapter for the pinned native Studio.
// Neither the editor checkout nor a real game entry is written.
import {createRequire} from 'node:module';
import {join,resolve,dirname} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {copperViewport} from './viewport.mjs';
const hash=b=>createHash('sha256').update(b).digest('hex');
const read=f=>JSON.parse(readFileSync(f,'utf8'));
const src=resolve(process.env.WS_STUDIO);
const entry=join(src,'studio/forge/viewport.ts');
const pin='4b8cfc312ba50d8855486e58c279ad951fdcdd4143fad722846bef58dda3ab67';
export function adapt(code,data){
  assert.equal(hash(code),pin,'Review required for new Studio viewport');
  const start='    clear();\n    const { district: d, terrain } = result;';
  const end='    h.draw();\n  }\n  return { render, hit, pick, target };';
  assert.equal(code.split(start).length,2);
  assert.equal(code.split(end).length,2);
  // Restore camera, guides, materials and grid before any early returns
  // or native clear. Do not let stale presentation state leak to another layer.
  const patched=code.replace(start,'    showCopper.stop();\n'+start)
    .replace(end,'    if(new URLSearchParams(location.search).get("copper")==="1")void showCopper(h,d,layer,before);\n'+end);
  const include=JSON.stringify(JSON.stringify(data));
  return patched+'\nconst showCopper = ('+copperViewport.toString()+')(T,JSON.parse('+include+'));\n';
}
export async function serve(assets,cache){
  assets=resolve(assets);
  const doc=readFileSync(join(assets,'assembly.json'));
  assert(doc.length<4*1024*1024);
  assert.equal(hash(doc),read(join(assets,'support.json')).assemblySHA256);
  const data=JSON.parse(doc);
  assert.equal(data.schema,'windstars.copper-wall.1');
  assert.equal(data.base,'63de75b59f15aaf1cebbc80daa60313360e010ab');
  assert.equal(hash(readFileSync(entry)),pin,'Review required for new Studio viewport');
  const plugin={name:'ws-private-copper-view',apply:'serve',enforce:'pre',
    transform(code,id){
      if(resolve(id.split('?')[0])!==entry)return;
      return {code:adapt(code,data),map:null};
    }};
  const lib=createRequire(join(src,'package.json'));
  const {createServer}=await import(pathToFileURL(lib.resolve('vite')));
  const web=resolve(process.env.WS_WEB);
  assert.equal(hash(readFileSync(join(web,'scenery.glb'))),'b5de759d07ade14caf8d92b6ad65337afbaf355716fd659b2b14836ff75a6ed7');
  const server=await createServer({root:src,publicDir:web,cacheDir:cache,configFile:false,envFile:false,
    appType:'mpa',logLevel:'error',plugins:[plugin],
    server:{host:'127.0.0.1',open:false,port:5189,watch:null,hmr:false,preTransformRequests:false,cors:false,
            fs:{strict:true,allow:[src,web,cache]}},
    optimizeDeps:{noDiscovery:true,include:[]},define:{__WS_PRIVATE_CREEK__:'false',__WS_PRIVATE_FACADES__:'false'}});
  await server.listen();
  const url='http://127.0.0.1:'+server.httpServer.address().port+'/studio.html?v2=1&copper=1';
  return {server,url,viewportPin:pin};
}
if(resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const dir=resolve(process.argv[2]);
  const {url}=await serve(dir,join(dirname(dir),'.copper-vite-cache'));
  console.log(url);
  console.log('仅在本地独立浏览器配置打开。导入 .project.json，选择 L-1，再选近景或远景。Ctrl+C 关闭。');
}
