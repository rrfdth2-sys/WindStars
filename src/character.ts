import { ClimbPose } from "./animation/climb";
import { PowerGrip } from "./animation/powerGrip";
import { spiralPose } from "./animation/spiral";
import { Expression, expressionPaint } from "./animation/expression";
import { blinkClosure, eyelids } from "./animation/blink";
import { TailPose } from "./animation/tail";
import { ActionPose } from "./animation/actions";
import { graspAxis, SwordMount } from "./animation/sword";
import { WaterPose } from "./animation/water";
import { MotionSample } from "./animation/motion";
import { Pose, ease, sides } from "./animation/pose";
import { fitKnee } from "./animation/knee.mjs";
import { GroundPose } from "./animation/ground";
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
  private pose: Pose;
  private tail: TailPose;
  private kneePairs: [T.Object3D, T.Object3D][] = [];
  fitKnees() {
    for (const [helper, calf] of this.kneePairs)
      fitKnee(helper, calf.position, calf.rotation.x);
  }
  private attacks = new ActionPose();
  private powerGrip = new PowerGrip();
  private mount = new SwordMount();
  private pin = new V();
  private gripPoint = new V();
  private fingers?: T.Object3D[];
  private grip: {
    left:boolean;
    joint: T.Object3D;
    rest: T.Vector3;
    closed: T.Vector3;
    rotation: T.Quaternion;
  }[] = [];
  private neutral = new T.Quaternion();
  private water = new WaterPose();
  private ground = new GroundPose();
  private wall = new ClimbPose();
  private sample?: MotionSample;
  poseState = "idle";
  spread = 0;
  private flare = 0;
  readonly expression = new Expression();
  private readonly eyelid = { value: 0 };
  get eyeOpening() {
    return 1 - this.eyelid.value;
  }
  // The inspector samples the same expression as the running game.
  sampleBlink(time: number) {
    this.eyelid.value = blinkClosure(time);
  }
  private airPitch = 0;
  private airBank = 0;
  private wings = new WingRig(1); // Liora has one articulated root per wing.
  wingMode: WingMode = "folded";
  inertia = 0;
  impulse = 0;

  constructor(scene: T.Scene, file: GLTF, sun: T.DirectionalLight) {
    this.actor = file.scene;
    this.pose = new Pose(this.actor);
    for (const s of sides) {
      const helper = this.actor.getObjectByName("flex" + s);
      if (helper) this.kneePairs.push([helper, this.bone("calf" + s)]);
    }
    this.tail = new TailPose(this.pose);
    this.root.add(this.actor);
    scene.add(this.root);
    this.root.layers.set(1);
    const m = file.scene.getObjectByName("Liora") as T.SkinnedMesh;
    for(const s of sides)this.bone("hand"+s).traverse((joint) => {
      const { gripRotation, gripOffset } = joint.userData;
      if (!gripRotation) return;
      this.grip.push({
        left:s<0,
        joint,
        rest: joint.position.clone(),
        closed: gripOffset
          ? new V().fromArray(gripOffset)
          : joint.position.clone(),
        rotation: new T.Quaternion().fromArray(gripRotation).normalize(),
      });
    });
    // Compatibility with the first inspection build's shared glove.
    if (file.scene.getObjectByName("curl1"))
      this.fingers = [1, 2, 3].map((i) => this.pose.get("curl" + i));
    m.layers.set(1);
    m.castShadow = true;
    m.frustumCulled = false;
    const atlas = (m.material as T.MeshStandardMaterial).map;
    const material = new T.MeshLambertMaterial({
      map: atlas,
      alphaTest: atlas ? 0.46 : 0,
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
    material.customProgramCacheKey = () =>
      atlas ? "liyue-wing-6" : "liora-g01-1";
    material.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, {
        keyDirection: direction,
        keyStrength: strength,
        mood: { value: this.expression.mood },
        gaze: { value: this.expression.gaze },
        lidClosure: this.eyelid,
      });
      s.fragmentShader =
        `uniform vec3 keyDirection;
        uniform float keyStrength;
        uniform vec4 mood;
        uniform vec4 gaze;
        uniform float lidClosure;
        ` +
        s.fragmentShader
          .replace(
            "#include <map_fragment>",
            "#include <map_fragment>\n" + eyelids + expressionPaint,
          )
          .replace(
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
        #ifdef USE_MAP
          // Atlas bands separate porcelain skin, silk and hair shading
          // while keeping the existing skin draw and sun direction.
          float face = 1. - smoothstep(.02, .045,abs(vMapUv.y-.32));
          float strand = 1. - smoothstep(.02,.045,abs(vMapUv.y-.45));
          float fringe = 1. - smoothstep(.015,.026,abs(vMapUv.y-.51));
          vec3 soft = base * mix(vec3(.72,.75,.89),vec3(1.02),.56+.44*lit);
          soft *= mix(vec3(.45,.56,.84),vec3(1.),keyStrength);
          // Hair sweeps reserve a narrow white strip for longitudinal
          // strands. Fade subpixel detail before it can shimmer at distance.
          float fiber = (vMapUv.x-.059)*24.;
          float arc = (vMapUv.y-.441)*55.56;
          float band = fiber*41.+3.*sin(arc*8.+fiber*4.);
          float fine = (1.-smoothstep(.65,3.,fwidth(band)))*strand;
          float stroke = sin(band)+.5*cos(1.7*band+.7);
          soft *= 1.+fine*.042*stroke;
          soft += vec3(.13,.12,.17)*fine*smoothstep(.7,.98,cos(arc*11.+.6*fiber))*max(0.,stroke)*keyStrength;
          // Limit specular spill on facial planes, especially the nose at grazing angles.
          vec3 skinTone = base * mix(vec3(.88,.83,.86),vec3(1.015),smoothstep(-.5,.35,nl));
          skinTone *= mix(vec3(.45,.56,.84),vec3(1.),keyStrength);
          // The fringe uses a continuous height band across the fans.
          // Break the glint up along the grain and filter it at distance.
          float lockRow = (vMapUv.y-.501)*55.56;
          float glint = lockRow-.395+.015*cos(fiber*9.)+.012*sin(fiber*21.);
          float comb = fiber*37.+1.8*sin(lockRow*7.+fiber*4.);
          float detail = 1.-smoothstep(.65,3.,fwidth(comb));
          float crest = 1.-smoothstep(.014,.046,abs(glint));
          float shine = .14*crest*(.78+detail*.22*cos(comb));
          vec3 satin = base*mix(vec3(.79,.78,.90),vec3(1.),smoothstep(-.5,.55,nl));
          satin += keyStrength*(shine + detail*.024*(sin(comb)+.6*sin(1.72*comb)));
          satin *= mix(vec3(.45,.56,.84),vec3(1.),keyStrength);
          outgoingLight=mix(outgoingLight,soft,.81*strand);
          outgoingLight=mix(outgoingLight,satin,.96*fringe);
          outgoingLight=mix(outgoingLight,skinTone,.95*face);
          // The wing UV strip is white. Its width encodes how much light
          // reaches each quill through the vane, even on the shaded side.
          if(abs(vMapUv.y-.64)<.018 && vMapUv.x<.11) {
            float light = saturate((vMapUv.x-.05)*25.);
            vec3 silk = base * mix(vec3(.33,.50,.78),vec3(.97,1.,1.),.34+.66*keyStrength);
            outgoingLight = mix(outgoingLight,silk,.32+.36*light);
            outgoingLight += light*light * vec3(.026,.139,.19)*(.72+.28*rim);
          }
          if(vMapUv.x>.15)outgoingLight=base*mix(vec3(.54,.64,.9),vec3(1.),keyStrength);
        #endif
        #include <opaque_fragment>`,
          );
    };
    m.material = material;
    const line = new T.MeshBasicMaterial({ color: 0x514662, side: T.BackSide });
    line.onBeforeCompile = (s) => {
      if (atlas) {
        s.vertexShader =
          "varying float eyePatch;\n" +
          s.vertexShader.replace(
            "#include <uv_vertex>",
            "#include <uv_vertex>\n eyePatch=uv.x;",
          );
        s.fragmentShader =
          "varying float eyePatch;\n" +
          s.fragmentShader.replace(
            "void main() {",
            "void main() { if(eyePatch>.11) discard;",
          );
      }
      s.vertexShader = s.vertexShader.replace(
        "#include <begin_vertex>",
        atlas
          ? "float radius = (uv.y>.42 && uv.y<.54 && uv.x<.11) ? .00054 : .00104; vec3 transformed = position + normal * radius;"
          : "vec3 transformed = position + normal * .00104;",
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
    return this.pose.get(n);
  }
  update(
    dt: number,
    t: number,
    action: string,
    speed: number,
    phys: Physics,
    landed: boolean,
    motion: AnimationParams | undefined,
    sample: MotionSample,
    alpha: number,
  ) {
    this.pose.restore();
    if (this.sample !== sample) {
      this.sample = sample;
      this.expression.reset();
      this.wings = new WingRig(1);
      this.flare =
        this.spread =
        this.airPitch =
        this.airBank =
        this.inertia =
        this.impulse =
          0;
      this.water = new WaterPose();
      this.attacks = new ActionPose();
      this.powerGrip = new PowerGrip();
      this.ground = new GroundPose();
      this.wall = new ClimbPose();
      this.tail = new TailPose(this.pose);
      this.mix.stopAllAction();
      this.state = "";
      this.last = undefined;
      this.actor.rotation.set(0, 0, 0);
      this.actor.position.setScalar(0);
    }
    this.poseState = action;
    let a = this.clips.get(
      action === "lunge" || action === "thrust" ? "heavy" :
      action === "riser" || action === "chase" || action === "returnCut" || action === "wheelCut" ? "air" : action === "plungePrep"
        ? "air"
        : action === "plungeLand"
          ? "hard"
          : action,
    )!;
    if (!a) throw Error(action);
    if (action !== this.state) {
      const startWeight = this.last ? (a.isScheduled() ? a.weight : 0) : 1;
      a.reset().setEffectiveWeight(startWeight).play();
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
          "lunge",
          "thrust",
          "plunge",
          "plungePrep",
          "plungeLand",
          "dodge",
          "recover",
        ].includes(action) ||
        action.startsWith("slash")
      ) {
        a.setLoop(T.LoopOnce, 1);
        a.clampWhenFinished = true;
      }
      this.last = a;
      this.state = action;
    }
    // Repeated transitions can interrupt one another. Keep a normalized
    // blend across all active samples instead of restarting a pair of fades.
    const k = 1 - Math.exp(-(action.startsWith("slash") ? 36 : 21) * dt);
    for (const [name, clip] of this.clips) {
      if (clip !== a && !clip.isScheduled()) continue;
      const weight = T.MathUtils.lerp(clip.weight, Number(clip === a), k);
      if (clip !== a && weight < 0.001) {
        clip.stop();
        continue;
      }
      clip.setEffectiveWeight(weight);
      if (name === "climb") {
        clip.timeScale = 0;
        clip.time = sample.climbPhase * clip.getClip().duration;
      }
      if (/^(walk|run|sprint)$/.test(name)) {
        clip.timeScale = 0;
        clip.time = sample.phase * clip.getClip().duration;
      }
    }
    // C02 advances stroke phase on the fixed step. Sample the existing GLB clip.
    if (action === "swim" && motion?.mode === "swim") {
      a.timeScale = 0;
      a.time = motion.strokePhase * a.getClip().duration;
    }
    this.mix.update(dt);
    this.pose.sample();
    this.sampleBlink(t);
    this.expression.update(
      dt,
      action,
      sample.turn,
      sample.speed,
      sample.vertical,
    );
    const fly = ["glide", "flight", "frost"].includes(action);
    this.spread = damp(this.spread, fly ? 1 : 0.0001, fly ? 14 : 10, dt);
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
    const vy = travel?.verticalSpeed ?? sample.vertical;
    const [wing] = this.wings.update(
      this.wingMode,
      travel?.airspeed ?? speed,
      dt,
      vy,
      sample.acceleration,
    );
    const flying = fly && action !== "frost";
    const forward = ease(speed / 13);
    const launch = action === "flight" ? 1 - ease(sample.age / 0.32) : 0;
    const braking = this.wingMode === "brake" ? 1 : 0;
    const descending = flying && vy < -0.55;
    const range = clamp(-vy * 0.27, 1.4, 4.8);
    const clearance = descending
      ? phys.ray(this.root.position, new V(0, -1, 0), range)
      : range;
    this.flare = damp(this.flare, 1 - ease(clearance / range), 14, dt);
    const pitch = travel?.pitch ?? Math.atan2(vy, Math.max(speed, 1));
    const bank = clamp(
      -(travel?.bank ?? 0) * 0.76 + sample.turn * 0.087,
      -0.71,
      0.71,
    );
    this.airBank = damp(this.airBank, flying ? bank : 0, 9, dt);
    const inclination = clamp(
      -0.16 -
        0.77 * forward +
        pitch * 0.67 -
        sample.acceleration * 0.006 +
        0.24 * braking,
      -1.64,
      0.16,
    );
    // Carry the glide angle into the forward roll instead of bobbing upright.
    if (!sample.spiral.active || sample.age >= .235) this.airPitch = damp(
      this.airPitch,
      flying ? inclination * (1 - 0.88 * this.flare) : 0,
      10,
      dt,
    );
    this.actor.rotation.set(this.airPitch, 0, this.airBank, "ZXY");
    if (flying) {
      this.poseState =
        this.flare > 0.22
          ? "approach"
          : launch > 0.05
            ? "takeoff"
            : vy < -5
              ? "dive"
              : vy > 3
                ? "pull-up"
                : braking
                  ? "air-brake"
                  : action;
      const body = this.pose;
      const tuck = 0.57 * launch + 0.48 * this.flare;
      body.get("pelvis").position.y -= launch * 0.105;
      body.rotate(
        "chest",
        1,
        -0.14 - 0.16 * launch + 0.13 * this.flare,
        0.08 * bank,
      );
      body.rotate(
        "head",
        1,
        clamp(-this.airPitch * 0.56, 0.02, 0.72),
        0.27 * bank,
        -0.42 * bank,
      );
      for (const s of sides) {
        body.rotate(
          "arm" + s,
          1,
          -0.23 - 0.38 * forward + 0.21 * braking,
          0,
          s * (0.52 + 0.64 * Number(action === "glide") + 0.45 * this.flare),
        );
        body.rotate("fore" + s, 1, 0.31 + 0.36 * launch);
        body.rotate(
          "thigh" + s,
          1,
          tuck + 0.08 + s * (0.11 + 0.18 * launch),
          0,
          s * 0.09,
        );
        body.rotate("calf" + s, 1, -0.26 - tuck * 1.28 - 0.12 * s);
        body.rotate("foot" + s, 1, -0.61 + 0.65 * this.flare);
      }
    }
    const water = this.water;
    water.update(dt, sample, motion, action);
    if (water.state && (action === "swim" || landed || water.state === "shore"))
      this.poseState = water.state;
    this.actor.rotation.x = T.MathUtils.lerp(
      this.actor.rotation.x,
      water.pitch,
      water.weight,
    );
    this.actor.rotation.z = T.MathUtils.lerp(
      this.actor.rotation.z,
      water.roll,
      water.weight,
    );
    const dive = sample.spiral;
    if (dive.active) {
      const w = dive.invert;
      this.actor.rotation.set(
        T.MathUtils.lerp(!dive.planted && sample.age < .235 ? this.airPitch : 0, -Math.PI, w),
        dive.turns * 2 * Math.PI,
        this.airBank * (1 - w),
        "YXZ",
      );
      this.poseState = dive.planted ? "swordPlant" : w > .99 ? "swordSpiral" : "swordFlip";
    }
    const pivot = new V(0, 0.94, 0).applyQuaternion(this.actor.quaternion);
    this.actor.position
      .set(0, T.MathUtils.lerp(0.94, water.height, water.weight), 0)
      .sub(pivot);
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
    this.attacks.update(sample, action, dt, this.root, phys);
    this.ground.apply(
      this.pose,
      this.root,
      phys,
      sample,
      action,
      landed,
      dt,
      alpha,
      this.attacks,
    );
    if (sample.crest > 0.05 && (action !== "climb" || sample.age >= .067))
      this.poseState = "mantle";
    if (
      sample.lift > 0.05 &&
      landed &&
      /^(start|run|walk|sprint)$/.test(action)
    )
      this.poseState = "step-over";
    this.attacks.apply(this.pose);
    spiralPose(this.pose, dive);
    water.apply(this.pose);
    this.powerGrip.apply(this.pose,action,sample,this.attacks.clearance);
    // Artist-authored local rotations keep all finger segment lengths fixed.
    // The thumb opposes the index last. The blade socket stays on the wrist.
    for (const { joint, rest, closed, rotation, left } of this.grip) {
      const amount = left?this.powerGrip.weight:T.MathUtils.smoothstep(
        sample.draw,
        joint.name.startsWith("thumb") ? 0.16 : 0.1,
        0.25,
      );
      joint.quaternion.slerpQuaternions(this.neutral, rotation, amount);
      joint.position.lerpVectors(rest, closed, amount);
    }
    if (this.fingers) {
      // Close on contact with the handle, relax as it returns to the hip.
      const open = 1 - T.MathUtils.smoothstep(sample.draw, 0.35, 0.89);
      for (const joint of this.fingers)
        joint.quaternion.setFromAxisAngle(graspAxis, -0.77 * open);
    }
    this.wall.apply(this.pose, this.root, sample, action, phys, landed);
    this.fitKnees();
    this.mount.apply(this.pose, sample, phys,this.powerGrip);
    if(dive.planted){
      // Keep the contact fixed in world space while the body folds over the
      // grip. Only the visual pose pivots. The host still moves the capsule.
      this.bone("blade").localToWorld(this.gripPoint.set(0,landed?0:1.085,0));
      this.root.worldToLocal(this.gripPoint);
      this.root.worldToLocal(this.pin.copy(dive.point));
      this.pin.y-=dive.depth;
      this.pin.sub(this.gripPoint);
      if(landed)this.pin.y=0;
      this.actor.position.addScaledVector(this.pin,1-dive.release);
    }
    this.tail.apply(this.pose, sample, phys, t, dt, water.weight, flying, this.ground);
  }
}
