// Build-time closure of the exact implementation and media inputs, for internal QA only.
import {readFileSync as read} from 'node:fs'
import {resolve,join} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {sha256} from './sha256.mjs'
export const pins={
 "src/exploration/wayfinding.ts": "088da9a4a59c26266481dfc5fb964b8b04bbdcc75f0289471c6126074fd0216d",
 "src/cartography/wayfinding.ts": "3245678e7acf2ca5309dd38dd40cce952327168972f5fb0717aa47b3a9dd1fd0",
 "src/cartography/rock-finish.ts": "4919326791de323e337fe4ed6df20d0de1e8ac940abb0b3a871cbaf56632e203",
 "src/cartography/excavation.ts": "5773be84b9995edf6555da3b92e8c5ee21f2c4ffb2afd93d8e9a2856870bf939",
 "node_modules/three/src/objects/Mesh.js": "788f329f2b158d3de4468a1b1f28dc2bd836c7a1ffb57677d6cf446faae03336",
 "node_modules/three/src/core/Raycaster.js": "7e9ca5bcacebd7858609b1b10cefeef020c09a444af544a4103757561cbdfd97",
 "node_modules/three/src/math/Triangle.js": "b09b9273d63de11f1d29cdc7ba99cc1edca693615e7ea1e37732c51ee3a466d6",
 "node_modules/three/src/math/Ray.js": "602318aea40bf007a542fb6562d12d21a41d2e4cbb0aec5b86edd757e32ddd69",
 "node_modules/three/src/math/Vector3.js": "1bed22d35a17a240ecfdc2682f36b458db30d04b99041699868eb58e47b2b5ca",
 "node_modules/three/src/math/Matrix4.js": "b6d429302c12005a69c88e0885e3b1fb0398eac274c3cabe78f0f6234bf19a31",
 "node_modules/three/src/core/BufferAttribute.js": "f9e52839a7ead02732cf592fc696ba941fb6d59b10430ae45960d4347e51762a",
 "node_modules/three/src/core/BufferGeometry.js": "42cbedbe2b0cf90439570a7e924aed519e4b7302a94a26d5949e36d5bed55f77",
 "node_modules/three/build/three.core.js": "eb077d2417f61d3e6d9264c317cabc4ea35769ed6b0ab533067292a550784c20",
 "node_modules/three/build/three.module.js": "c8211c69345d2e9949dc7a8ac969380497aa0600a5a8ac6a459c8cd02dd9cb8a",
 "package-lock.json": "42709e94cc046b50e3cc48bd459e8b8b19d0668e77df05e8fe71bee9c64de30f"
}
export const source='34267cc88a3c14bd32276e876be7d350b503556814c215638df50d0540e6d145'
export const qa='42fb21e8c92f15e023248c3151ecbd667f4f5478672e839b62752490dc49158b'
export const moduleSha='8cc37eaee82640b5bb3e4f954378a83324fd374449f76f919adbcf9c3146ed89'
export const digest=b=>createHash('sha256').update(b).digest('hex')
export const self=k=>read(new URL(k,import.meta.url))
export function bind(tree){
 for(const [path,h] of Object.entries(pins))assert.equal(digest(read(join(tree,path))),h,path)
 assert.equal(JSON.parse(read(join(tree,'node_modules/three/package.json'))).version,'0.180.0')
 const version={format:1,source,pins,qa,moduleSha,reader:digest(self('reader.mjs')),hash:digest(self('sha256.mjs'))}
 return digest(JSON.stringify(version))
}
export function testDigest(){
 const sizes=[0,1,3,7,33,55,56,57,62,63,64,65,100,112,120,127,128,195,256,4096,65537,391119]
 for(const n of sizes){
  const v=Uint8Array.from({length:n+9},(_,i)=>(i*167+i%19)&255).subarray(7,n+7)
  assert.equal(sha256(v),digest(v))
 }
 for(const text of ['着陆','abc','π\u0000𠀀'])assert.equal(sha256(text),digest(text))
 return sizes.length+3
}
