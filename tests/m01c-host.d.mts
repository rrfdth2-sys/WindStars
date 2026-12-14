import type { Scene, WebGLRenderer, PerspectiveCamera } from "three";
import type { Character } from "../src/character";

export const scratch: Storage;
export function prepare(host: {
  hero: Character;
  renderer: WebGLRenderer;
  scene: Scene;
  camera: PerspectiveCamera;
}): Promise<{
  readonly active: boolean;
  step(): void;
  draw(dt: number, alpha: number): void;
}>;
