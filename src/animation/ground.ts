import type { ActionPose } from "./actions";
import { MathUtils, Vector3, Quaternion } from "three";
import type { Physics } from "../physics";
import { sin, cos, clamp, PI } from "../land";
import type { MotionSample } from "./motion";
import { ease, Pose, sides } from "./pose";

const up = new Vector3(0, 1, 0);
const forwardAxis = new Vector3(0, 0, 1);
const hinge = new Vector3(1, 0, 0);
export class GroundPose {
  private counter = new Quaternion();
  private alignment = new Quaternion();
  private pins = new Map<number, Vector3>();
  private support?: Physics["support"];
  private sink = 0;
  private travel = 0;
  private weight = 0;
  private offset = new Vector3();
  // TailPose consumes these after the same pose update. No separate clock.
  stride = 0;
  airborne = 0;
  compression = 0;
  private lastPose = new Map<string, Quaternion>();
  private previousHeight = 0;
  private inAir = false;

  // Carry the actual outgoing step across the takeoff and touchdown
  // boundaries. The mixer alone only knows its authored, fixed lead leg.
  private transition(rig: Pose, dt: number, air: boolean, landing: boolean, fold = 0) {
    const carry = air ? Math.exp(-dt * (23 - 18*fold)) : landing ? Math.exp(-dt * 35) : 0;
    if (!this.lastPose.size) {
      for (const part of [
        "pelvis",
        "chest",
        "head",
        "arm",
        "fore",
        "thigh",
        "calf",
        "foot",
      ]) {
        for (const name of ["pelvis", "chest", "head"].includes(part)
          ? [part]
          : [part + "1", part + "-1"])
          this.lastPose.set(name, rig.get(name).quaternion.clone());
      }
      this.previousHeight = rig.get("pelvis").position.y;
    }
    for (const [name, q] of this.lastPose) {
      // Once a foot touches, blending its solved angles back toward the
      // airborne pose can push the boot through the floor.
      if (carry && (!landing || /^(chest|head|arm|fore)/.test(name)))
        rig.orient(name, carry, q);
      q.copy(rig.get(name).quaternion);
    }
    const p = rig.get("pelvis").position;
    p.y = this.previousHeight = MathUtils.lerp(
      p.y,
      this.previousHeight,
      air ? carry : 0,
    );
    this.inAir = air;
  }

