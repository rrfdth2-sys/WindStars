// Validate the short production run against the archived 65 Q2 prefix.
// The final observation starts a new segment, so its label, local index,
// and movement offsets restart. All non-segment counters still match.
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write,existsSync} from 'node:fs';
import {resolve,join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
process.umask(0o077);
const emit=process.argv[2]==='--export';
assert.equal(process.argv.length,emit?6:2,'node entry.mjs [--export PRIVATE_RUN OUT CHECKS65]');
const dir=emit?resolve(process.argv[4]):dirname(fileURLToPath(import.meta.url));
const H=x=>createHash('sha256').update(x).digest('hex');
const get=k=>read(join(dir,k),'utf8'),json=k=>JSON.parse(get(k));
const raw=k=>read(join(process.argv[3],k));
const put=(k,s)=>{
 if(emit&&!existsSync(join(dir,k)))write(join(dir,k),s,{flag:'wx'});
 assert.equal(H(get(k)),H(s),k);
};
const proof={
 web:'ce29b6e8ec93eacfb6241c67448f4a2cbaa63235babeb778411af5cc736f02f8',
 launcher:'c33a954ac5124373ff91c8be84e796af08e605491156cdf956b912bd882a8abb',
 dash:'e253229c2cc20225bb1e651a0e5582b572c1a173d64e446ab8c4aff0f51a9ea2',
 start:'804256b1d2cd06ffbdc600090e1600e28d6821436612015d82d87eac2baaf7f8',
 oldWeb:'d310977ee054925ca7608f2a5bbb91c2ad0ceac30c3ae60be991dc331221b406',
 oldPlay:'78b9ad4ab19c476942c7f3f77e6e0d4daf6fa5ff7978bb62a35db7ace4f185be',
 unchangedRuntime:17,items:100,verified:true,profile:'R8-68',checkReference:'R8-65'
};
const driver='a591e497a66c1f56444a39d40678324110afea03beddcb7e46728789caa7f284';
const archived='d51bad9c02037586db86f2cb68126938270b495603f6cd4077e59dd8bb4e2320';
const meta=['entry','browser','engine','assets','smoke','warm','terrain','errors','khr','size','dpr','quality','weather',
 'sun','forge','regions','bones','clips','services','schema','pins','closed','fallback','legacyAbsent','offline','walkBack','input','queue'];
const common=['serial','steps','owner','active','scan','reused','full','reads','programs','added','draw','tri','ground','anim','action'];
const take=(row,fields)=>Object.fromEntries(fields.map(k=>{assert(Object.hasOwn(row,k),k);return [k,row[k]]}));
const prefix=r=>({meta:take(r,meta),rows:r.rows.slice(0,15).map((row,i)=>take(row,i<14?[...common,'label','i','metres','rise']:common))});
if(emit){
 const old=read(join(process.argv[5],'q2-launch.json'));assert.equal(H(old),archived);
 const a=JSON.parse(old),b=JSON.parse(raw('prefix/prefix.json'));
 assert(a.version==='65'&&a.launcher===proof.oldPlay&&a.web===proof.oldWeb);
 for(const [k,name] of [['launcher','play.mjs'],['dash','dash.mjs'],['start','Start-WindStars.cmd']])
   assert.equal(H(raw('launch68/'+name)),proof[k]);
 assert.equal(H(raw('prefix/short-driver.mjs')),driver);
 assert.deepEqual(prefix(a),prefix(b));
 assert.deepEqual(JSON.parse(raw('stage.json')),proof);
 assert.equal(b.errors.length,0);assert.equal(b.rows.length,15);
 put('stage.json',raw('stage.json'));put('q2-prefix.json',raw('prefix/prefix.json'));
 put('entry.json',JSON.stringify({archived,stage:H(get('stage.json')),prefix:H(get('q2-prefix.json')),reference:prefix(a)},null,1)+'\n');
}
const p=json('entry.json'),b=json('q2-prefix.json'),s=json('stage.json'),source=json('build-on.json');
assert.deepEqual(s,proof);assert.equal(s.web,source.web.sha256);assert.equal(s.oldWeb,source.baseWeb.sha256);
assert.equal(p.stage,H(get('stage.json')));assert.equal(p.prefix,H(get('q2-prefix.json')));assert.equal(p.archived,archived);
assert.equal(H(JSON.stringify(p.reference)),'ce7bf0b845213f9af9e279c76585b445564b1b47684b10197073d06cf0f17ffb');
assert.deepEqual(p.reference,prefix(b));
assert(b.version==='68'&&b.launcher===s.launcher&&b.web===s.web&&b.prefixDriver===driver&&b.compare.prefixOnly);
assert(b.offline&&b.legacyAbsent&&b.closed&&b.errors.length===0&&b.terrain&&!b.smoke&&!b.warm&&!b.fallback);
assert(b.engine.includes('SwiftShader')&&b.assets===88&&b.dpr===1&&b.quality===2&&b.weather===0&&b.sun===10.35);
assert.deepEqual(b.size,[1280,720]);assert(b.forge===52211&&b.pins===2&&b.regions===10&&b.services===3);
assert.equal(b.rows.length,15);assert.equal(b.segments.length,3);
assert.deepEqual(b.segments.map(x=>[x.label,x.frames,x.steps]),[['idle',8,48],['first',6,36],['after',1,6]]);
assert.equal(b.segments[1].metres,2.83);
assert.deepEqual(b.rows.slice(8,11).map(x=>x.active),[106,1181,2119]);
for(const [i,r] of b.rows.entries()){
 assert.equal(r.serial,i+12);assert.equal(r.steps,6);assert.equal(r.scan,6*232);assert.equal(r.reused,6*1182);
 assert(r.ground&&r.draw>0&&r.tri>0&&r.sim>0);
 if(i<8)assert(r.reads===2267&&r.active===106);
 else if(i<11)assert.equal(r.anim,'lunge');
}
assert.deepEqual(take(b.rows.at(-1),['label','i','metres','rise']),{label:'after',i:1,metres:0,rise:0});
console.log('PASS production Q2 prefix, 15 observations (90 steps) against R8-65, high quality, SwiftShader only');
