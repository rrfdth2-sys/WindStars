import { MathUtils, Vector3, type Group } from "three";
import type { Physics } from "../physics";
import type { AnimationParams } from "../traversal";
import type { MotionSample } from "./motion";
import { ease, sides, type Pose } from "./pose";
import { WingRig, type WingMode } from "./wings";

const { clamp, damp, lerp } = MathUtils;
const down = new Vector3(0, -1, 0);
const spars = ["wing", "wingElbow", "wingWrist", "wingTip"];
// Incidence, dihedral, fan angle and extra sweep at full tuck. All local
// angles, in radians, from shoulder to tip in the existing chest frame.
const shape = [
  [0, 0.134, 0.064, 0],
  [-0.038, 0.028, -0.034, 0.31],
  [-0.034, -0.113, -0.018, 0.41],
  [-0.032, 0.077, 0.06, 0.17],
];

export class FlightPose {
  readonly rig = new WingRig(4);
  mode: WingMode = "folded";
  pitch = 0;
  bank = 0;
  spread = 0;
  weight = 0;
  stream = 0;
  release = 0;
  private flare = 0;
  private rise = 0;
  private dive = 0;
  private brake = 0;
  private glide = 0;
  private drive = 0;
  private inertial = 0;
  private touchTime = 0;
  private impact = 0;
  private tuck = 0;
  private lastVertical = 0;
  private readonly origin = new Vector3();
  private readonly probe = new Vector3();
  private readonly space = [0, 0, 0];

  // Reuse the tail's collision query and its sensor/capsule exclusions.
  // Close the nearer spar immediately, reopen gradually past an edge.
  private room(root: Group, phys: Physics, dt: number) {
    this.origin.copy(root.position);
    this.origin.y += 1.29;
    for (let i = 0; i < 3; i++) {
      const top = i === 1,
        radius = top ? 0.13 : 0.19;
      this.probe
        .set((i - 1) * 2.53, top ? 2.41 : 0, 0)
        .applyQuaternion(root.quaternion);
      const hit = phys.tailSweep(this.origin, this.probe, radius);
      const gap = hit ? hit.time_of_impact * this.probe.length() + radius : 3;
      // Span projected on the wall normal shortens as cos(fold). Reserve
      // room for the shoulder and the thickness of the enamel spar.
      const blocked = top
        ? 1 - MathUtils.smoothstep(gap, 0.35, 2.23)
        : Math.acos(clamp((gap - 0.235) / 2.42, 0, 1)) / (Math.PI / 2);
      this.space[i] = Math.max(blocked, damp(this.space[i], blocked, 8, dt));
    }
  }

