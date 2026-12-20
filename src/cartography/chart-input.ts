// Viewports share the original X-east/Z-south, north-up projection. Distances
// in this module are CSS px except logical map offsets (510 atlas / 280 HUD).
import { type Frame, zoomAt } from "./surface-chart";
import type { Bounds } from "./region";

export type ChartLimits = { bounds: Bounds; min: number; max: number };
type Pixel = { x: number; y: number };
type Gesture = { u: number; v: number; gap: number };
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

// The point caught by the initial midpoint remains under the moving midpoint,
// even when the two fingers move different distances or a zoom limit is hit.
export function moveChart(
  frame: Frame,
  start: Gesture,
  end: Gesture,
  limits: ChartLimits,
): Frame {
  const [x, z, X, Z] = limits.bounds;
  const factor = start.gap > 0 ? end.gap / start.gap : 1;
  const zoom = clamp(frame.zoom * factor, limits.min, limits.max);
  const f = zoomAt(frame, start.u, start.v, zoom);
  return {
    ox: clamp(f.ox - (end.u - start.u) / zoom, x, X),
    oz: clamp(f.oz - (end.v - start.v) / zoom, z, Z),
    zoom,
  };
}

// Chrome can send pointerup to a captured canvas, then send its compatibility
// click to the *new* element underneath after rotation. Guard such retargeting
// at capture phase, before any layer, travel, HUD or close callback can run.
// Restrict this to gestures originating on the chart; touches on the game,
// scrollable lists and keyboard/assistive clicks remain native.
const origins = new Map<number, HTMLElement>();
let guarded = false;
function guardRetargeting() {
  if (guarded) return;
  guarded = true;
  window.addEventListener(
    "pointerdown",
    (e) => {
      if (e.isPrimary) origins.clear();
      origins.delete(e.pointerId);
    },
    true,
  );
  window.addEventListener(
    "click",
    (e) => {
      const id =
        "pointerId" in e
          ? (e as PointerEvent).pointerId
          : origins.keys().next().value;
      if (e.detail === 0 || id === undefined) return;
      const owner = origins.get(id);
      origins.delete(id);
      if (owner && !owner.contains(e.target as Node)) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    },
    true,
  );
}

// Capture only pointers that actually start on this control. In particular, a
// thumb on the movement stick is never the other half of a map pinch.
export function bindChartInput(
  target: HTMLElement,
  image: HTMLCanvasElement,
  size: number,
  read: () => Frame,
  limits: () => ChartLimits,
  draw: (f: Frame) => void,
) {
  let rect: DOMRect, frame: Frame, start: Gesture, startPx: Pixel;
  let moved = false,
    allowTap = false;
  const down = new Map<number, Pixel>();
  function sample(): Gesture {
    const [a, b] = down.values();
    const x = b ? (a.x + b.x) / 2 : a.x,
      y = b ? (a.y + b.y) / 2 : a.y;
    return {
      u: ((x - rect.left) / rect.width - 0.5) * size,
      v: ((y - rect.top) / rect.height - 0.5) * size,
      // Close or crossing fingers must never yield infinite or NaN zoom.
      gap: b ? Math.max(8, Math.hypot(a.x - b.x, a.y - b.y)) : 0,
    };
  }
  function rebase() {
    frame = read();
    start = sample();
  }
  function clear() {
    down.clear();
    target.classList.remove("chart-dragging");
    window.removeEventListener("blur", cancel);
    window.removeEventListener("resize", cancel);
    document.removeEventListener("visibilitychange", cancel);
  }
  function cancel() {
    allowTap = false;
    clear();
  }
  guardRetargeting();
  target.style.touchAction = "none";
  target.addEventListener("contextmenu", (e) => e.preventDefault());
  target.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    origins.set(e.pointerId, target);
    if (!down.size) {
      rect = image.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      startPx = { x: e.clientX, y: e.clientY };
      allowTap = e.isPrimary;
      moved = false;
      window.addEventListener("blur", cancel);
      window.addEventListener("resize", cancel);
      document.addEventListener("visibilitychange", cancel);
    } else {
      allowTap = false;
      moved = true;
      if (down.size >= 2) return; // third contact cannot change the chosen pair
    }
    down.set(e.pointerId, { x: e.clientX, y: e.clientY });
    target.setPointerCapture(e.pointerId);
    rebase();
  });
  function update(e: PointerEvent) {
    const point = down.get(e.pointerId);
    if (!point || (e.clientX === point.x && e.clientY === point.y)) return;
    point.x = e.clientX;
    point.y = e.clientY;
    if (!moved && Math.hypot(point.x - startPx.x, point.y - startPx.y) < 6)
      return;
    moved = true;
    allowTap = false;
    target.classList.add("chart-dragging");
    draw(moveChart(frame, start, sample(), limits()));
  }
  target.addEventListener("pointermove", update);
  target.addEventListener("pointerup", (e) => {
    if (!down.has(e.pointerId)) return;
    update(e);
    down.delete(e.pointerId);
    if (down.size)
      rebase(); // remaining finger continues the pan, no jump
    else clear();
  });
  const lost = (e: PointerEvent) => {
    if (down.has(e.pointerId)) cancel();
  };
  target.addEventListener("pointercancel", lost);
  target.addEventListener("lostpointercapture", lost);
  target.addEventListener(
    "click",
    (e) => {
      // Compatibility clicks may arrive for *both* fingers. Only the next fresh
      // primary down can re-arm taps. Keep keyboard/assistive activation intact.
      if (e.detail !== 0 && (!allowTap || down.size)) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    },
    true,
  );
  target.addEventListener(
    "wheel",
    (e) => {
      if (!e.deltaY) return;
      e.preventDefault();
      if (down.size) return;
      const r = image.getBoundingClientRect();
      const anchor = {
        u: ((e.clientX - r.left) / r.width - 0.5) * size,
        v: ((e.clientY - r.top) / r.height - 0.5) * size,
        gap: 1,
      };
      const step = e.deltaMode === 0 ? e.deltaY : e.deltaY * 32;
      draw(
        moveChart(
          read(),
          anchor,
          { ...anchor, gap: Math.exp(-clamp(step, -250, 250) * 0.0025) },
          limits(),
        ),
      );
    },
    { passive: false },
  );
  return cancel;
}