  apply(
    rig: Pose,
    root: import("three").Group,
    phys: Physics,
    m: MotionSample,
    action: string,
    grounded: boolean,
    dt: number,
    alpha: number,
    pose: ActionPose,
    fold = 0,
  ) {
    const ordinary = /^(idle|walk|run|sprint|start|turn|brake|land|hard)$/.test(
      action,
    );
    const active =
      (ordinary || /^(slash[1-4]|lunge|thrust|riser|heavy|charge|plungeLand)$/.test(action)) &&
      grounded;
    const combat = pose.weight > 0;
    const cutting = combat && (action.startsWith("slash") || action==="lunge" || action==="thrust" || action==="plungeLand");
    const steps = pose.steps;
    if (m.spiral.planted && grounded) {
      // Set the pelvis behind the planted point before the leg solve.
      steps.advance=MathUtils.lerp(-.16+.07*m.spiral.pull,steps.advance,m.spiral.release);
    }
    if (combat) rig.rotate("pelvis", 1, 0, pose.spin + pose.hip);
    const base = root.position,
      yaw = root.rotation.y + pose.spin;
    const deck = phys.support;
    if (deck !== this.support || !active) this.pins.clear();
    this.support = deck;
    // All current vehicles translate without deck rotation. Use the same
    // interpolation as Carrier.draw, including a vertical elevator journey.
    if (deck)
      this.offset.copy(deck.pos).addScaledVector(phys.supportDelta, alpha - 1);
    else this.offset.setScalar(0);
    if (this.inAir && active) {
      this.weight = 1;
      this.travel = ease(m.speed / 1.2);
    }
    this.weight = MathUtils.damp(this.weight, +active, 22, dt);
    this.travel = MathUtils.damp(
      this.travel,
      active ? ease(m.speed / 1.2) : 0,
      19,
      dt,
    );
    const w = active ? this.weight : 0;
    const pelvis = rig.get("pelvis"),
      speed = clamp(m.speed / 8.62);
    const phase = m.phase * PI * 2,
      move = this.travel;
    const hit = action === "hard" || action === "land";
    // Absorb the impact early, then unload more slowly. Use the existing
    // collision-confirmed landing timer, including hard falls on a deck.
    const hard = action === "hard";
    const peak = hard ? 0.155 : 0.105;
    const force = 0.4 + 0.6 * ease((m.impact - 2.8) / 7.2);
    const crouch = hit
      ? force *
        (0.16 + 0.84 * ease(m.age / peak)) *
        (1 - ease((m.age - peak) / ((hard ? 0.54 : 0.34) - peak)))
      : 0;
    const twist = action === "turn" ? sin(PI * clamp(m.age / 0.19)) : 0;
    const brake = action === "brake" ? sin(PI * clamp(m.age / 0.225)) : 0;
    const lean = clamp(
      0.21 * speed + 0.009 * m.acceleration + 0.26 * m.slope + 0.19 * m.lift,
      -0.26,
      0.49,
    );
    const bank = clamp(m.turn * 0.054 * speed, -0.24, 0.24);
    const dropping = action==="plungePrep" || action==="plunge";
    const aerialCut = action==="riser" || action==="chase" || action==="returnCut" || action==="wheelCut" || dropping;
    const air = !grounded && (aerialCut || /^(jump|air|fall)$/.test(action)) && !m.crest;
    const gait = ordinary && !combat && grounded;
    this.stride = gait ? move : 0;
    this.airborne = MathUtils.damp(this.airborne, +air, air ? 16 : 12, dt);
    this.compression = crouch;
    if (air) {
      // No synthetic hang or root motion. Follow measured launch velocity,
      // then reach for the surface only on the way down.
      const launch = action === "jump" ? 1 - ease(m.age / 0.19) : 0;
      // The controller already applied its impulse. Uncoil the pushing
      // leg first and fold the swinging leg beneath the body afterwards.
      const load = action === "jump" ? 1 - ease(m.age / 0.107) : 0;
      const ascent = ease((m.vertical + 1.5) / 7);
      const fall = ease(-m.vertical / 5.5);
      const height = fall ? base.y - phys.surface(base.x, base.y, base.z) : 1;
      const reach = fall * (1 - ease((height - 0.04) / 0.62));
      const float = ease((4.5 - m.vertical) / 8.8);
      const apex = 4 * float * (1 - float);
      const tuck = (1 - launch) * (1 - reach);
      const drive = ease(m.speed / 3);
      const lead = m.jumpLead * (0.34 + 0.66 * drive);
      pelvis.position.y = 0.935 - 0.036 * launch - 0.198 * load - 0.072 * reach;
      rig.rotate(
        "pelvis",
        1,
        0,
        (0.115 - 0.054 * float) * lead * tuck,
        -0.046 * lead * tuck,
      );
      rig.rotate(
        "chest",
        1,
        -0.09 -
          0.18 * launch -
          0.12 * drive * ascent -
          0.32 * load -
          0.24 * reach,
        (-0.23 + 0.09 * float) * lead * tuck,
        0.074 * lead * tuck,
      );
      rig.rotate(
        "head",
        1,
        0.08 + 0.1 * launch + 0.2 * load + 0.14 * reach - 0.13 * fall,
        0.08 * lead * tuck,
      );
      for (const s of sides) {
        const side = s * lead;
        const lift = 0.41 + 0.61 * side + 0.11 * apex - 0.26 * side * float;
        const fold =
          1.01 + 0.22 * side + 0.16 * ascent + 0.16 * apex - 0.19 * float;
        rig.rotate(
          "thigh" + s,
          1,
          (0.12 + 0.29 * side) * launch +
            0.61 * load +
            lift * tuck +
            (0.44 + 0.2 * side) * reach,
          0,
          s * (0.054 + 0.055 * fall),
        );
        rig.rotate(
          "calf" + s,
          1,
          -0.28 * launch -
            1.14 * load -
            fold * tuck -
            (0.67 - 0.09 * side) * reach,
        );
        rig.rotate(
          "foot" + s,
          1,
          -0.48 * launch +
            0.78 * load +
            (-0.26 + 0.17 * side - 0.14 * apex) * tuck +
            0.19 * reach,
        );
        rig.rotate(
          "arm" + s,
          1,
          -0.39 * launch -
            side * (0.88 - 0.45 * fall - 0.16 * float) -
            0.18 * reach,
          0,
          s * (0.24 + 0.4 * fall + (0.14 + 0.22 * apex) * tuck),
        );
        rig.rotate(
          "fore" + s,
          1,
          0.37 + (0.45 - 0.22 * side) * ascent + 0.14 * reach,
        );
      }
      if (aerialCut) {
        // Push off the rear foot, tuck the leading knee. Scissor through
        // the diagonal chase, then reach for the actual floor on descent.
        const rising = action==="riser";
        const wheel=action==="wheelCut";
        const drive = rising ? ease((m.age-.18)/.16) :
          (action==="returnCut"?-1:1)*(1-2*ease((m.age-.04)/.2));
        const weight = (1-reach) * (rising ? 1 : 1-ease((m.age-.32)/.14));
        // Rotate about the root, then tuck and split the legs in the
        // falling arc. The lower leg reaches ahead of the landing impact.
        rig.rotate("pelvis", pose.weight, 0, pose.hip+pose.spin,wheel?.27*pose.pivot:0);
        for(const s of sides){
          if(dropping){
            const fold=action==="plungePrep"?ease(m.age/.092)*(1-ease((m.age-.123)/.075)):0;
            rig.rotate("thigh"+s,1,.38+.67*fold+s*(.51+.13*fold),0,s*.17);
            rig.rotate("calf"+s,1,-.82-.74*fold-s*.22);
            rig.rotate("foot"+s,1,-.27+.29*s-.18*fold);
            continue;
          }
          const lead=s*drive;
          rig.rotate("thigh"+s,weight,.48+.73*lead+(wheel?.34*pose.pivot:0),0,s*(wheel?.26:.14));
          rig.rotate("calf"+s,weight,-1.02-.43*lead);
          rig.rotate("foot"+s,weight,-.4+.28*lead);
        }
      }
      this.transition(rig, dt, true, false, fold);
    } else if (action === "flight" || action === "glide") {
      // Store the actual wing pose without lagging the wing beat. The
      // first free-fall frame can then reuse the normal takeoff blend.
      this.transition(rig, dt, false, false);
      this.inAir = true;
    } else if (!active) {
      this.inAir = false;
      this.lastPose.clear();
    }
    if (!active) return;
    // At mid-stance a walk vaults over a straighter leg, while a run
    // compresses on support and rises between contacts.
    const run = ease((m.speed - 1.8) / 2.4);
    const support = phase - PI * m.contact;
    const weightShift = move * cos(support);
    const swingDrive = move * sin(support - 0.14);
    const hipTwist = gait ? -(0.077 + speed * 0.068) * swingDrive : 0;
    const roll = gait ? (-0.055 + run * 0.027) * weightShift : 0;
    // Lean through the whole trunk. The pelvis travels over the planted
    // foot and the upper spine flexes further as pace rises. Do not sink
    // the hips into a prolonged squat to lower the shoulders.
    const drive = gait
      ? run * move * (1 - 0.82 * brake) * (1 - 0.7 * crouch)
      : 0;
    const pitch = drive * (0.177 + 0.134 * speed);
    const torso = clamp(
      lean + drive * (0.36 + 0.066 * speed + 0.026 * cos(2 * support)),
      -0.26,
      0.72,
    );
    if (gait) {
      rig.rotate("pelvis", w, -pitch, hipTwist, roll);
      // Sit back over the heels as the chest folds forward. The planted
      // ankle would otherwise need more dorsiflexion than the boot allows.
      pelvis.position.z +=
        w * (0.119 * crouch - drive * (0.044 + 0.036 * speed));
    }
    const bounce =
      move *
      (gait
        ? MathUtils.lerp(-0.033, 0.035 + 0.009 * speed, run)
        : 0.02 + 0.036 * speed) *
      cos(2 * (support + 0.28 * drive));
    pelvis.position.x = MathUtils.lerp(
      pelvis.position.x,
      (gait ? 0.032 - 0.012 * run : 0.037) * weightShift +
        pose.shift * cos(pose.spin),
      w,
    );
    if (combat) pelvis.position.z -= pose.shift * sin(pose.spin);
    if (cutting) {
      pelvis.position.x -= steps.advance * sin(pose.spin);
      pelvis.position.z -= steps.advance * cos(pose.spin);
    }
    const forward = new Vector3(-sin(yaw), 0, -cos(yaw));
    const right = new Vector3(cos(yaw), 0, -sin(yaw));
    const floor = (p: Vector3) =>
      deck ? this.offset.y : phys.surface(p.x, base.y, p.z);
    let lowest = 0;
    // A receiving foot can roll onto the very end of the sole. The
    // rounded boot extends 104 + 78 mm from the ankle in the live rig.
    const toeReach = hit ? .182 : .158;
    const feet = sides.map((s) => {
      const u = (m.phase + (s < 0 ? 0.5 : 0)) % 1;
      const planted = u < m.contact || move < 0.09;
      const swing = clamp((u - m.contact) / (1 - m.contact));
      const reach = m.span * m.contact * 0.5;
      let along = planted ? reach - m.span * u : reach * (2 * ease(swing) - 1);
      // Pivot about the toe before release. In early flight the trailing
      // leg finishes its push behind the pelvis before the heel recovers.
      const push =
        drive *
        ease((u / m.contact - 0.43) / (0.61 + 0.14 * speed)) *
        (1 - ease(swing / 0.29));
      const step = s > 0 ? steps.right : steps.left;
      const rollOff = cutting ? step.roll : push * (0.52 + 0.13 * speed);
      const rise =
        toeReach * sin(rollOff) - rig.ankleHeight * (1 - cos(rollOff));
      const rollForward =
        toeReach * (1 - cos(rollOff)) + rig.ankleHeight * sin(rollOff);
      const followThrough = sin(PI * clamp(swing / 0.39));
      along -= drive * (0.038 + 0.122 * followThrough);
      const point = base
        .clone()
        .addScaledVector(
          right,
          rig.get("thigh" + s).position.x + s * (0.012 + 0.034 * brake),
        )
        .addScaledVector(forward, along * move);
      if (cutting) {
        // Bring the support ankle to the spin axis. Sweep the free foot
        // clear of the ground, then plant it before the strike.
        point.addScaledVector(forward, step.reach - along * move);
        point.addScaledVector(right, s * 0.064 * pose.weight);
        if (steps.pivot && s < 0) point.lerp(base, steps.pivot);
        if (s > 0) point.addScaledVector(right, steps.sweep);
      } else if (combat) {
        point.addScaledVector(forward, s * pose.step * 0.155);
        point.addScaledVector(right, s * 0.055 * pose.weight);
      }
      if (!planted || combat) this.pins.delete(s);
      else {
        let pin = this.pins.get(s);
        const local = point.clone().sub(this.offset);
        if (!pin || Math.hypot(pin.x - local.x, pin.z - local.z) > 0.18) {
          pin = local;
          this.pins.set(s, pin);
        }
        point.copy(pin).add(this.offset);
      }
      // Pin the toe in deck space. During roll the ankle itself moves.
      point.addScaledVector(forward, rollForward);
      const h = floor(point);
      // A ray past the edge of a bridge must not pull the pelvis off it.
      const valid = Math.abs(h - base.y) < 0.4;
      const ground = valid ? h : base.y;
      if (planted && valid) lowest = Math.min(lowest, ground - base.y + 0.014);
      const toe = floor(point.clone().addScaledVector(forward, 0.15));
      const slope =
        valid && Math.abs(toe - ground) < 0.14
          ? clamp(Math.atan((toe - ground) / 0.15), -0.4, 0.4)
          : 0;
      const arc = cutting ? 0 : sin(PI * swing);
      const lift =
        arc *
        move *
        ((gait ? 0.064 + 0.105 * run + 0.112 * speed : 0.115 + speed * 0.26) +
          0.19 * m.lift +
          0.1 * clamp(m.depth * 3)) *
        (1 + (gait ? 0.19 + 0.24 * run : 0.4) * cos(PI * swing)) *
        (1 - 0.41 * drive * (1 - ease(swing / 0.35)));
      const pivotLift = cutting ? step.lift : 0;
      const supportHeight = MathUtils.lerp(ground, base.y, arc * move);
      const sole = rig.ankleHeight / cos(slope * (1 - arc));
      point.y =
        supportHeight +
        sole +
        rise +
        lift +
        pivotLift +
        0.047 * Math.max(0, s * pose.step);
      return { s, point, slope, arc, swing, rollOff };
    });
    this.sink = MathUtils.damp(this.sink, clamp(lowest, -0.16, 0), 18, dt);
    pelvis.position.y = MathUtils.lerp(
      pelvis.position.y,
      0.925 +
        this.sink -
        (move * 0.037 - drive * 0.012) -
        bounce -
        0.342 * crouch -
        0.101 * brake -
        0.075 * twist -
        0.064 * m.lift -
        pose.sink,
      w,
    );
    // Smooth the pelvis before solving the legs, keeping the sole target
    // fixed on the actual terrain throughout compression.
    const receiving = this.inAir || (hit && m.age < 0.105);
    if (gait && receiving && this.lastPose.size)
      pelvis.position.y = MathUtils.damp(
        this.previousHeight,
        pelvis.position.y,
        35,
        dt,
      );
    rig.rotate(
      "chest",
      w,
      -(hit ? Math.max(0, torso) : torso) +
        pitch -
        0.72 * crouch -
        0.19 * brake +
        0.014 * sin(m.age * 3),
      (gait
        ? -hipTwist + (0.085 + 0.106 * speed) * swingDrive
        : 0.16 * move * cos(phase)) +
        m.turn * 0.038,
      bank - 0.08 * twist * Math.sign(m.turn) - 1.32 * roll,
    );
    rig.rotate(
      "head",
      w,
      torso * (0.52 + 0.23 * drive) + 0.39 * crouch,
      clamp(0.085 * m.turn, -0.38, 0.38) -
        (gait ? 0.073 * swingDrive : 0.08 * move * cos(phase)),
      -bank * 0.54,
    );
    for (const { s, point, slope, arc, swing, rollOff } of feet) {
      const counterSwing = s * swingDrive;
      const arm = gait
        ? (0.29 + speed * 0.56 + 0.126 * run) * counterSwing + drive * 0.166
        : -s * move * (0.32 + 0.63 * speed) * cos(phase - 0.21);
      const follow = s * move * sin(support - 0.53);
      rig.rotate(
        "arm" + s,
        w,
        arm - 0.46 * brake - 0.48 * crouch,
        0.06 * s,
        // Leave room for the hip socket beside the relaxed right hand.
        s *
          ((s === 1 ? 0.227 : 0.15) +
            0.26 * brake +
            0.33 * crouch +
            0.23 * m.lift),
      );
      rig.rotate(
        "fore" + s,
        w,
        gait
          ? 0.12 +
              move * (0.14 + 0.81 * run + 0.19 * speed) +
              (0.107 + 0.18 * run) * follow +
              0.23 * brake
          : 0.12 + speed * 0.97 + 0.14 * move * sin(phase) * s + 0.29 * brake,
      );
      const thigh = rig.get("thigh" + s);
      const v = point.sub(thigh.getWorldPosition(new Vector3()));
      let z = v.dot(forward);
      const lateral = v.dot(right);
      // Analytical sagittal IK with lateral hip correction. Bind axes include
      // the model's slight forward knee bend. Keep the knee on the front pole.
      const upper = rig.get("calf" + s).position;
      const lower = rig.get("foot" + s).position;
      // A wide lunge is not sagittal. Tilt the entire hinge plane towards
      // the ankle before flexing the knee, accounting for the rig's small
      // lateral bind offset. Keep the locomotion solver unchanged.
      const offset = cutting ? upper.x + lower.x : 0;
      const a = cutting ? Math.hypot(upper.y, upper.z) : upper.length(),
        b = cutting ? Math.hypot(lower.y, lower.z) : lower.length();
      const thighBind = Math.atan2(-upper.z, -upper.y);
      const shinBind = Math.atan2(-lower.z, -lower.y);
      let cant = 0,
        hip = 0,
        bend = 0;
      let bootPitch = slope - rollOff;
      for (let pass = 0; ; pass++) {
        const down = cutting
          ? Math.sqrt(Math.max(0, v.y ** 2 + lateral ** 2 - offset ** 2))
          : -v.y;
        cant = cutting
          ? clamp(
              Math.atan2(lateral, -v.y) - Math.atan2(offset, down),
              -0.38,
              0.38,
            )
          : 0;
        const dist = clamp(
          cutting ? Math.hypot(z, down) : v.length(),
          0.39,
          a + b - 0.0002,
        );
        const knee = Math.acos(
          clamp((dist * dist - a * a - b * b) / (2 * a * b), -1, 1),
        );
        hip = clamp(
          Math.atan2(z, down) +
            Math.asin(clamp((b * sin(knee)) / dist, -1, 1)) -
            thighBind,
          -0.86,
          1.64,
        );
        bend = clamp(thighBind - shinBind - knee, -2.04, thighBind - shinBind);
        // At the dorsiflexion limit, pivot the heel around the toe
        // instead of clipping the toe through a rising slope. A fast
        // touchdown can reach the same limit during compression.
        const excess = bootPitch - hip - bend - 0.67;
        if ((!cutting && !hit) || excess <= 0.0001 || pass === 2) break;
        const pitch = bootPitch - excess;
        const ds = sin(bootPitch) - sin(pitch);
        const dc = cos(bootPitch) - cos(pitch);
        v.y += toeReach * ds - rig.ankleHeight * dc;
        const advance = toeReach * dc + rig.ankleHeight * ds;
        z += advance;
        if (!cutting) v.addScaledVector(forward, advance);
        bootPitch = pitch;
      }
      rig.rotate(
        "thigh" + s,
        w,
        hip,
        0,
        cutting ? 0 : clamp(Math.atan2(lateral, -v.y), -0.22, 0.22),
      );
      if (cutting)
        thigh.quaternion.premultiply(
          this.alignment.setFromAxisAngle(forwardAxis, cant * w),
        );
      // IK is solved in the travel frame. Remove the visual hip rotation
      // from the leg chain so pinned feet do not orbit with the pelvis.
      if (gait) {
        // On touchdown the flight pose can still have residual pitch and
        // bank above the pelvis. Solve in the upright travel frame so
        // neither boot inherits that rotation through its planted leg.
        if (hit) {
          pelvis
            .getWorldQuaternion(this.counter)
            .invert()
            .multiply(this.alignment.setFromAxisAngle(up, yaw));
        } else this.counter.copy(pelvis.quaternion).invert();
        thigh.quaternion.premultiply(this.counter);
      }
      if (combat)
        thigh.quaternion.premultiply(
          this.counter.setFromAxisAngle(up, -pose.hip),
        );
      rig.rotate("calf" + s, w, bend);
      rig.rotate(
        "foot" + s,
        w,
        clamp(
          (cutting || hit
            ? bootPitch - hip - bend
            : slope * (1 - arc) - hip - bend - rollOff) -
            (gait
              ? (0.37 + 0.68 * run) * arc * (1 - swing) - 0.16 * arc * swing
              : 0.47 * arc * (1 - swing)),
          -0.73,
          0.67,
        ),
      );
      if (hit && bend <= -2.035) {
        // At the knee limit the solved ankle can sit below its requested
        // height. Roll the rounded sole about the ankle, keeping both
        // segment lengths and the physical support fixed.
        const ankle = rig.get("foot" + s);
        const toe = ankle.localToWorld(v.set(0, .001 - rig.ankleHeight, -.175));
        const error = floor(toe) - toe.y;
        if (error > 0 && error < .06) {
          const e = ankle.matrixWorld.elements;
          const lever = .175*e[5] - (rig.ankleHeight-.001)*e[9];
          ankle.rotation.x = Math.min(.67, ankle.rotation.x + error/Math.max(.083,lever));
        }
      }
      if (cutting) {
        // Cancel the inclination at the boot, in its local hinge frame.
        const undo = this.alignment.setFromAxisAngle(hinge, -hip - bend);
        undo.multiply(this.counter.setFromAxisAngle(forwardAxis, -cant * w));
        undo.multiply(this.counter.setFromAxisAngle(hinge, hip + bend));
        rig.get("foot" + s).quaternion.premultiply(undo);
      }
    }
    if (gait) this.transition(rig, dt, false, receiving);
    else {
      this.lastPose.clear();
      this.inAir = false;
    }
  }
}
