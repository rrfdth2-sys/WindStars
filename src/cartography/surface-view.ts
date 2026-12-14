import type { Bounds } from "./region";
import { type Frame, fit, original, zoomAt, legalEdge } from "./surface-chart";

// All chart input is in the same 510 logical units as B24. Moving or
// magnifying the chart never moves the player or makes a travel selection.
export function surfaceView(
  canvas: HTMLCanvasElement,
  bounds: Bounds,
  playerX: number,
  playerZ: number,
  render: (f: Frame) => void,
) {
  const full = fit(bounds),
    maxZoom = 6;
  let frame =
    Math.max(Math.abs(playerX), Math.abs(playerZ)) > legalEdge
      ? full
      : original;
  const buttons = document.getElementById("wayControls");
  const control = (
    id: string,
    text: string,
    label: string,
    action: () => void,
  ) => {
    const b = document.createElement("button");
    b.type = "button";
    b.id = id;
    b.textContent = text;
    b.setAttribute("aria-label", label);
    b.style.minWidth = "44px";
    b.onclick = action;
    if ((import.meta.env.DEV || __WS_PRIVATE_CREEK__) && typeof PointerEvent !== "undefined")
      touchControl(b, action);
    buttons?.append(b);
    return b;
  };
  const all = control("chartAll", "全域", "显示全部地表区域", () => draw(full));
  const home = control("chartBase", "原图", "恢复原地图中心及比例", () =>
    draw(original),
  );
  const less = control("chartOut", "−", "缩小地图", () => magnify(0.67));
  const more = control("chartIn", "＋", "放大地图", () => magnify(1.5));
  function draw(f: Frame) {
    frame = f;
    const equal = (a: Frame) =>
      a.ox === f.ox && a.oz === f.oz && a.zoom === f.zoom;
    all.setAttribute("aria-pressed", String(equal(full)));
    home.setAttribute("aria-pressed", String(equal(original)));
    less.disabled = f.zoom <= full.zoom;
    more.disabled = f.zoom >= maxZoom;
    render(f);
  }
  function bounded(f: Frame) {
    return {
      ox: Math.min(bounds[2], Math.max(bounds[0], f.ox)),
      oz: Math.min(bounds[3], Math.max(bounds[1], f.oz)),
      zoom: f.zoom,
    };
  }
  function magnify(factor: number, u = 0, v = 0) {
    const z = Math.min(maxZoom, Math.max(full.zoom, frame.zoom * factor));
    draw(z === full.zoom ? full : bounded(zoomAt(frame, u, v, z)));
  }
  canvas.style.touchAction = "none";
  canvas.addEventListener(
    "wheel",
    (e) => {
      if (e.ctrlKey || !e.deltaY) return;
      const b = canvas.getBoundingClientRect();
      e.preventDefault();
      magnify(
        e.deltaY > 0 ? 0.8 : 1.25,
        ((e.clientX - b.left) * 510) / b.width - 255,
        ((e.clientY - b.top) * 510) / b.height - 255,
      );
    },
    { passive: false },
  );
  let start: { x: number; y: number; id: number; frame: Frame } | undefined;
  let dragged = false;
  canvas.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    start = { x: e.clientX, y: e.clientY, id: e.pointerId, frame };
    dragged = false;
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove = (e) => {
    if (!start || start.id !== e.pointerId) return;
    const dx = e.clientX - start.x,
      dy = e.clientY - start.y;
    if (!dragged && Math.hypot(dx, dy) < 6) return;
    dragged = true;
    const { width, height } = canvas.getBoundingClientRect(),
      a = start.frame;
    draw(
      bounded({
        ox: a.ox - (dx * 510) / width / a.zoom,
        oz: a.oz - (dy * 510) / height / a.zoom,
        zoom: a.zoom,
      }),
    );
  };
  canvas.onlostpointercapture =
    canvas.onpointercancel =
    canvas.onpointerup =
      (e) => {
        if (e.pointerId === start?.id) start = undefined;
      };
  canvas.addEventListener(
    "click",
    (e) => {
      if (dragged) {
        e.stopImmediatePropagation();
        dragged = false;
      }
    },
    true,
  );
  draw(frame);
}

export function surfaceScale(c: CanvasRenderingContext2D, zoom: number) {
  let metres = 50;
  while (metres * zoom > 94) metres /= 2;
  while (metres * zoom < 42) metres *= 2;
  const size = metres * zoom;
  c.save();
  c.translate(-229, 226);
  c.lineWidth = 6;
  c.strokeStyle = "#203750";
  c.beginPath();
  c.moveTo(0, -6);
  c.lineTo(0, 0);
  c.lineTo(size, 0);
  c.lineTo(size, -6);
  c.stroke();
  c.lineWidth = 3;
  c.strokeStyle = "#fff4d9";
  c.stroke();
  c.textAlign = "center";
  c.textBaseline = "bottom";
  c.font = "bold 16px sans-serif";
  c.strokeStyle = "#203750";
  c.fillStyle = "#fff4d9";
  c.strokeText(metres + " m", size / 2, -6);
  c.fillText(metres + " m", size / 2, -6);
  c.restore();
}

// Chromium can deliver both trusted pointer events but suppress click after a
// map drag. Activate at a verified touch release, never on press. Retain native
// keyboard, accessibility and mouse activation; don't count a second click.
function touchControl(button: HTMLButtonElement, activate: () => void) {
  let press: PointerEvent | undefined;
  const valid = (e: PointerEvent) =>
    press?.pointerId === e.pointerId &&
    Math.hypot(e.clientX - press.clientX, e.clientY - press.clientY) < 8 &&
    !button.disabled &&
    button.isConnected &&
    button.contains(document.elementFromPoint(e.clientX, e.clientY));
  button.onpointerdown = (e) => {
    press =
      e.pointerType === "touch" && e.isPrimary && e.button === 0
        ? e
        : undefined;
  };
  button.onpointermove = (e) => {
    if (press?.pointerId === e.pointerId && !valid(e)) press = undefined;
  };
  button.onpointercancel = button.onlostpointercapture = (e) => {
    if (press?.pointerId === e.pointerId) press = undefined;
  };
  button.onpointerup = (e) => {
    if (press?.pointerId !== e.pointerId) return;
    const accept = valid(e);
    press = undefined;
    if (accept) activate();
  };
  button.onclick = (e) => {
    // Some WebViews still report the compatibility click as MouseEvent.
    const touch =
      ("pointerType" in e && e.pointerType === "touch") ||
      (e as MouseEvent & { sourceCapabilities?: { firesTouchEvents: boolean } })
        .sourceCapabilities?.firesTouchEvents;
    if (!touch || e.detail === 0) activate();
  };
}
