// From the independent P0 app root: node <22-dock>/contact.mjs <controlled private.json>.
// No external reads. Only source checksums, contact metrics and the existing feature ID are emitted.
import fs from "node:fs";
import {createHash} from "node:crypto";
import {resolve} from "node:path";
import {createRequire} from "node:module";
import assert from "node:assert/strict";
const T=createRequire(resolve("package.json"))("three");
assert.equal(T.REVISION,"180");
const json=f=>JSON.parse(fs.readFileSync(f)),sha=b=>createHash("sha256").update(b).digest("hex");
const stage=json(process.argv[2]);
const sources=Object.fromEntries(["src/cartography/world.json","src/cartography/props.ts","src/cartography/active.ts",
 "src/physics.ts","src/game.ts","src/world/world.ts"].map(f=>[f,sha(fs.readFileSync(f))]));
const map=json("src/cartography/world.json");
const matches=map.features.filter(f=>f.id==="meadow-stone");
assert.equal(matches.length,1);
const [f]=matches;
assert(f.solid&&f.kind==="model"&&!/Tree|Pine/.test(f.model));
assert(!json("../../inputs/field-habitat-v1/districts.json").some(d=>d.features.some(x=>x.id===f.id)));
function check(side){
 const a=side.audit;
 const file=fs.readFileSync("../dock-confirm-audit/checks/p0/work/"+side.tag+"/scenery.glb");
 assert.equal(file.readUInt32LE(0),0x46546c67);
 assert.equal(file.readUInt32LE(4),2);
 assert.equal(file.readUInt32LE(8),file.length);
 assert.equal(file.readUInt32LE(16),0x4e4f534a);
 const g=JSON.parse(file.toString("utf8",20,20+file.readUInt32LE(12)));
 const nodes=g.nodes.map((n,i)=>[n,i]).filter(([n])=>n.name===f.model);
 assert.equal(nodes.length,1);
 const [[node,i]]=nodes;
 assert(g.scenes[g.scene??0].nodes.includes(i)&&!g.nodes.some(x=>x.children?.includes(i)));
 assert.deepEqual(Object.keys(node).sort(),["mesh","name"]);
 const mesh=g.meshes[node.mesh];
 assert.equal(mesh.primitives.length,1);
 assert(!mesh.weights&&!mesh.primitives[0].targets);
 const v=g.accessors[mesh.primitives[0].attributes.POSITION];
 assert(v.type==="VEC3"&&v.componentType===5126&&!v.normalized);
 // GLTFLoader uses POSITION min and max. Follow the actual prefab transform,
 // the axis-aligned setFromObject bound and the f32 Rapier descriptor.
 const obj=new T.Object3D();
 obj.scale.setScalar(f.scale??1);obj.rotation.y=T.MathUtils.degToRad(f.yaw??0);
 obj.position.set(...f.points[0].slice(0,3));obj.updateMatrixWorld(true);
 const box=new T.Box3(new T.Vector3(...v.min),new T.Vector3(...v.max)).applyMatrix4(obj.matrixWorld);
 const center=box.getCenter(new T.Vector3()).toArray().map(Math.fround);
 const half=box.getSize(new T.Vector3()).multiplyScalar(.5).toArray().map(Math.fround);
 const faces=[center[0]+half[0],center[1]+half[1]];
 const entries=Object.entries(a.types).filter(([id,x])=>x.kind==="Cuboid"&&x.body===null&&x.chunk===null&&
   x.enabled&&!x.sensor&&x.owner==="src/physics.ts:94"&&x.p.every((v,k)=>center[k]===v));
 assert.equal(entries.length,1);
 const id=entries[0][0],contact=r=>r.contacts.find(x=>x[0]===id);
 const start=a.steps.findIndex((r,k)=>k&&r.climb&&r.wall&&r.v[1]===3.28&&r.previous&&!r.ground&&contact(a.steps[k-1]));
 assert(start>0);
 const before=a.steps[start-1],first=contact(before);
 assert(before.hitWall&&before.ground&&Math.abs(first[2])<.56&&first[5]>before.p[1]+.32);
 assert.equal(first[4],faces[0]);
 const land=a.steps.find(r=>r.n>a.steps[start].n&&r.ground);
 const top=a.steps.find(r=>r.n>=land.n&&r.ground&&contact(r)?.[2]>.56);
 const point=contact(top);
 assert(point[5]>first[5]);
 const returnStep=a.streams.at(-1).step;
 const gap=a.steps.filter(r=>r.ground!==r.computed);
 assert(gap.every(r=>!r.ground&&r.computed&&r.v[1]>0&&!r.held&&!r.riding));
 return {tag:side.tag,assetSHA256:sha(file),handleHex:id,centerExact:true,returnStep,
   uninterrupted:a.steps.filter(r=>r.n>=returnStep&&r.n<=before.n).every(r=>r.ground&&r.computed),
   wallStep:before.n,wallXResidualM:first[4]-faces[0],heightAboveFootM:first[5]-before.p[1],
   climb:a.steps.filter(r=>r.climb).map(r=>[r.n,r.v[1]]),controllerGroundWhileRising:gap.map(r=>r.n),
   landed:land.n,firstUpperContact:top.n,normalY:point[2],upperYResidualM:point[5]-faces[1]};
}
assert.equal(stage.status,"COLLECTED");
assert.deepEqual(stage.samples.map(s=>s.tag),["a21","b22"]);
const result=stage.samples.map(check);
const strip=({tag,...data})=>data;
assert.deepEqual(strip(result[0]),strip(result[1]));
console.log(JSON.stringify({feature:f.id,sources,scope:"Asset metadata compared with measured static box. Does not alter or relax any ground check.",result},null,2));
