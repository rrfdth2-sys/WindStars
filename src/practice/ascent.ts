import {
  CanvasTexture,
  MeshLambertMaterial,
  PlaneGeometry,
  SRGBColorSpace,
  type Group,
} from "three";
import { mesh } from "../art";
import { climbSpan } from "../animation/motion";

// One painted face on the practice collider. Each short gold shelf lines up
// with a palm change at the normal starting height. No protruding props.
export function ascentInlay(deck: Group, x: number, z: number) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const c = canvas.getContext("2d")!;
  c.scale(512 / 500, 512 / 500);
  const sky = c.createLinearGradient(0, 0, 0, 500);
  sky.addColorStop(0, "#428a9b");
  sky.addColorStop(0.64, "#235169");
  sky.addColorStop(1, "#152f49");
  c.fillStyle = sky;
  c.fillRect(0, 0, 500, 500);
  const line = (color: string, width: number, ...points: number[]) => {
    c.beginPath();
    c.strokeStyle = color;
    c.lineWidth = width;
    c.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2)
      c.lineTo(points[i], points[i + 1]);
    c.stroke();
  };
  const gold = "#f7d394",
    pale = "#b4f0e6";
  for (let side = 0; side < 2; side++) {
    c.save();
    if (side) {
      c.translate(500, 0);
      c.scale(-1, 1);
    }
    line(gold, 5, 7, 0, 7, 500);
    line("#75c0c8", 1.6, 14, 0, 14, 500);
    line("#173f5b", 11, 23, 500, 23, 101, 40, 84, 40, 0);
    line(gold, 1.7, 23, 500, 23, 101, 40, 84, 40, 0);
    for (let i = 1; i <= 4; i++) {
      const y = i * 100;
      line("#689fad", 1.5, 15, y, 160, y, 182, y - 22, 212, y - 22);
      line(gold, 1.4, 76, y, 91, y - 15, 106, y);
      line(pale, 2.5, 85, y, 91, y - 6, 97, y);
      line(gold, 3, 0, y, 35, y);
    }
    for (let i = 0; i < 4; i++) {
      const y = 325 - i * climbSpan * 100 + (1 - side) * climbSpan * 50;
      line("#183952", 7, 184, y + 11, 216, y + 11, 225, y + 2, 242, y + 2);
      line(gold, 3, 184, y + 9, 216, y + 9, 225, y, 242, y);
      line(pale, 2, 197, y + 3, 206, y - 6, 212, y, 231, y - 19);
    }
    line(gold, 2, 14, 9, 173, 9, 209, 45, 224, 45, 250, 19);
    line(pale, 1.5, 18, 22, 114, 22, 159, 67, 189, 67);
    line(gold, 1.7, 14, 482, 100, 482, 146, 436, 184, 436, 211, 409);
    line("#9de6df", 1.7, 168, 482, 209, 441, 224, 441, 250, 415);
    c.restore();
  }
  for (const y of [31, 444, 467])
    line(pale, 2.6, 236, y + 5, 250, y - 9, 264, y + 5);
  line(gold, 6, 0, 3, 500, 3);
  line(gold, 4, 0, 498, 500, 498);
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  const face = mesh(
    deck,
    new PlaneGeometry(5, 5),
    // The world batches solid standard materials without their UVs.
    new MeshLambertMaterial({ map }),
    x,
    2.5,
    z + 0.003,
  );
  face.castShadow = false;
}
