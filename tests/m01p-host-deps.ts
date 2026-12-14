// Use identical Vite import identities (including development version
// suffixes) to those used in the real Physics host; do not load a second
// uninitialised Rapier Wasm module through a bare dynamic URL.
export {default as R} from "@dimforge/rapier3d-compat";
export * as T from "three";
export {Physics,step} from "../src/physics";
export {GLTFLoader} from "three/addons/loaders/GLTFLoader.js";
