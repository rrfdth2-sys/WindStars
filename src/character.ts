import * as T from "three";
import type { GLTF } from "three/addons/loaders/GLTFLoader.js";
import type { AnimationParams } from "./traversal";
import { WingRig, type WingMode } from "./animation/wings";
import { Physics } from "./physics";
import { sin, cos, clamp } from "./land";

const V = T.Vector3,
  damp = T.MathUtils.damp;
export class Character {
  root = new T.Group();
  actor: T.Group;
  mix: T.AnimationMixer;
  clips = new Map<string, T.AnimationAction>();
  state = "";
  last?: T.AnimationAction;
  pelvis = 0;
  spread = 0;
  private wings = new WingRig(1); // Liora has one articulated root per wing.
  wingMode: WingMode = "folded";
  inertia = 0;
  impulse = 0;
  locks = new Map<number, T.Vector3>();
  constructor(scene: T.Scene, file: GLTF, sun: T.DirectionalLight) {
    this.actor = file.scene;
    this.root.add(this.actor);
    scene.add(this.root);
    this.root.layers.set(1);
    const m = file.scene.getObjectByName("Liora") as T.SkinnedMesh;
    m.layers.set(1);
    m.castShadow = true;
    m.frustumCulled = false;
    const material = new T.MeshLambertMaterial({
      vertexColors: true,
      side: T.DoubleSide,
    });
    // G01 soft toon ramp and light-masked rim. Use Three's transformed
    // skinned normal in view space and the host sun (also the night key).
    const direction = { value: new T.Vector3() };
    const strength = { value: 0 };
    material.onBeforeRender = () => {
      direction.value.subVectors(sun.position, sun.target.position).normalize();
      strength.value = clamp(sun.intensity * 0.54);
    };
    material.customProgramCacheKey = () => "liora-g01-1";
    material.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, {
        keyDirection: direction,
        keyStrength: strength,
      });
      s.fragmentShader =
        `uniform vec3 keyDirection;
        uniform float keyStrength;
        ` +
        s.fragmentShader.replace(
          "#include <opaque_fragment>",
          `
        float nl = dot(normal, normalize(mat3(viewMatrix) * keyDirection));
        float lit = smoothstep(-.18, .02, nl);
        float mid = smoothstep(.36, .52, nl);
        vec3 base = diffuseColor.rgb;
        vec3 cel = mix(base * vec3(.43,.48,.68), base, .62*lit+.38*mid);
        cel += (.05 + base) * lit * (1.-mid) * vec3(.14,.051,.032);
        cel *= mix(vec3(.37,.47,.81),vec3(1.),keyStrength);
        outgoingLight = mix(outgoingLight, cel, .49);
        float fresnel = pow(1. - saturate(abs(dot(normal,normalize(vViewPosition)))),3.);
        float rim = .35 + .65 * smoothstep(-.2,.4,nl);
        outgoingLight += vec3(.32,.76,1.) * fresnel * rim * (.18+.38*keyStrength);
        #include <opaque_fragment>`,
        );
    };
    m.material = material;
    const line = new T.MeshBasicMaterial({ color: 0x393151, side: T.BackSide });
    line.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader.replace(
        "#include <begin_vertex>",
        "vec3 transformed = position + normal * .0032;",
      );
    };
    const outline = new T.SkinnedMesh(m.geometry, line);
    outline.layers.set(1);
    outline.bind(m.skeleton, m.bindMatrix);
    outline.frustumCulled = false;
    outline.castShadow = false;
    m.parent!.add(outline);
    this.mix = new T.AnimationMixer(file.scene);
    for (let c of file.animations)
      this.clips.set(c.name, this.mix.clipAction(c));
  }
  bone(n: string) {
    return this.actor.getObjectByName(n)!;
  }
  update(
    dt: number,
    t: number,
    action: string,
    speed: number,
    phys: Physics,
    landed: boolean,
    motion?: AnimationParams,
  ) {
    let a = this.clips.get(action)!;
    if (!a) throw Error(action);
    if (action !== this.state) {
      a.reset().play();
      if (
        [
          "jump",
          "hard",
          "land",
          "brake",
          "wind",
          "hit",
          "turn",
          "start",
          "frost",
          "heavy",
          "dodge",
          "recover",
        ].includes(action) ||
        action.startsWith("slash")
      ) {
        a.setLoop(T.LoopOnce, 1);
        a.clampWhenFinished = true;
      }
      if (this.last)
        this.last.crossFadeTo(
          a,
          action.startsWith("slash") ? 0.075 : 0.142,
          false,
        );
      this.last = a;
      this.state = action;
      this.locks.clear();
    }
    let pace = (
      { walk: 2.1, run: 4.65, sprint: 8.7 } as Record<string, number>
    )[action];
    a.timeScale = pace ? clamp(speed / pace, 0.64, 1.39) : 1;
    // C02 advances stroke phase on the fixed step. Sample the existing GLB clip.
    if (action === "swim" && motion?.mode === "swim") {
      a.timeScale = 0;
      a.time = motion.strokePhase * a.getClip().duration;
    }
    this.mix.update(dt);
    this.bone("eyes").scale.y =
      0.04 + 0.96 * clamp(Math.abs((t % 3.84) - 2.19) * 12);
    this.bone("blade").scale.setScalar(
      /slash|charge|heavy|plunge/.test(action) ? 1 : 0.0001,
    );
    const fly = ["glide", "flight", "frost"].includes(action);
    this.spread = damp(this.spread, fly ? 1 : 0.0001, 27, dt);
    const travel =
      fly && (motion?.mode === "fly" || motion?.mode === "glide")
        ? motion
        : undefined;
    this.wingMode = !fly
      ? "folded"
      : action === "glide"
        ? "glide"
        : action === "frost" || speed < 2
          ? "hover"
          : travel && travel.effort < 0.15
            ? "brake"
            : "flap";
    const [wing] = this.wings.update(
      this.wingMode,
      travel?.airspeed ?? speed,
      dt,
    );
    // Tilt only the visual rig. Capsule, yaw and camera remain host-owned.
    this.actor.rotation.z = damp(
      this.actor.rotation.z,
      -(travel?.bank ?? 0) * 0.76,
      9,
      dt,
    );
    this.actor.rotation.x = damp(
      this.actor.rotation.x,
      clamp(travel?.pitch ?? 0, -0.6, 0.6) * 0.52,
      8,
      dt,
    );
    let target = speed * 0.048 + 0.054 * sin(t * 2.8);
    for (let i = 0; i < 4; i++) {
      this.impulse +=
        ((target - this.inertia) * 95 - this.impulse * 12) * dt * 0.25;
      this.inertia += this.impulse * dt * 0.25;
    }
    this.bone("mane").rotation.set(-this.inertia * 0.58, 0, 0.052 * sin(t * 2));
    this.bone("tips").rotation.set(
      -this.inertia * 0.54 + 0.09 * sin(t * 2.5),
      0,
      0.081 * sin(t * 2 - 0.36),
    );
    this.bone("tail").rotation.set(
      -this.inertia * 0.36,
      0.42 * sin(t * 2.23),
      0.082 * cos(t * 2.1),
    );
    this.bone("fin").rotation.z = 0.24 * sin(t * 2.23 - 0.83);
    this.bone("hem").rotation.set(
      -this.inertia * 0.65,
      0.07 * sin(t * 4),
      0.038 * cos(t * 4),
    );
    for (let s of [-1, 1]) {
      const root = this.bone("wing" + s);
      root.scale.setScalar(this.spread);
      // Replace the baked sinusoid rather than adding two flap cycles.
      if (fly && action !== "frost")
        root.rotation.set(
          0,
          s * (0.18 + wing.sweep + 0.22 * wing.fold),
          s * (0.12 + wing.flap * 0.73 + (travel?.stall ?? 0) * 0.2),
        );

      this.bone("ribbon" + s).rotation.set(
        -this.inertia * 1.45 + 0.14 * cos(t * 3 + s),
        0,
        0.092 * sin(t * 3 + s),
      );
    }
    const ground = landed && (!!pace || action === "idle");
    let targets = [];
    let lowest = 0;
    for (const s of [-1, 1]) {
      const foot = this.bone("foot" + s);
      if (!ground) {
        this.locks.delete(s);
        continue;
      }
      const at = foot.getWorldPosition(new V()),
        phase = a.time / a.getClip().duration;
      const stance = !pace || s * cos(phase * Math.PI * 2) < -0.04;
      if (!stance) {
        this.locks.delete(s);
        continue;
      }
      if (!this.locks.has(s) || this.locks.get(s)!.distanceTo(at) > 0.52)
        this.locks.set(s, at.clone());
      const point = this.locks.get(s)!.clone();
      point.y = phys.surface(point.x, this.root.position.y, point.z) + 0.104;
      lowest = Math.min(
        lowest,
        clamp(point.y - this.root.position.y - 0.106, -0.145, 0),
      );
      targets.push({ s, point, foot });
    }
    this.pelvis = damp(this.pelvis, lowest, 16, dt);
    this.actor.position.y = this.pelvis;
    for (const { s, point, foot } of targets) {
      let thigh = this.bone("thigh" + s),
        calf = this.bone("calf" + s);
      const v = point
        .clone()
        .sub(thigh.getWorldPosition(new V()))
        .applyAxisAngle(new V(0, 1, 0), -this.root.rotation.y);
      let d = clamp(Math.hypot(v.y, v.z), 0.48, 0.837);
      const knee = Math.acos(
        clamp((d * d - 0.431 ** 2 - 0.405 ** 2) / (0.862 * 0.405), -1, 1),
      );
      const angle =
        Math.atan2(-v.z, -v.y) + Math.asin((0.405 * Math.sin(knee)) / d);
      const f = pace ? 0.76 : 0.96;
      thigh.rotation.x += f * (angle - 0.074 - thigh.rotation.x);
      calf.rotation.x += f * (-knee + 0.15 - calf.rotation.x);
      const h = phys.surface(
        point.x - 0.16 * sin(this.root.rotation.y),
        point.y - 0.1,
        point.z - 0.16 * cos(this.root.rotation.y),
      );
      foot.rotation.x =
        clamp(Math.atan((h - point.y + 0.104) / 0.16), -0.59, 0.59) -
        thigh.rotation.x -
        calf.rotation.x;
    }
  }
}
