import * as T from "three";
import { waters } from "../cartography/water/map";
import type { Column } from "../cartography/water/field";
import type { Position } from "../cartography/water/schema";
// One fixed-step impulse on existing props. Relative velocity drag is
// implicit: even a fast object cannot be accelerated by its own drag.
export function propDelta(
  p: Position,
  v: Position,
  t: number,
  h: number,
  kind: number,
) {
  const r = [0.46, 0.59, 0.42][kind],
    col = waters.sample(p, t, r);
  if (!col) return null;
  const s = Math.min(1, Math.max(0, (col.surfaceY - p.y + r) / (2 * r)));
  const current = col.current;
  const density = [0.55, 0.72, 1.8][kind];
  const change = (u: number, w: number, vertical = false) => {
    const drag = (2.9 + 0.42 * Math.abs(u - w)) * s * h;
    return (
      ((w - u) * drag + (vertical ? (9.81 * s * h) / density : 0)) / (1 + drag)
    );
  };
  return new T.Vector3(
    change(v.x, current.x),
    change(v.y, current.y, true),
    change(v.z, current.z),
  );
}
type Disturbance = "entry" | "exit" | "stroke" | "dive" | "surface" | "wade";
type Ripple = {
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  start: number;
  strength: number;
};
export function ripples(scene: T.Scene) {
  const budget = 12,
    items: Ripple[] = [];
  const rings = new T.InstancedMesh(
    new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      forceSinglePass: true,
      vertexShader: `attribute float life;varying vec2 d;varying float fade;
        void main(){d=uv*2.-1.;fade=life;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 d;varying float fade;
        void main(){float r=length(d);
          float a=1.-smoothstep(.014,.05,abs(r-.91));
          a+=.67*(1.-smoothstep(.012,.04,abs(r-.74)));
          gl_FragColor=vec4(.67,.96,.98,a*fade*.71);
        }`,
    }),
    budget,
  );
  const life = new T.InstancedBufferAttribute(new Float32Array(budget), 1);
  rings.geometry.setAttribute("life", life);
  rings.name = "s4/interaction/wake";
  rings.count = 0;
  rings.renderOrder = 1;
  rings.frustumCulled = false;
  scene.add(rings);
  const dummy = new T.Object3D();
  let previous: Column | null = null,
    deep = false,
    next = 0;
  const counts: Record<Disturbance, number> = {
    entry: 0,
    exit: 0,
    stroke: 0,
    dive: 0,
    surface: 0,
    wade: 0,
  };
  // The host supplies its post-collision column and the C03 hand catch.
  // Wading still uses a short cadence limiter. No second stroke clock.
  function tick(p: Position, v: Position, t: number, swimming: boolean, w: Column | null, catchHand: boolean) {
    const push = (c: Column, k: Disturbance, strength: number) => {
      if (items.length >= budget) items.shift();
      items.push({
        x: p.x,
        y: c.surfaceY,
        z: p.z,
        vx: c.current.x,
        vz: c.current.z,
        start: t,
        strength,
      });
      counts[k]++;
      next = t + 0.32;
    };
    const diving = !!w && w.surfaceY - p.y > 1.52;
    if (w && !previous)
      push(w, "entry", Math.min(1.8, 0.8 + Math.abs(v.y) * 0.08));
    else if (!w && previous) push(previous, "exit", 0.79);
    else if (w && diving !== deep) push(w, diving ? "dive" : "surface", 1.14);
    else if (
      w &&
      !diving &&
      (swimming ? catchHand : t >= next) &&
      Math.hypot(v.x - w.current.x, v.z - w.current.z) > 0.59
    )
      push(w, swimming ? "stroke" : "wade", swimming ? 0.83 : 0.44);
    previous = w;
    deep = diving;
  }
  return {
    tick,
    counts,
    reset() {
      items.length = 0;
      previous = null;
      deep = false;
      next = 0;
      rings.count = 0;
    },
    draw(t: number) {
      while (items.length && t - items[0].start > 1.38) items.shift();
      rings.count = items.length;
      if (!rings.count) return;
      for (const [i, a] of items.entries()) {
        const s = Math.max(0, (t - a.start) / 1.38);
        dummy.position.set(a.x + a.vx * s, a.y + 0.044, a.z + a.vz * s);
        dummy.scale.setScalar((0.13 + 2.25 * s) * a.strength);
        dummy.updateMatrix();
        rings.setMatrixAt(i, dummy.matrix);
        life.setX(i, (1 - s) * (1 - s));
      }
      life.needsUpdate = true;
      rings.instanceMatrix.needsUpdate = true;
    },
  };
}
