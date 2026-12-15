import { contactBudget as budget, contactProfile } from "./contact-profile";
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
  // Local -Z points forward. Positive shape = speed-scaled hand wake,
  // negative = downward entry impact, zero = wade/exit/dive/surface ring.
  fx: number;
  fz: number;
  shape: number;
  spread: number;
  cap: number;
  end: number;
};

function footprint(a: Ripple, s: number) {
  const wake = Math.max(0, a.shape);
  const radius = Math.min(a.cap, a.spread * (0.13 + 2.25 * s));
  const width = wake ? Math.min(a.cap, a.spread * (0.48 + 0.43 * wake + 1.12 * s)) : radius;
  const length = wake ? Math.min(a.cap, 0.41 + 0.72 * wake + 0.78 * s) : radius;
  const trail = wake ? length * (0.39 + 0.45 * s) : 0;
  const age = budget.lifetimeS * s;
  return {
    x: a.x + a.vx * age - a.fx * trail,
    z: a.z + a.vz * age - a.fz * trail,
    width, length,
  };
}

// Limit the lifetime to the last supported projected footprint. Probe the
// centre, corners and edge midpoints of the oriented quad. S4 resolves the
// actual bed, body AND layer. A thin film, dry bank or sudden drop cuts the
// wake short rather than moving a fake patch of water onto the land.
function supportedUntil(a: Ripple, c: Column, sample: typeof waters.sample) {
  let end = 0;
  for (const s of budget.samples) {
    const { x, z, width, length } = footprint(a, s);
    for (let i = -1; i <= 1; i++) {
      for (let j = -1; j <= 1; j++) {
        const q = sample({
          x: x - i * width * a.fz + j * length * a.fx,
          y: a.y,
          z: z + i * width * a.fx + j * length * a.fz,
        }, a.start, budget.maxLevelDeltaM);
        if (!q || q.body !== c.body || q.depth < budget.minColumnM ||
          Math.abs(q.surfaceY - a.y) > budget.maxLevelDeltaM) return end;
      }
    }
    end = s;
  }
  return end;
}

export function ripples(scene: T.Scene, sample = waters.sample) {
  const items: Ripple[] = [];
  const rings = new T.InstancedMesh(
    new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      forceSinglePass: true,
      vertexShader: `attribute vec2 pulse;varying vec2 d;varying vec2 signal;
        void main(){d=uv*2.-1.;signal=pulse;
          gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 d;varying vec2 signal;
        float crest(float distanceToLine, float halfWidth){
          float aa=clamp(fwidth(distanceToLine)*.55,.009,.085);
          return 1.-smoothstep(max(0.,halfWidth-aa),halfWidth+aa,abs(distanceToLine));
        }
        void main(){
          float power=signal.x,age=signal.y,fade=(1.-age)*(1.-age),a;
          if(power>0.){
            // One tapered, two-sided bow wave per existing hand catch.
            float u=.5-.5*d.y;
            float bend=.018*sin(13.*d.y+2.*age+3.*d.x);
            float edge=abs(d.x)-(.16+.57*u+.13*u*u+bend);
            float foam=crest(edge,.039)+.44*crest(edge+.14,.021);
            a=foam*smoothstep(.01,.21,u)*(1.-smoothstep(.57,1.,u));
            a*=mix(.38,.97,power)*(.82+.18*sin(25.*u+5.*d.x))*fade;
          }else{
            float impact=max(0.,-power);
            float r=length(d)+impact*.013*sin(13.*d.x-2.*age)*sin(17.*d.y+age);
            float rim=crest(r-.9,.022+.018*impact);
            float echo=crest(r-(.74-.16*impact+.06*age),.015+.01*impact);
            a=(rim+.6*echo+impact*.45*crest(r-.36,.026))*(.63+.23*impact)*fade;
          }
          gl_FragColor=vec4(.76,.97,1.,clamp(a,0.,.87));
        }`,
    }),
    budget.instances,
  );
  const pulse = new T.InstancedBufferAttribute(new Float32Array(budget.instances * 2), 2);
  rings.geometry.setAttribute("pulse", pulse);
  rings.name = "s4/interaction/wake";
  rings.count = 0;
  rings.renderOrder = 1;
  rings.frustumCulled = false;
  scene.add(rings);
  const dummy = new T.Object3D();
  // undefined is an unobserved frame after restore/warp, null is measured air.
  let previous: Column | null | undefined,
    deep = false,
    next = 0;
  const counts: Record<Disturbance, number> = {
    entry: 0, exit: 0, stroke: 0, dive: 0, surface: 0, wade: 0,
  };
  function clear() {
    items.length = rings.count = next = 0;
    previous = undefined;
    deep = false;
  }
  function tick(p: Position, v: Position, t: number, swimming: boolean, w: Column | null, catchHand: boolean) {
    if (!Number.isFinite(p.x + p.y + p.z + v.x + v.y + v.z + t)) return clear();
    const depth = w ? w.surfaceY - p.y : 0;
    const diving = depth > 1.52;
    if (previous && w && previous.body !== w.body) clear();
    const push = (c: Column, k: Disturbance, gain: number, shape = 0, fx = 0, fz = -1) => {
      const style = contactProfile(c.body);
      if (!style || c.depth < budget.minColumnM) return;
      next = t + budget.wadeIntervalS;
      const a: Ripple = {
        x: p.x, y: c.surfaceY, z: p.z, vx: c.current.x, vz: c.current.z, start: t,
        fx, fz, shape, spread: style.spread * gain, cap: style.maxRadiusM, end: 1,
      };
      a.end = supportedUntil(a, c, sample);
      if (!a.end) return;
      if (items.length >= budget.instances) items.shift();
      items.push(a);
      counts[k]++;
    };
    if (w && previous === null && !diving && depth >= 0) {
      const impact = Math.min(1, Math.max(0, w.current.y - v.y) / 8);
      push(w, "entry", 0.8 + 0.72 * impact, -Math.max(0.1, impact));
    } else if (!w && previous && v.y > 0 && p.y >= previous.surfaceY) {
      push(previous, "exit", 0.79);
    } else if (w && previous && diving !== deep) {
      push(w, diving ? "dive" : "surface", 1.14);
    } else if (w && previous && depth >= 0 && depth <= budget.strokeDepthM &&
      (swimming ? catchHand : t >= next)) {
      const dx = v.x - w.current.x, dz = v.z - w.current.z;
      const speed = Math.hypot(dx, dz);
      if (speed > budget.minRelativeMps) {
        if (swimming) push(w, "stroke", 1, Math.min(1, speed / budget.fullWakeMps), dx / speed, dz / speed);
        else push(w, "wade", 0.44);
      }
    }
    previous = w;
    deep = diving;
  }
  return {
    tick, counts, reset: clear,
    draw(t: number) {
      let n = 0;
      for (const a of items) {
        const s = (t - a.start) / budget.lifetimeS;
        if (s < 0 || s >= a.end) continue;
        const { x, z, width, length } = footprint(a, s);
        dummy.position.set(x, a.y + budget.liftM, z);
        dummy.rotation.y = Math.atan2(-a.fx, -a.fz);
        dummy.scale.set(width, 1, length);
        dummy.updateMatrix();
        rings.setMatrixAt(n, dummy.matrix);
        pulse.setXY(n, a.shape, s / a.end);
        items[n++] = a;
      }
      items.length = rings.count = n;
      if (n) pulse.needsUpdate = rings.instanceMatrix.needsUpdate = true;
    },
  };
}
