// Inspect an original bundle and make a read-only diff preview for an available source tree.
// Usage: node locate.mjs PROJECT_ROOT BUNDLE69 [--diff]. No file writes. This is not a production build.
import {readFileSync as read,existsSync} from 'node:fs';
import {createRequire} from 'node:module';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
const [project,bundle,mode]=process.argv.slice(2);assert(project&&bundle);
const root=resolve(project),web=resolve(bundle);
const hash=b=>createHash('sha256').update(b).digest('hex');
const host=join(web,'play.mjs');
assert.equal(hash(read(host)),'146eb26a0792e392f69900dc202acbcd9479891db1453f606d20ef9bfc30bdbf');
const game=await import(pathToFileURL(host));assert.equal(game.validate().length,100);
assert.equal(game.expected,'809381dba46ef1643a5ef86352706da4e96d5b29323122f6156e4eb4979e592a');
const build=JSON.parse(read(join(web,'web.json')));
assert.equal(build.source,'87aa56313129457671257ca308a2fafa9a08ff3c3e49364aa21604533746c82f');
const ts=createRequire(join(root,'package.json'))('typescript');
const files=['src/main.ts','src/sky.ts','src/world/p0-owner53.ts','src/world/p0-dock55.ts','src/world/p0-coach67.ts','src/world/p0-terrain59.ts','src/cartography/m02-coach-service.local.ts'];
const presence=Object.fromEntries(files.map(fn=>[fn,existsSync(join(root,fn))?hash(read(join(root,fn))):null]));
const matches={};
for(const [file,anchors] of Object.entries({
 'index-BI3qcpo7.js':['.reflect(s,a,h>0&&a.position.y>0','s.render(d,a),h>=2','w.render(n,a),w.setRenderTarget(null)','i.position.copy(p.position)'],
 'three-5nz4uJXg.js':['v.matrixWorldAutoUpdate===!0&&v.updateMatrixWorld()','L.parent===null&&L.matrixWorldAutoUpdate===!0&&L.updateMatrixWorld()','v.onBeforeRender(_,v,L,R)','function qs(v,L,G,O)','this.renderBufferDirect=function','function Gl(v,L,G,O,U)','function ji(v,L,G)'],
 'p0-terrain59-DzJwdg0I.js':['r.onBeforeRender=function','M.call(this,e,m)','r.onBeforeRender=A']
})){
 const code=read(join(web,'web','assets',file),'utf8');
 matches[file]={hash:hash(code),coordinates:anchors.map((s,i)=>{
   const index=code.indexOf(s);assert(index>=0,file+' anchor '+i);const lines=code.slice(0,index).split('\n');
   return [lines.length-1,lines.at(-1).length];
 })};
}
// Read-only anchor patch, deliberately no branch edits. The private host must supply the
// optional revision from its own source registry. Missing or unstable revision -> normal rendering.
const edits={
 'src/main.ts':[
  ["    sky.reflect(\n      renderer,\n      camera,\n      quality > 0 &&\n        camera.position.y > 0 &&\n        hypot(camera.position.x, camera.position.z) < 163,\n    );\n    if (useYardSamples && renderSampled) renderSampled();\n    else if (useGroundCover && renderCovered) renderCovered();\n    else renderer.render(scene, camera);", "    const reflect84 = quality > 0 && camera.position.y > 0 &&\n      hypot(camera.position.x, camera.position.z) < 163;\n    if (import.meta.env.VITE_WS_PRIVATE_P0_PAIR84 === \"1\" && quality === 1 &&\n        reflect84 && !(useYardSamples && renderSampled) && !(useGroundCover && renderCovered)) {\n      sky.pair84(renderer, camera, () => renderer.render(scene, camera));\n    } else {\n      sky.reflect(renderer, camera, reflect84);\n      if (useYardSamples && renderSampled) renderSampled();\n      else if (useGroundCover && renderCovered) renderCovered();\n      else renderer.render(scene, camera);\n    }"]
 ],
 'src/sky.ts':[
  ['export function atmosphere(scene: T.Scene) {','import { renderPair84 } from "./guarded-pair84";\nexport function atmosphere(scene: T.Scene, revision84?: () => number | null) {'],
  ['    reflect(r: T.WebGLRenderer, cam: T.PerspectiveCamera, enable: boolean) {','    pair84(r: T.WebGLRenderer, cam: T.PerspectiveCamera, screen: () => void) {\n      return renderPair84({ optIn: true, quality, scene, sky, camera: cam, renderer: r,\n        revision: revision84, reflect: () => { this.reflect(r, cam, true); return true; }, renderScreen: screen });\n    },\n    reflect(r: T.WebGLRenderer, cam: T.PerspectiveCamera, enable: boolean) {']
 ]
};
let patch='';
const syntactic={};
for(const [fn,pairs] of Object.entries(edits)){
 const source=read(join(root,fn),'utf8').replaceAll('\r\n','\n'),lines=source.split('\n');
 let offset=0,last=0;const output=[];patch+='--- a/'+fn+'\n+++ b/'+fn+'\n';
 for(const [find,repl] of pairs){
  const old=find.split('\n'),add=repl.split('\n'),hits=lines.map((v,i)=>i).filter(i=>old.every((s,j)=>lines[i+j]===s));
  assert.equal(hits.length,1,'Ambiguous or missing source anchor in '+fn+'. Rebase manually.');
  const i=hits[0];assert(i>=last+2);
  const before=lines.slice(i-2,i),after=lines.slice(i+old.length,i+old.length+2);
  patch+='@@ -'+(i-1)+','+(old.length+4)+' +'+(i-1+offset)+','+(add.length+4)+' @@\n';
  for(const [prefix,v] of [[' ',before],['-',old],['+',add],[' ',after]])for(const s of v)patch+=prefix+s+'\n';
  offset+=add.length-old.length;output.push(...lines.slice(last,i),...add);last=i+old.length;
 }
 output.push(...lines.slice(last));
 const preview=output.join('\n'),check=ts.transpileModule(preview,{fileName:fn,reportDiagnostics:true,compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}});
 syntactic[fn]=check.diagnostics.filter(d=>d.category===ts.DiagnosticCategory.Error).length;
 assert.equal(syntactic[fn],0);
}
const check=spawnSync('git',['apply','--check','--whitespace=error','-'],{input:patch,cwd:root,windowsHide:true,encoding:'utf8'});
assert.equal(check.status,0,'read-only git apply --check failed');
if(mode==='--diff')process.stdout.write(patch);
else console.log(JSON.stringify({web:game.expected,source:build.source,presence,matches,typescript:ts.version,syntactic,patch:hash(patch),gitApplyCheck:true,productionBuild:'NOT RUN',candidateAB:'NOT RUN'},null,2));
