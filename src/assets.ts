import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { KTX2Loader } from "three/addons/loaders/KTX2Loader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
export class Resources {
  manager = new T.LoadingManager();
  gltf = new GLTFLoader(this.manager).setMeshoptDecoder(MeshoptDecoder);
  ktx = new KTX2Loader(this.manager).setTranscoderPath("./basis/");
  async load(renderer: T.WebGLRenderer) {
    this.ktx.detectSupport(renderer);
    const [hero, house, paint, far, scenery] = await Promise.all([
      this.gltf.loadAsync("./liora.glb"),
      this.gltf.loadAsync("./pavilion.glb"),
      this.ktx.loadAsync("./strokes.ktx2"),
      this.gltf.loadAsync("./pavilion-far.glb"),
      this.gltf.loadAsync("./scenery.glb"),
    ]);
    paint.wrapS = paint.wrapT = T.RepeatWrapping;
    paint.colorSpace = T.NoColorSpace;
    this.ktx.dispose();
    return { hero, house, paint, far, scenery };
  }
}
