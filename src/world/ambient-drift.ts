import * as T from "three";

// Cosmetic trajectories, not rigid bodies. Coordinates belong to the world;
// the camera only selects/fades cells, never drives particle motion.
const XZ = 18, Y = 13, TAU = Math.PI * 2;
export const AMBIENT_LIMITS = { petals: 88, motes: 116 } as const;
const fade = (a: number, b: number, x: number) => {
  const u = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return u * u * (3 - 2 * u);
};
function cellRandom(x: number, y: number, z: number, slot: number) {
  let s = (Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^
    Math.imul(z, 83492791) ^ Math.imul(slot + 1, 0x9e3779b9)) >>> 0;
  return () => {
    let v = s = (s + 0x6d2b79f5) >>> 0;
    v = Math.imul(v ^ (v >>> 15), v | 1);
    v ^= v + Math.imul(v ^ (v >>> 7), v | 61);
    return ((v ^ (v >>> 14)) >>> 0) / 4294967296;
  };
}
type Seed = {
  id: string; x: number; y: number; z: number;
  phase: number; angle: number; period: number; spin: number;
  drag: number; rate: number; size: number; petal: boolean; slot: number;
};
const s = Math.sin, c = Math.cos;
export function ambientSeed(x: number, y: number, z: number, slot: number): Seed {
  const r = cellRandom(x, y, z, slot), petal = slot < 3;
  return {id: `${x}:${y}:${z}:${slot}`,
    x: (x + r()) * XZ, y: (y + .17 + .66 * r()) * Y, z: (z + r()) * XZ,
    phase: r(), angle: r() * TAU, period: 9 + r() * 9,
    spin: .65 + r() * 2.5, drag: .32 + r() * .6,
    rate: petal ? .24 + r() * .37 : .40 + r() * 1.4,
    size: .62 + r() * .69, petal, slot };
}

export function ambientPose(a: Seed, t: number, wind: number, out: T.Vector4) {
  const k = (t / a.period + a.phase) % 1;
  const phase = a.angle + t * a.rate;
  if (a.petal) {
    const age = k * a.period;
    const gust = .6 + .4 * s(t * .29 + a.x * .067 + a.z * .032);
    out.set(a.x + age * (.06 + .10 * wind) * a.drag + .53 * s(phase * .8 + a.angle),
      a.y + (.5 * a.period - age) * a.rate + .09 * s(phase * 3),
      a.z + age * (.035 + .045 * wind) * s(a.angle) + .72 * c(phase * .77),
      fade(0, .12, k) * (1 - fade(.77, 1, k)));
  } else {
    // Slow wandering and independent, intermittent glow, not a second snowfall.
    const pulse = .5 + .5 * s(phase + .53 * s(t * .61 + a.angle));
    out.set(a.x + .95 * s(phase * .52), a.y + .6 * s(phase * .62 + a.angle),
      a.z + 1.16 * c(phase * .43 + a.phase * TAU),
      .15 + .81 * pulse * pulse * pulse);
  }
  return out;
}

