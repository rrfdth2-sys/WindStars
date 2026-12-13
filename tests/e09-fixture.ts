// Standalone test fixture: the sole renderer here stands in for studio.ts.
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { catalog } from "../src/resources/registry";
import {
  turntable,
  stagedPreview,
  disposeCandidate,
} from "../studio/e09-preview";
export const renderer = new T.WebGLRenderer({ antialias: true });
export const scenery = (await new GLTFLoader().loadAsync("/scenery.glb")).scene;
const staged = stagedPreview();
const sample = document.createElement("canvas");
const paint = turntable(renderer, sample, 144);
const thumb = document.createElement("canvas");
thumb.width = thumb.height = 88;
const ctx = thumb.getContext("2d", { willReadFrequently: true })!;
export async function thumbnails(start: number, end: number) {
  const out: Record<string, string> = {};
  for (const a of catalog.slice(start, end)) {
    const model = a.approved
      ? scenery.getObjectByName(a.name)!
      : await staged.open(a);
    paint.draw(model, 0.61, a.size[1] < 0.3 ? 0.77 : 0.38);
    ctx.clearRect(0, 0, 88, 88);
    ctx.drawImage(sample, 0, 0, 88, 88);
    const rgba = ctx.getImageData(0, 0, 88, 88).data;
    let visible = 0;
    for (let i = 3; i < rgba.length; i += 4) if (rgba[i] > 0) visible++;
    if (visible < 5) throw Error(a.id + " empty preview");
    out[a.id] = thumb.toDataURL("image/webp", 0.8);
    if (!a.approved) disposeCandidate(model);
  }
  return out;
}
