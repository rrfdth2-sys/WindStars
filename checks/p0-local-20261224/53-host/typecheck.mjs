import {resolve,dirname,relative} from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
const here=dirname(fileURLToPath(import.meta.url)),root=resolve(here,'../host'),dep=resolve(process.env.WS_P0_53_DEPS||root,'node_modules');
const ts=createRequire(resolve(dep,'../package.json'))('typescript');
const opt={target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext,moduleResolution:ts.ModuleResolutionKind.Bundler,
 noEmit:true,skipLibCheck:true,strict:true,allowSyntheticDefaultImports:true,resolveJsonModule:true,types:[],baseUrl:root,
 paths:{'@dimforge/rapier3d-compat':[resolve(dep,'@dimforge/rapier3d-compat')],'three':[resolve(dep,'@types/three/index.d.ts')]}};
const v=new Map([[resolve(root,'src/physics.ts'),'import R from "@dimforge/rapier3d-compat";export type Physics={world:R.World;capsule:R.Collider;body:R.RigidBody;controller:R.KinematicCharacterController}'],
  [resolve(root,'env.d.ts'),'interface ImportMeta {readonly env:Readonly<Record<string,string|undefined>>}']]);
const normal=ts.createCompilerHost(opt);
const host={...normal,fileExists:p=>v.has(p)||normal.fileExists(p),readFile:p=>v.get(p)??normal.readFile(p),
 getSourceFile:(p,l,...a)=>v.has(p)?ts.createSourceFile(p,v.get(p),l):normal.getSourceFile(p,l,...a)};
const files=[...v.keys(),...['cartography/m02-forge-co-install-recovery.local.ts','world/sealed-cells.ts','world/p0-owner53.ts'].map(k=>resolve(root,'src',k))];
const prog=ts.createProgram(files,opt,host),issues=ts.getPreEmitDiagnostics(prog);
console.log(JSON.stringify({scope:'isolated registration + scheduler + adapter; structural Physics interface',strict:true,noEmit:true,ts:ts.version,
 checked:prog.getSourceFiles().filter(x=>!x.isDeclarationFile&&!v.has(x.fileName)).map(x=>relative(root,x.fileName)),
 errors:issues.map(e=>[e.file&&relative(root,e.file.fileName),e.code,e.file&&e.file.getLineAndCharacterOfPosition(e.start).line+1,ts.flattenDiagnosticMessageText(e.messageText,' ')])}));
if(issues.length)process.exitCode=1;
