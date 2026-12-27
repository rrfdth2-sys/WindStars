/* Read-only geometry audit. Compile the original lane constructors in memory.
 * No game startup, physics changes or rail motion. The output stays private. */
const {readFileSync,writeFileSync}=require('node:fs'),{join,resolve}=require('node:path');
const root=resolve(process.argv[2]),dest=resolve(process.argv[3]);
const req=require('node:module').createRequire(join(root,'package.json'));
const es=req('esbuild'),check=require('node:assert/strict');
const source=`import { buildTransferSite } from "./studio/forge/m02-transfer-site";
import { compileFixedRailLane } from "./src/cartography/rail-line";
import { railFrame,railHeadTopM } from "./src/cartography/rail-volume";
export { buildTransferSite,compileFixedRailLane,railFrame,railHeadTopM };`;
const bundle=es.buildSync({stdin:{contents:source,resolveDir:root,loader:'ts'},bundle:true,platform:'node',format:'cjs',external:['three'],write:false}).outputFiles[0];
const mod={exports:{}};require('node:vm').compileFunction(bundle.text,['module','exports','require'])(mod,mod.exports,req);
const {buildTransferSite,compileFixedRailLane,railFrame,railHeadTopM}=mod.exports;
const get=k=>JSON.parse(readFileSync(join(root,'studio/examples/m02',k+'.json')));
const spec=get('ridge-transfer.candidate'),link=get('ridge-tide-link.candidate'),donor=link.map.runs.find(q=>q.id===spec.source.mineLead);
const site=buildTransferSite(spec,donor,'2b89badf33f4f38dc165e7f09c6733f5a3566af595e674db9384129279876090');
const silver=get('silver-ridge.route'),work=get('silver-ridge.earthwork'),ridge=get('ridge-link.candidate');
const paths={};
function add(k,lane,lo=0,hi=lane.lengthM) {
  const n=Math.ceil((hi-lo)/.02),v=[];
  for(let i=0;i<=n;i++)v.push(lane.at(lo+(hi-lo)*i/n).position);
  paths[k]={lo,hi,v};
}
for(const [key,o] of Object.entries(site.lanes))add(key,o.lane,key==='lead'?5.8:0);
add('closed',site.lanes.lead.lane,0,5.8);
add('high',site.old);
for(const run of silver.map.runs)add('silver',compileFixedRailLane('main',run.edges,run.maxGrade,run.minRadiusM,0));
const b=railFrame(site.lanes.lead.lane.at(5.44)),bar=b.p.clone().addScaledVector(b.u,railHeadTopM+.84).toArray();
const end=ridge.externalPort;check(!end.authorized&&end.cap==='m02.ridge-link.saddle.limit');
const appr=work.strips.find(v=>v.id==="m02.silver-ridge.a.apron"),deck=work.strips.find(v=>v.id==="m02.silver-ridge.a.deck");
check(site.deck.widthM===2.6&&appr.rows.length===54);
const out={paths,bar,port:end.position,tide:site.toe.position,station:silver.construction.stops[0].platform.center,
  apr:appr.rows.map(t=>[t.left,t.right]),platform:deck.rows.map(t=>[t.left,t.right]),deck:site.deck.center};
writeFileSync(dest,JSON.stringify(out),{flag:'wx'});
console.log('Pure geometry',bar,end.position,site.deck.center,Object.keys(paths).map(k=>[k,paths[k].v.length]));
