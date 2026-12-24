// Typed, isolated art templates next to Forge schema 2. Never put an actor into
// Model Placement or infer behavior, navigation, animation intent or spawn slots.
import assert from 'node:assert/strict';
import {resolve,join} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {work,lib,json,save,sha,verify} from './prepare.mjs';
import {withForge} from './forge-host.mjs';
import {T,loadAsset} from './three-loader.mjs';
const {clone}=await import(pathToFileURL(lib.resolve('three/addons/utils/SkeletonUtils.js')));
export async function characterTemplate(load,asset,manifest){
  const {Character}=await load('/src/character.ts');
  const {mapRotations}=await load('/src/animation/clips.ts');
  const {Pose}=await load('/src/animation/pose.ts');
  const {SwordMount}=await load('/src/animation/sword.ts');
  const {PowerGrip}=await load('/src/animation/powerGrip.ts');
  const spec=manifest.character;
  assert.equal(asset.ws.sha256,spec.exportSHA256);
  assert.deepEqual(asset.animations.map(c=>c.name).sort(),spec.clips.map(c=>c.name).sort());
  const clipByName=new Map(asset.animations.map(c=>[c.name,c]));
  const skin=asset.scene.getObjectByName(spec.name);
  assert(skin.isSkinnedMesh&&skin.material.map?.image?.width&&skin.material.name==='Silk');
  assert.deepEqual(skin.skeleton.bones.map(b=>b.name).sort(),[...spec.rig].sort());
  function instantiate(){
    const scene=new T.Scene(),key=new T.DirectionalLight();
    const model=clone(asset.scene);
    const actor=new Character(scene,{...asset,scene:model},key);
    const mesh=actor.actor.getObjectByName(spec.name);
    assert(mesh.geometry===skin.geometry&&mesh.skeleton!==skin.skeleton);
    const pose=new Pose(actor.actor);
    return {actor,pose,mesh,scene,select(name){
      assert(clipByName.has(name),'unknown GLB clip');
      const action=actor.clips.get(name);
      actor.mix.stopAllAction();action.reset().setLoop(T.LoopOnce,1);action.clampWhenFinished=true;action.play();
      return {duration:action.getClip().duration,at(seconds){
        assert(Number.isFinite(seconds)&&seconds>=0&&seconds<=action.getClip().duration);
        actor.mix.setTime(seconds);scene.updateMatrixWorld(true);
        return mesh.skeleton.bones.map(b=>b.matrixWorld.toArray());
      }};
    },rotations(name,layer='both'){
      const names=Object.fromEntries(spec.rig.filter(n=>/^(thigh|calf|foot|arm|fore|hand)-?1$|^(head|chest)$/.test(n)).map(n=>[n,n]));
      return mapRotations(clipByName.get(name),model,name+'.'+layer,names,layer);
    },checkSockets(){
      const mount=new SwordMount(),power=new PowerGrip();
      // Pure endpoints of the original algorithm. No raycast, physics result,
      // or synthetic action track is substituted for a real game simulation.
      mount.apply(pose,{draw:0},undefined,power);scene.updateMatrixWorld(true);
      const blade=pose.get('blade'),sheath=pose.get('scabbard');
      const stowedError=blade.getWorldPosition(new T.Vector3()).distanceTo(sheath.getWorldPosition(new T.Vector3()));
      mount.apply(pose,{draw:1,spiral:{planted:true}},undefined,power);scene.updateMatrixWorld(true);
      const drawnError=blade.position.distanceTo(new T.Vector3(.002,-.046,-.017));
      assert(stowedError<1e-6&&drawnError<1e-6);
      return {stowedError,drawnError,bladeParent:blade.parent.name,sheathParent:sheath.parent.name};
    }};
  }
  return {instantiate,clipByName,spec};
}
export async function runActor(load){
  const file=await loadAsset(join(work,'exports/Liora_R20.game-candidate.glb'));
  const template=await characterTemplate(load,file,json(join(work,'private/catalog.json')));
  const instance=template.instantiate(),other=template.instantiate();
  const before=other.mesh.skeleton.bones.map(b=>b.matrixWorld.toArray());
  let sampled=0;
  for(const r of template.spec.clips){
    const clip=instance.select(r.name);
    assert(Math.abs(clip.duration-r.seconds)<.00001);
    for(const f of [0,.5,1]){
      const pose=clip.at(f*clip.duration);
      assert(pose.length===65&&pose.flat().every(Number.isFinite));sampled++;
    }
  }
  assert.deepEqual(before,other.mesh.skeleton.bones.map(b=>b.matrixWorld.toArray()));
  assert.throws(()=>instance.select('not-an-authored-motion'));
  const layers=['upper','lower','both'].map(layer=>instance.rotations('walk',layer).tracks.length);
  assert(layers[0]>0&&layers[1]>0&&layers[0]+layers[1]===layers[2]);
  const sockets=other.checkSockets();
  const report={runtime:'src/character.ts',three:T.REVISION,asset:file.ws,clipCount:template.clipByName.size,
     sampled,sockets,walkLayers:layers,independentArmatures:2,sharedGeometry:true,
     missingClipRejected:true,syntheticClips:0,physicsOrGameplayTested:false,inventory:verify()};
  save('checks/actor-host.json',report);
  console.log('ACTOR HOST',report);
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))await withForge(runActor);
