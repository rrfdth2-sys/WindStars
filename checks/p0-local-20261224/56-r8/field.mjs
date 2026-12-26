// A separate C03 field entry. A tunnel must NOT satisfy the yard deck
// check. Preserve that check for station runs and assert the reverse here,
// as well as the native capsule, actual grounding and lack of rail control.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
assert.equal(process.argv.length,9,'node field.mjs 56 C03 SOURCE CLEAN_WEB RECOVERY SEED NEW_WORK');
const mode=process.argv[2];
assert.equal(mode,'56');
const [c03,root,web,rec,seed,work]=process.argv.slice(3).map(p=>resolve(p));
const read=k=>readFileSync(new URL(k,import.meta.url),'utf8').replace(/\r\n/g,'\n');
let driver=read('../55-r8/native.mjs');
assert.equal(createHash('sha256').update(driver).digest('hex'),'b31467a14ca140b94597e7740038e9ed8067385345b05a73000861537e82e972');
const sub=(a,b)=>{assert.equal(driver.split(a).length,2,a);driver=driver.replace(a,()=>b)};
sub("flags.push('FORGE_55');","flags.push('FORGE_55','FORGE_56');");
sub("deferred:l.deferred,","deferred:l.deferred,query56:canvas.__p0Query56(),");
sub("JSON.stringify({version,...","JSON.stringify({version:'56',...");
const start=driver.indexOf("  sub('  if (field) {',climb.toString()");
const end=driver.indexOf("}\nmkdirSync(work,{mode:0o700});",start);
assert(start>0&&end>start);
// Use the existing field dispatch in C03, including world and LOD hooks,
// with the same synthetic fixture and unchanged save confirmation.
driver=driver.slice(0,start)+String.raw`
  const yard='  assert(status().grounded && phys.grounded && !game.air);';
  sub(yard,[
    '  if(!field){',yard,'  }else{',
    '    assert(!status().grounded,"unexpected station authority");',
    '    assert(phys.grounded&&!game.air&&!game.swim&&phys.capsule.isEnabled());',
    '    assert(!rail.busy()&&!rail.mounted()&&!status().routeGrant);',
    '    assert(world.layer(game.p)==="L-2"&&game.p.distanceTo(base)<.1);',
    '    report.field={onYardDeck:false,grounded:phys.grounded,air:!!game.air,enabled:phys.capsule.isEnabled()};',
    '  }'
  ].join('\n'));
  sub('    await runField({ io,', '    await runField({ canvas,sha,mode:'+JSON.stringify(version)+',io,');
`+driver.slice(end);
sub("join(recovery,'flora.json'),seed],","join(recovery,'flora.json'),seed,'field'],");
const anchor="const control=mode.endsWith('-c03');";
sub(anchor,anchor+"\nwriteFileSync(join(work,'field.mjs'),"+JSON.stringify(
  "import {climb} from '../slope.mjs';\nexport function runField(ctx){climb(ctx);ctx.report.state='PASS_R8_SLOPE'}\n"
)+",{flag:'wx',mode:0o600});");
mkdirSync(work,{mode:0o700});
for(const [name,src] of [['field-driver.mjs',driver],['slope.mjs',read('../55-r8/slope.mjs')]])
  writeFileSync(join(work,name),src,{flag:'wx',mode:0o600});
const result=spawnSync(process.execPath,[join(work,'field-driver.mjs'),'55-slope',c03,root,web,rec,seed,join(work,'host')],{stdio:'inherit'});
if(result.status!==0)process.exitCode=result.status??1;