  // Sample only the committed traversal. The floor probe anticipates the
  // flare without supplying any velocity, translation or contact state.
  apply(
    body: Pose,
    root: Group,
    phys: Physics,
    m: MotionSample,
    travel: AnimationParams | undefined,
    action: string,
    speed: number,
    grounded: boolean,
    dt: number,
    t: number,
  ) {
    const gliding = action === "glide";
    const flying = gliding || action === "flight";
    const open = flying || action === "frost";
    const air =
      flying && (travel?.mode === "fly" || travel?.mode === "glide")
        ? travel
        : undefined;
    const vy = air?.verticalSpeed ?? m.vertical;
    const airSpeed = air?.airspeed ?? speed;
    const path = air?.pitch ?? Math.atan2(vy, Math.max(1, speed));
    this.mode = !open
      ? "folded"
      : gliding
        ? "glide"
        : !flying || speed < 2
          ? "hover"
          : air && air.effort < 0.15
            ? "brake"
            : "flap";
    const braking = this.mode === "brake";
    if (!open && this.spread < 0.00018 && this.weight < 0.0001) {
      // While on foot the same skin and animation mixer remain loaded.
      // Pay no wing collision or per-spar pose cost once retracted.
      if (this.spread !== 0.0001)
        for (const s of sides) body.get("wing" + s).scale.setScalar(0.0001);
      this.spread = 0.0001;
      this.weight =
        this.stream =
        this.pitch =
        this.bank =
        this.release =
        this.tuck =
          0;
      return action;
    }
    const fullDive = ease((-vy - 2) / 12);
    const range = clamp(-vy * 0.43, 1.7, 8);
    const settle = clamp(-vy * 0.135, 0.26, range * 0.57);
    const gap =
      flying && vy < -0.4 ? phys.ray(root.position, down, range) : range;
    const flare = flying
      ? grounded
        ? 1
        : 1 - ease((gap - settle) / (range - settle))
      : 0;
    if (flying && grounded) {
      if (!this.touchTime) this.impact = ease((-this.lastVertical - 1) / 12);
      this.touchTime += dt;
    } else this.touchTime = 0;
    this.lastVertical = vy;
    const compress =
      this.impact *
      ease(this.touchTime / 0.119) *
      (1 - ease((this.touchTime - 0.119) / 0.35));
    this.flare = damp(this.flare, flare, flare > this.flare ? 20 : 9, dt);
    this.weight = damp(this.weight, Number(flying), flying ? 18 : 14, dt);
    this.drive = damp(
      this.drive,
      flying ? ease((speed - 0.65) / 14.4) : 0,
      11,
      dt,
    );
    this.glide = damp(this.glide, Number(gliding), 12, dt);
    this.dive = damp(this.dive, flying ? fullDive : 0, 11, dt);
    this.rise = damp(this.rise, flying ? ease((vy - 0.5) / 9) : 0, 10, dt);
    this.brake = damp(this.brake, Number(braking), 10, dt);
    this.inertial = damp(
      this.inertial,
      flying ? clamp(m.acceleration / 30, -1, 1) : 0,
      8,
      dt,
    );
    this.spread = damp(this.spread, open ? 1 : 0.0001, open ? 12 : 11, dt);
    if (open || this.spread > 0.04) this.room(root, phys, dt);
    else this.space.fill(0);
    // Unwind over the fold. A sword plunge, a ride or physical contact
    // must never wait for a visual transition to complete.
    this.release =
      !grounded &&
      (action === "air" || action === "fall") &&
      this.spread > 0.001
        ? this.spread
        : 0;
    const forward = this.drive,
      rise = this.rise,
      brake = this.brake,
      glide = this.glide;
    const approach = this.flare;
    const dive = this.dive * (1 - approach);
    const launch = action === "flight" ? 1 - ease(m.age / 0.49) : 0;
    const load = action === "flight" ? 1 - ease(m.age / 0.17) : 0;
    const turn = clamp(
      m.turn * 0.16 - (air?.bank ?? 0) * (gliding ? 0.82 : 0.51),
      -0.81,
      0.81,
    );
    // A full bank would put the uphill tip through a low lintel even
    // with the stroke flattened. Limit the visible roll immediately on
    // entry, then allow it to recover with the existing clearance probe.
    const rollLimit = 0.81 - 0.76 * this.space[1];
    this.bank = clamp(
      damp(
        this.bank,
        flying ? clamp(turn, -rollLimit, rollLimit) * (1 - 0.83 * approach) : 0,
        9 - 7 * this.release,
        dt,
      ),
      -rollLimit,
      rollLimit,
    );
    const bank = this.bank;
    const cruise =
      -0.214 -
      0.964 * forward -
      0.068 * glide -
      0.117 * this.inertial -
      0.16 * load +
      0.76 * forward * clamp(path, -0.45, 0.84) -
      rise * 0.11 +
      0.36 * brake;
    const line = -Math.PI / 2 + clamp(path, -1.18, 0) + 0.21;
    const target = lerp(lerp(cruise, line, this.dive), -0.064, approach);
    // The existing airborne attack owns its inversion. Preserve its
    // starting pitch throughout the first part of that forward roll.
    if (!m.spiral.active || m.age >= 0.235)
      this.pitch = damp(
        this.pitch,
        flying ? target : 0,
        approach > 0.1 ? 18 : 10 - 8.9 * this.release,
        dt,
      );
    this.stream = Math.max(forward, dive) * (1 - 0.85 * approach);

    // The rigid horn tips stand above the gameplay capsule. Fold the
    // trunk and lift the knees as the ceiling closes in. A horizontal
    // flyer already has clearance. Follow a closing gap without lag,
    // then ease out of the crouch to avoid bobbing below low beams.
    const overhead = ease((this.space[1] - 0.42) / 0.54);
    this.tuck = Math.max(overhead, damp(this.tuck, overhead, 6.5, dt));
    const tuck = this.tuck * (1 - ease((Math.abs(this.pitch) - 0.34) / 0.81));

    const angles = this.rig.update(
      this.mode,
      airSpeed,
      dt,
      flying ? vy : 0,
      m.acceleration,
      approach,
    );
    const pulse = this.rig.pressure,
      lift = this.rig.lift;
    const chest =
      -0.048 -
      0.211 * load +
      0.179 * forward +
      0.062 * rise +
      0.082 * brake +
      0.078 * approach -
      0.22 * compress -
      0.42 * tuck -
      0.046 * pulse;
    const stall = air?.stall ?? 0;
    // Keep the cambered surface readable from the chase camera. A loaded
    // wing changes its incidence relative to the torso, including in a dive.
    const incidence =
      clamp(
        -0.483 - 0.231 * forward - 0.12 * glide - this.pitch - chest,
        -0.37,
        0.43,
      ) *
        (1 - dive) +
      0.076 * dive;
    for (const s of sides) {
      const wall = this.space[s + 1];
      const roof = this.space[1];
      const covered = Math.max(wall, roof);
      const inside = Math.max(0, -bank * s);
      const outside = Math.max(0, bank * s);
      for (let i = 0; i < spars.length; i++) {
        const joint = body.find(spars[i] + s);
        if (!joint) break; // Earlier cached rigs have only the shoulder.
        if (!i) joint.scale.setScalar(this.spread);
        const a = angles[i];
        const [twist, arch, fan, sweep] = shape[i];
        const flex =
          a.flap * (1 - 0.18 * inside + 0.083 * outside) * (1 - 0.94 * covered);
        const high =
          arch +
          flex * (0.76 + 0.19 * forward) +
          (i === 0 ? 0.095 * approach + 0.082 * stall : 0.034 * outside);
        const back = a.fold + a.sweep + dive * sweep + 0.066 * inside;
        const angle =
          fan -
          back +
          flex * (0.74 - 0.58 * forward) +
          (i === 0 ? 0.05 * approach : 0);
        // In a corner keep the lateral fold while pitching its leading
        // edge away from the soffit. A roof cannot release the wall tuck.
        const jointTwist =
          twist + (i === 0 ? incidence : 0) + a.twist * (1 - 0.78 * dive);
        joint.rotation.set(
          i
            ? jointTwist
            : lerp(jointTwist, -this.pitch - chest + 0.081, wall * roof),
          -s *
            lerp(
              high * (1 - 0.94 * roof),
              i === 0 ? 1.35 : i === 1 ? 0.23 : 0.035,
              wall,
            ),
          s *
            lerp(
              angle - (i === 0 ? 0.32 : 0.108) * wall,
              i === 0 ? -0.53 : 0.01,
              roof,
            ),
          "XYZ",
        );
      }
    }
    if (!flying) return action;

    // Lift the ribcage against the stroke, lead a turn with the eyes and
    // shoulders, then let the hips and boots catch up. Opposite leg leads
    // keep the free knee clear of the right hip's blade and scabbard.
    const idle = Math.sin(t * 2.2);
    const suspend = (1 - forward) * (1 - dive);
    const lead = 0.86 + 0.12 * idle;
    const hips = -0.096 * suspend + 0.111 * bank;
    const w = this.weight;
    const pelvis = body.get("pelvis");
    pelvis.position.y = lerp(
      pelvis.position.y,
      0.94 +
        0.021 * approach -
        0.141 * compress -
        0.135 * tuck +
        (-0.118 * load -
          0.038 * launch +
          0.037 * pulse -
          0.026 * lift +
          0.012 * idle * suspend) *
          (1 - approach),
      w,
    );
    body.rotate(
      "pelvis",
      w,
      -0.055 * brake,
      hips,
      0.047 * bank - 0.031 * suspend,
    );
    body.rotate(
      "chest",
      w,
      chest,
      0.178 * bank - hips * 0.87,
      0.069 * bank + 0.031 * suspend,
    );
    body.rotate(
      "head",
      w,
      clamp(
        -0.84 * (this.pitch + chest) +
          0.55 * path * forward -
          0.118 * launch -
          0.07 * approach,
        -0.21,
        0.84,
      ) -
        0.6 * tuck,
      0.294 * bank + 0.03 * idle * suspend,
      -0.54 * bank,
    );
    for (const s of sides) {
      const inner = -bank * s;
      const advancing = -s * lead;
      const trail = (1 - dive) * forward * (0.5 + 0.5 * advancing);
      const reach =
        0.46 +
        0.223 * forward +
        0.494 * glide +
        0.264 * brake -
        0.469 * dive +
        0.21 * approach +
        0.217 * launch +
        0.109 * lift -
        0.11 * inner;
      const aim =
        0.14 +
        0.345 * forward +
        0.192 * glide +
        0.194 * brake +
        0.156 * approach +
        0.084 * pulse +
        0.17 * inner +
        0.083 * advancing;
      body.rotate(
        "arm" + s,
        w,
        aim,
        s * (0.079 + 0.11 * glide - 0.059 * lift),
        s * clamp(reach, 0.13, 1.23),
      );
      body.rotate(
        "fore" + s,
        w,
        0.24 +
          0.32 * launch +
          0.108 * brake -
          0.095 * glide -
          0.093 * dive +
          0.081 * advancing +
          0.056 * lift,
        s * (0.06 + 0.08 * forward),
        s * (0.065 + 0.08 * inner),
      );
      body.rotate(
        "hand" + s,
        w,
        -0.095 - 0.07 * brake + 0.071 * lift,
        s * (0.25 + 0.24 * glide),
        s * (-0.086 + 0.092 * pulse),
      );
      const knee =
        (0.12 +
          0.354 * suspend +
          0.23 * brake +
          0.13 * rise +
          0.26 * launch +
          0.34 * load +
          (0.102 + 0.211 * suspend + 0.081 * launch) * advancing +
          trail * (0.17 + 0.04 * idle) +
          0.104 * inner +
          0.071 * pulse) *
        (1 - 0.86 * dive);
      const shin =
        (0.274 +
          0.404 * suspend +
          0.277 * brake +
          0.19 * rise +
          0.284 * launch +
          0.36 * load +
          (0.125 + 0.178 * suspend + 0.104 * launch) * advancing +
          trail * (0.21 + 0.04 * idle) +
          0.095 * inner +
          0.062 * lift) *
        (1 - 0.64 * dive);
      body.rotate(
        "thigh" + s,
        w,
        lerp(knee, 0.269 + 0.122 * advancing + 0.573 * compress, approach) +
          0.32 * tuck,
        s * (0.027 + 0.058 * suspend),
        s * (0.048 + 0.069 * glide + 0.065 * approach + 0.04 * inner),
      );
      body.rotate(
        "calf" + s,
        w,
        -clamp(
          lerp(shin, 0.39 + 0.115 * advancing + 1.088 * compress, approach) +
            0.68 * tuck,
          0.065,
          1.84,
        ),
      );
      body.rotate(
        "foot" + s,
        w,
        (-0.49 - 0.125 * forward + 0.061 * advancing - 0.035 * lift) *
          (1 - approach) +
          (0.168 + 0.475 * compress) * approach,
        s * 0.08,
        s * 0.047,
      );
    }
    return approach > 0.22
      ? "approach"
      : launch > 0.05
        ? "takeoff"
        : vy < -5
          ? "dive"
          : braking
            ? "air-brake"
            : vy > 3
              ? "pull-up"
              : this.mode === "hover"
                ? "hover"
                : action;
  }
}
