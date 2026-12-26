// Produce a single reversible patch. Never writes to the original source directory.
import {readFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const read=file=>readFileSync(file,'utf8');
const main=read(join(resolve(process.argv[2]),'src/main.ts'));
assert.equal(createHash('sha256').update(main).digest('hex'),'50b3562e9223358257691873bc781b1cdf47454336d475c750f7d5ac579c55a7','wrong R8-57.1 host');
import {createRequire} from 'node:module';
const root=resolve(process.argv[2]);
const src=join(root,'src/world/p0-warm59.ts');
const module=read(new URL('p0-warm59.ts',import.meta.url));
const prep='  const prep59=import.meta.env.VITE_WS_PRIVATE_P0_WARM59==="1"?(await import("./world/p0-warm59")).queueSurface59:null;';
const deploy='    if(prep59&&++frames59===3&&quality===1&&camera.position.y>0&&hypot(camera.position.x,camera.position.z)<163) prep59(renderer,scene,camera);';
const patch=['diff --git a/src/main.ts b/src/main.ts','--- a/src/main.ts','+++ b/src/main.ts'];
const rows=main.split('\n');
let delta=0,updated=main;
for(const [anchor,adds] of [['  let last = performance.now(),',[prep,'  let frames59=0;']],['    if (quality >= 2)\n      grade.apply(',[deploy]]]){
 assert.equal(main.split(anchor).length,2);
 const i=main.slice(0,main.indexOf(anchor)).split('\n').length-1;
 patch.push('@@ -'+i+',3 +'+(i+delta)+','+(3+adds.length)+' @@',' '+rows[i-1],...adds.map(x=>'+'+x),' '+rows[i],' '+rows[i+1]);
 delta+=adds.length;updated=updated.replace(anchor,adds.join('\n')+'\n'+anchor);
}
const body=module.trimEnd().split('\n');
patch.push('diff --git a/src/world/p0-warm59.ts b/src/world/p0-warm59.ts','new file mode 100644','--- /dev/null','+++ b/src/world/p0-warm59.ts',
 '@@ -0,0 +1,'+body.length+' @@',...body.map(x=>'+'+x));
const ts=createRequire(join(root,'package.json'))('typescript');
const config=ts.readConfigFile(join(root,'tsconfig.json'),ts.sys.readFile);
const {options,fileNames}=ts.parseJsonConfigFileContent(config.config,ts.sys,root,{noEmit:true});
const files=new Map([[src,module],[join(root,'src/main.ts'),updated]]);
const host=ts.createCompilerHost(options), origRead=host.readFile,origExists=host.fileExists;
host.fileExists=name=>files.has(name)||origExists(name);
host.readFile=name=>files.get(name)??origRead(name);
const program=ts.createProgram({options,rootNames:[...fileNames,src],host});
const diag=ts.getPreEmitDiagnostics(program);
if(diag.length)console.error(ts.formatDiagnostics(diag,host));
assert.equal(diag.length,0);console.error('PASS',ts.version,fileNames.length+1,'roots, P0-59 optional dispatch');
process.stdout.write(patch.join('\n')+'\n');
