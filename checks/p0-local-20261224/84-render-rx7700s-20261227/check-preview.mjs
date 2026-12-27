// Node 24, uses the project's own TypeScript. No source writes or file emission.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync as read} from 'node:fs';
import {createRequire} from 'node:module';
import {join,resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
const [project,bundle]=process.argv.slice(2),root=resolve(project),dir=import.meta.dirname;
const ts=createRequire(join(root,'package.json'))('typescript');
const key=file=>resolve(file).replaceAll('\\','/');
const hash=b=>createHash('sha256').update(b).digest('hex');
const run=(file,args=[])=>execFileSync(process.execPath,[join(dir,file),...args],{encoding:'utf8',windowsHide:true});
const diff=run('locate.mjs',[root,resolve(bundle),'--diff']);
const preview=new Map(),before=new Map();
for(const part of diff.split(/^--- a\//m).filter(Boolean)){
 const [file,target,...body]=part.trimEnd().split('\n');
 assert(['src/main.ts','src/sky.ts'].includes(file));assert.equal(target,'+++ b/'+file);
 const path=key(join(root,file)),raw=read(path,'utf8');
 before.set(path,hash(raw));const lines=raw.replaceAll('\r\n','\n').split('\n');
 const out=[];let i=0;
 for(const line of body){
  if(line.startsWith('@@ ')){
   const m=line.match(/^@@ -(\d+),(\d+) \+(\d+),(\d+) @@$/);assert(m);
   const to=Number(m[1])-1;assert(to>=i);out.push(...lines.slice(i,to));i=to;
   assert.equal(out.length,Number(m[3])-1);continue;
  }
  const sign=line[0],s=line.slice(1);assert(['+','-',' '].includes(sign));
  if(sign!=='+')assert.equal(lines[i++],s);
  if(sign!=='-')out.push(s);
 }
 out.push(...lines.slice(i));preview.set(path,out.join('\n'));
}
assert.equal(preview.size,2);
const candidate=key(join(root,'src/guarded-pair84.ts'));
preview.set(candidate,read(join(dir,'guarded-pair84.ts'),'utf8'));
const config={noEmit:true,strict:true,skipLibCheck:true,moduleResolution:ts.ModuleResolutionKind.Bundler,
 target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext,types:[]};
const host=ts.createCompilerHost(config,true);
const exists=host.fileExists.bind(host),load=host.readFile.bind(host),old=host.getSourceFile.bind(host);
assert(!exists(candidate),'refuse collision');
host.fileExists=f=>preview.has(key(f))||exists(f);
host.readFile=f=>preview.get(key(f))??load(f);
host.getSourceFile=(file,lang,...rest)=>preview.has(key(file))?
 ts.createSourceFile(file,preview.get(key(file)),lang,true):old(file,lang,...rest);
const program=ts.createProgram([...preview.keys(),key(join(root,'src/vite-env.d.ts'))],config,host);
const checked={};
for(const [f,s] of preview){
 const src=program.getSourceFile(f);assert(src&&src.text===s);
 const problems=[...program.getSyntacticDiagnostics(src),...program.getSemanticDiagnostics(src)];
 checked[f.slice(root.length+1)]=problems.map(x=>[x.code,src.getLineAndCharacterOfPosition(x.start??0).line+1]);
}
for(const [path,digest]of before)assert.equal(hash(read(path)),digest);
assert(!exists(candidate));
const result={previewOnly:true,ts:ts.version,patch:hash(diff),helper:hash(preview.get(candidate)),checked,
 unchanged:true,synthetic:JSON.parse(run('guarded-pair84.test.mjs')),full69Build:'NOT RUN',gpuAB:'NOT RUN'};
console.log(JSON.stringify(result,null,2));
if(Object.values(checked).some(v=>v.length))process.exitCode=1;
