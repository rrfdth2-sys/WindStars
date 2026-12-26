// Specialize the pinned P0-59 same-frame reviewer to the actual R8-61 bundle.
// Two in-memory observer hooks capture the renderer immediately before install
// and the pre-render frame. No alternate module is compiled or installed.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {spawnSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
process.umask(0o077);
const [review,compare,work,out]=process.argv.slice(2).map(x=>resolve(x));
assert.equal(process.argv.length,6,'node frame.mjs CHECKS57 COMPARE59_MJS WORK NEW_DIR');
const sha=b=>createHash('sha256').update(b).digest('hex');
assert.equal(sha(readFileSync(join(review,'inputs.mjs'))),'a2430837ec2f331132e46f5c5d8099816e08228e881c7d255349cad56bbb3262');
assert.equal(sha(readFileSync(join(review,'pinned.json'))),'c168483b2b0ac7733885117bda3f25fcf459b9ca4cbc7efa6044ce7b0dd69a30');
const {sub,save,json,baseEnv}=await import(pathToFileURL(join(review,'inputs.mjs')));
let code=readFileSync(compare,'utf8');
assert.equal(sha(code),'7999e9867021e9c09f3feab5f9ea6ab5adee34fe02bd0ef45ddacde3001b18a6');
const edit=(a,b)=>code=sub(code,a,b);
function span(a,b,replacement){
 const i=code.indexOf(a),j=code.indexOf(b,i+1);assert(i>=0&&j>i);
 edit(code.slice(i,j),replacement);
}
edit('83ab8ce0e2baeba8e9354da1c91fc58e047a38ee39cafa93eb9aee9488ba7061','7c966296ece92e10d10aa9848f03febe1f2df0dbaa57f54c7e8a9d9c3c777d21');
edit('115666963551236a7ffcf549cc7da03f54802e892ca47fbf45fcd213817fca9a','8f3adf48df6422f40712a63c67a6c534116b2094d343194d0ff261708391c78e');
span("const ts=require('typescript')","process.umask(",[
 "const terrain='assets/p0-terrain59-DzJwdg0I.js';",
 "const mod=read(join(web,terrain));assert.equal(sha(mod),files.get('/'+terrain).sha256);",
 "const structure=read(join(src,'src/world/p0-return59.ts'));"
].join('\n')+'\n');
span("    if(f.name==='assets/three-","    await route.fulfill({body",[
 "    if(f.name==='assets/index-CZtzf5d5.js'){",
 "      const before='(await c8(async()=>{const{installTerrain59:O}=',frame='v.renderBegin(),y.reflect(s,a,';",
 "      const original=body.toString();",
 "      assert(original.split(before).length===2&&original.split(frame).length===2);",
 "      body=original.replace(before,'window.__original61=s.render,'+before)",
 "       .replace(frame,'window.__frame59(s,d,a,y,i,h),'+frame);",
 "    }"
].join('\n')+'\n');
edit('source=root.children.slice();',"source=root.children.filter(x=>!x.name.startsWith('p0-59/'));");
edit('baseline=r.render;','baseline=window.__original61;');
edit('const active=window.__install59(r,s,c),variant=r.render;','const active=source.length===438&&typeof baseline==="function",variant=r.render;');
edit('const a=shot(false),repeat=shot(false,true);','const repeat=shot(false,true);');
edit('const passed=await readQueries(),b=shot(true),b2=shot(true);','const passed=await readQueries(),b=shot(true);');
edit('const checked=match(repeat,b,passed);match(repeat,b2,passed);','const checked=match(repeat,b,passed);');
span('     for(const k of Object.keys(a.pixels))','     console.log(\'probe \'+JSON.stringify([name',[
 '     for(const k of Object.keys(repeat.pixels)){',
 '       const raw=repeat.pixels[k],trial=b.pixels[k];',
 '       px[k]={count:raw.length/4,base:await hash(raw),trial:await hash(trial),ab:diff(raw,trial)};',
 '     }',
 '     const row={name,base:repeat.stats,trial:b.stats,checked,px};'
].join('\n')+'\n');
span('   r.renderBufferDirect=calls;c.copy(begin);r.render=variant;active();',' }\n return note;',[
 '   r.renderBufferDirect=calls;c.copy(begin);r.render=variant;',
 '   assert(source.length===438&&root.children.length>source.length,"missing pools");'
].join('\n')+'\n');
edit('const report={state,source:base.sha256',"assert(seen.has(terrain));const report={state,source:base.sha256");
const poses=[{name:'right',turn:-1.12},{name:'nearReturn'},{name:'below',eye:[-4,-22,-172],aim:[15,-20,-181]}];
mkdirSync(out);
const path=join(out,'live-frame.mjs'),result=join(out,'private.json');writeFileSync(path,code,{flag:'wx'});
const child=spawnSync(process.execPath,[path,join(work,'coach'),join(work,'web-coach'),review,JSON.stringify(poses),result],
 {env:{...baseEnv(),CHROMIUM:process.env.CHROMIUM_BIN||'/usr/bin/chromium'},stdio:'inherit'});
assert.equal(child.status,0);
const v=json(result);
assert.deepEqual(v.errors,[]);assert.equal(v.positions.length,poses.length);
const rows=v.positions.map(({name,base,trial,checked,px})=>{
 assert(checked.main.lost===0&&base.calls>trial.calls&&base.main.calls>trial.main.calls);
 assert.equal(px.main.ab.changed,0);assert.equal(px.shadow.ab.changed,0);
 assert.deepEqual(base.shadow,trial.shadow);
 return {name,draws:[base.calls,trial.calls],triangles:[base.tris,trial.tris],main:[base.main.calls,trial.main.calls],
  reflection:[base.mirror.calls,trial.mirror.calls],shadow:[base.shadow.calls,trial.shadow.calls],
  forge:[base.main.forge,trial.main.forge],structures:[base.main.structures,trial.main.structures],checked,px};
});
const {positions,...rest}=v;
save(join(out,'frame.json'),{...rest,reviewer:sha(code),method:'Frozen production frame. Two in-memory observer hooks. Toggle stock vs installed render path. No player movement or timing.',poses,rows});
