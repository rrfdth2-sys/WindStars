import * as T from "three";
import { group, mesh, glow, V } from "./art";
import { PI, cos, sin, clamp } from "./land";
import { gust } from "./nature";
const rippleGeometry = new T.RingGeometry(0.951, 1, 40);
export class Effects {
  pool = new T.InstancedMesh(
    new T.OctahedronGeometry(1),
    new T.MeshBasicMaterial(),
    384,
  );
  data = Array.from({ length: 384 }, () => ({
    p: new V(),
    v: new V(),
    life: 0,
    color: 0,
  }));
  cursor = 0;
  // Independent rings share geometry; a stroke must not cancel a magic wave.
  private ripples = Array.from({ length: 12 }, () => ({
    ring: new T.Mesh(
      rippleGeometry,
      new T.MeshBasicMaterial({
        transparent: true,
        depthWrite: false,
        color: 0xb8f6ff,
        side: T.DoubleSide,
      }),
    ),
    age: 2,
    radius: 1,
    stretch: 1,
  }));
  private waterCursor = 0;
  ripple(p: T.Vector3, radius: number, angle = 0, stretch = 1) {
    const r = this.ripples[this.waterCursor++ % this.ripples.length];
    r.ring.position.copy(p);
    r.ring.position.y += 0.039;
    r.ring.rotation.set(-PI / 2, angle, 0, "YXZ");
    r.stretch = stretch;
    r.radius = radius;
    r.age = 0;
  }
  wave = new T.Mesh(
    new T.TorusGeometry(1, 0.012, 6, 80),
    new T.MeshBasicMaterial({ transparent: true }),
  );
  rune = new T.Group();
  light = new T.PointLight(0x73fdff, 0, 18);
  swing = new T.Mesh(
    new T.RingGeometry(1.33, 1.47, 46, 1, 0, PI * 0.87),
    new T.MeshBasicMaterial({
      color: 0xbdf7ff,
      side: T.DoubleSide,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  );
  age = 3;
  size = 0;
  arc = 2;
  facing = 0;
  constructor(scene: T.Scene) {
    for (const r of this.ripples) {
      scene.add(r.ring);
      r.ring.visible = false;
    }
    this.pool.frustumCulled = false;
    scene.add(this.pool, this.wave, this.light, this.rune, this.swing);
    this.wave.rotation.x = -PI / 2;
    const mat = new T.MeshBasicMaterial({ color: 0x91faff });
    for (let r of [1, 3.6, 3.89])
      mesh(this.rune, new T.TorusGeometry(r, 0.026, 5, 72), mat).rotation.x =
        PI / 2;
    for (let i = 0; i < 12; i++) {
      let a = (i * PI) / 6,
        m = mesh(
          this.rune,
          new T.OctahedronGeometry(0.26),
          mat,
          cos(a) * 3.1,
          0,
          sin(a) * 3.1,
        );
      m.rotation.y = -a;
      m.scale.set(2, 0.21, 0.59);
      let ray = mesh(
        this.rune,
        new T.BoxGeometry(3.9, 0.034, 0.036),
        mat,
        cos(a) * 1.99,
        0,
        sin(a) * 1.99,
      );
      ray.rotation.y = -a + 0.54;
    }
  }
  emit(at: T.Vector3, color: number, n: number, power: number) {
    for (let j = 0; j < n; j++) {
      let i = this.cursor++ % this.data.length,
        d = this.data[i],
        a = j * 2.4;
      d.p.copy(at);
      d.v
        .set(sin(a), Math.random() * 0.94, cos(a))
        .multiplyScalar(power * (0.32 + Math.random() * 0.74));
      d.life = 0.48 + Math.random() * 0.61;
      this.pool.setColorAt(i, new T.Color(color));
    }
    if (this.pool.instanceColor) this.pool.instanceColor.needsUpdate = true;
  }
  pulse(p: T.Vector3, size: number, c: number) {
    this.wave.position.copy(p);
    this.wave.position.y += 0.32;
    this.wave.material.color.set(c);
    this.size = size;
    this.age = 0;
    this.emit(this.wave.position, c, 80, size * 1.48);
    this.light.position.copy(p);
    this.light.position.y += 1.7;
    this.light.color.set(c);
  }
  cut(p: T.Vector3, angle: number, index: number) {
    this.arc = 0;
    this.facing = angle;
    this.swing.rotation.order = "YXZ";
    this.swing.rotation.x = PI / 2;
    this.swing.rotation.z = index % 2 ? 0.38 : -0.36;
    this.swing.position.copy(p);
    this.swing.position.y += 0.99;
    this.swing.scale.setScalar(1 + index * 0.165);
  }
  draw(dt: number, p: T.Vector3, cast: boolean) {
    for (const r of this.ripples) {
      if (r.age >= 1) continue;
      r.age += dt * 1.32;
      const size = r.radius * (0.17 + 0.83 * r.age);
      r.ring.visible = r.age < 1;
      r.ring.material.opacity = 0.58 * (1 - clamp(r.age)) ** 2;
      r.ring.scale.set(size, size * r.stretch, 1);
    }
    this.arc += dt;
    this.age += dt;
    let u = this.age / 0.66;
    this.wave.visible = u < 1;
    this.wave.scale.setScalar(0.02 + this.size * Math.min(1, u));
    this.wave.material.opacity = 1 - clamp(u);
    this.swing.visible = this.arc < 0.32;
    this.swing.rotation.y = this.facing + 0.59 - this.arc * 5;
    this.swing.material.opacity = 1 - clamp(this.arc / 0.32);
    this.rune.visible = cast;
    this.rune.position.copy(p);
    this.rune.position.y += 0.075;
    this.rune.rotation.y += dt * 2;
    this.light.intensity = cast ? 19 : 42 * (1 - clamp(u));
    gust.value.set(
      this.wave.position.x,
      this.wave.position.z,
      this.wave.scale.x,
      1 - clamp(u),
    );
    let m = new T.Object3D();
    this.data.forEach((d, i) => {
      if (d.life > 0) {
        d.life -= dt;
        d.p.addScaledVector(d.v, dt);
        d.v.y -= dt * 10;
        m.position.copy(d.p);
        m.scale.set(0.038, 0.159, 0.038).multiplyScalar(clamp(d.life * 4));
        m.rotation.z = i + d.life * 5;
      } else m.scale.setScalar(0);
      m.updateMatrix();
      this.pool.setMatrixAt(i, m.matrix);
    });
    this.pool.instanceMatrix.needsUpdate = true;
  }
}