export class AmbientDrift {
  readonly petals = new T.InstancedMesh(
    new T.SphereGeometry(1, 6, 4), new T.MeshBasicMaterial({ color: 0xffb5cd }),
    AMBIENT_LIMITS.petals);
  readonly motes: T.Points<T.BufferGeometry, T.PointsMaterial>;
  private xyz = new T.BufferAttribute(new Float32Array(3 * AMBIENT_LIMITS.motes), 3).setUsage(T.DynamicDrawUsage);
  private opacity = new T.BufferAttribute(new Float32Array(AMBIENT_LIMITS.motes), 1).setUsage(T.DynamicDrawUsage);
  private object = new T.Object3D();
  private sample = new T.Vector4();
  private cells: Seed[] = [];
  private ix = Infinity;
  private iy = Infinity;
  private iz = Infinity;
  private color = new T.Color();
  private rose = new T.Color(0xffb5cd);
  private ivory = new T.Color(0xffe5e8);
  constructor(scene: T.Scene, blur: T.Texture) {
    const geom = new T.BufferGeometry().setAttribute("position", this.xyz).setAttribute("aGlow", this.opacity);
    const material = new T.PointsMaterial({
      size: .139, map: blur, color: 0xffdeb1, opacity: .82,
      depthWrite: false, transparent: true, blending: T.AdditiveBlending,
    });
    material.onBeforeCompile = (shader) => {
      shader.vertexShader = "attribute float aGlow; varying float vGlow;\n" +
        shader.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvGlow = aGlow;");
      shader.fragmentShader = "varying float vGlow;\n" +
        shader.fragmentShader.replace("#include <color_fragment>", "#include <color_fragment>\ndiffuseColor.a *= vGlow;");
    };
    this.motes = new T.Points(geom, material);
    this.petals.name = "ambient-petals";
    this.motes.name = "ambient-motes";
    this.petals.frustumCulled = this.motes.frustumCulled = false;
    this.petals.instanceMatrix.setUsage(T.DynamicDrawUsage);
    this.petals.count = 0; geom.setDrawRange(0, 0);
    scene.add(this.petals, this.motes);
  }
  update(camera: T.Vector3, t: number, quality: number, hour: number,
    wind: number, visible: boolean, color: number, surface: (x: number,z: number,y: number) => number) {
    this.petals.visible = this.motes.visible = visible;
    if (!visible) return;
    const ix = Math.floor(camera.x / XZ), iy = Math.floor(camera.y / Y), iz = Math.floor(camera.z / XZ);
    if (ix !== this.ix || iy !== this.iy || iz !== this.iz) {
      this.ix = ix; this.iy = iy; this.iz = iz;
      this.cells.length = 0;
      // Extra perimeter accounts for maximum drift; all of it fades before recycling.
      for (let y = iy - 2; y <= iy + 2; y++)
        for (let z = iz - 2; z <= iz + 2; z++)
          for (let x = ix - 2; x <= ix + 2; x++)
            for (let n = 0; n < 7; n++) this.cells.push(ambientSeed(x,y,z,n));
    }
    const o = this.object, sample = this.sample;
    const daylight = fade(4.75, 7.3, hour) * (1 - fade(17.9, 20.4, hour));
    let petals = 0, motes = 0;
    for (const a of this.cells) {
      if (quality === 0 && a.slot === 2) continue;
      if (Math.abs(a.y-camera.y) > 20 || Math.abs(a.x-camera.x) > 34 || Math.abs(a.z-camera.z) > 34) continue;
      ambientPose(a, t, wind, sample);
      const dx = sample.x - camera.x, dz = sample.z - camera.z;
      const d = dx * dx + dz * dz, y = Math.abs(sample.y - camera.y);
      if (d >= 27 ** 2 || y >= 15) continue;
      const proximity = (1 - fade(20 ** 2, 27 ** 2, d)) * (1 - fade(9, 15, y));
      const above = sample.y - surface(sample.x, sample.z, sample.y);
      const strength = sample.w * proximity * fade(.04, .58, above);
      if (strength < .015) continue;
      if (a.petal && petals < AMBIENT_LIMITS.petals) {
        const scale = a.size * Math.sqrt(strength);
        o.position.set(sample.x, sample.y, sample.z);
        o.rotation.set(a.angle + t * a.spin, a.angle + t * .37 * a.spin, s(t * a.spin * .71 + a.angle) * .84);
        o.scale.set(.052 * scale, .011 * scale, .076 * scale); o.updateMatrix();
        this.petals.setMatrixAt(petals, o.matrix);
        this.petals.setColorAt(petals++, this.color.copy(this.rose).lerp(this.ivory, a.phase * .54));
      } else if (!a.petal && motes < AMBIENT_LIMITS.motes) {
        this.xyz.setXYZ(motes, sample.x, sample.y, sample.z);
        this.opacity.setX(motes++, strength * (1 - .74 * daylight));
      }
    }
    this.petals.count = petals;
    this.petals.instanceMatrix.needsUpdate = true;
    if (this.petals.instanceColor) this.petals.instanceColor.needsUpdate = true;
    this.motes.geometry.setDrawRange(0, motes);
    this.xyz.needsUpdate = this.opacity.needsUpdate = true;
    this.motes.material.color.setHex(color);
  }
}
