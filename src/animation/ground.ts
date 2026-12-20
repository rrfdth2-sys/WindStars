import type {ActionPose} from "./actions";
import { MathUtils, Vector3, Quaternion } from "three";
import type { Physics } from "../physics";
import { sin, cos, clamp, PI } from "../land";
import type { MotionSample } from "./motion";
import { ease, Pose, sides } from "./pose";

const up=new Vector3(0,1,0);
export class GroundPose {
  private counter=new Quaternion();
  private pins = new Map<number, Vector3>();
  private support?: Physics["support"];
  private sink = 0;
  private travel = 0;
  private weight = 0;
  private offset = new Vector3();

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
  ) {
    const ordinary = /^(idle|walk|run|sprint|start|turn|brake|land|hard)$/.test(
      action,
    );
    const active = (ordinary || /^(slash[1-4]|heavy|charge|plungeLand)$/.test(action)) && grounded;
    const combat=pose.weight>0;
    if(combat)rig.rotate("pelvis",1,0,pose.spin+pose.hip);
    const base = root.position,
      yaw = root.rotation.y+pose.spin;
    const deck = phys.support;
    if (deck !== this.support || !active) this.pins.clear();
    this.support = deck;
    // All current vehicles translate without deck rotation. Use the same
    // interpolation as Carrier.draw, including a vertical elevator journey.
    if (deck)
      this.offset.copy(deck.pos).addScaledVector(phys.supportDelta, alpha - 1);
    else this.offset.setScalar(0);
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
    const crouch = hit
      ? clamp(m.impact / 13, 0.32, 1) *
        sin(PI * ease(m.age / (action === "hard" ? 0.54 : 0.34)) ** 0.62)
      : 0;
    const twist=action==="turn"?sin(PI*clamp(m.age/.19)):0;
    const brake = action === "brake" ? sin(PI * clamp(m.age / 0.225)) : 0;
    const lean = clamp(
      0.21 * speed + 0.009 * m.acceleration + 0.26 * m.slope + 0.19 * m.lift,
      -0.26,
      0.49,
    );
    const bank = clamp(m.turn * 0.054 * speed, -0.24, 0.24);
    const jump = action === "jump";
    if (jump) {
      // The existing input impulse stays immediate. Compress the rig during
      // the first few frames, extend through the toe, then tuck the lead knee.
      const load = 1 - ease(m.age / 0.105),
        tuck = ease((m.age - 0.085) / 0.19);
      pelvis.position.y -= load * 0.115;
      rig.rotate("chest", 1, -0.12 - load * 0.3);
      for (const s of sides) {
        rig.rotate("thigh" + s, 1, load * 0.56 + tuck * (0.26 + s * 0.55));
        rig.rotate("calf" + s, 1, -load * 1.04 - tuck * (0.78 + s * 0.23));
        rig.rotate(
          "arm" + s,
          1,
          -0.67 * load + s * (1 - load) * 0.92,
          0,
          s * 0.23,
        );
        rig.rotate("foot" + s, 1, -0.51 * (1 - tuck));
      }
    }
    if (action === "climb") {
      const rhythm = sin(m.climbPhase * 2 * PI);
      rig.rotate("chest", 0.85, -0.16, 0.16 * rhythm);
      for (const s of sides) {
        const high = (1 + s * rhythm) * 0.5;
        rig.rotate("arm" + s, 1, 2.59 - 0.97 * high, 0, s * 0.35);
        rig.rotate("fore" + s, 1, 0.28 + high * 0.98);
        rig.rotate("thigh" + s, 1, 0.17 + 1.03 * high);
        rig.rotate("calf" + s, 1, -0.28 - 1.23 * high);
      }
    }
    if (m.crest > 0) {
      const lead = cos(m.climbPhase * 2 * PI) > 0 ? 1 : -1;
      rig.rotate("chest", m.crest, -0.48, 0.17 * lead);
      rig.rotate("head", m.crest, 0.24);
      for (const s of sides) {
        const over = s === lead;
        rig.rotate("arm" + s, m.crest, over ? -0.43 : 0.84, 0, s * 0.41);
        rig.rotate("fore" + s, m.crest, over ? 0.46 : 0.24);
        rig.rotate("thigh" + s, m.crest, over ? 1.36 : -0.22, 0, s * 0.22);
        rig.rotate("calf" + s, m.crest, over ? -1.72 : -0.87);
        rig.rotate("foot" + s, m.crest, over ? 0.23 : -0.42);
      }
    }
    if (!active) return;
    const bounce =
      move * (0.02 + 0.036 * speed) * cos(2 * (phase - PI * m.contact));
    pelvis.position.x = MathUtils.lerp(
      pelvis.position.x,
      0.037 * move * cos(phase - PI * m.contact)+pose.shift*cos(pose.spin),
      w,
    );
    if(combat) pelvis.position.z-=pose.shift*sin(pose.spin);
    const forward = new Vector3(-sin(yaw), 0, -cos(yaw));
    const right = new Vector3(cos(yaw), 0, -sin(yaw));
    const floor = (p: Vector3) =>
      deck ? this.offset.y : phys.surface(p.x, base.y, p.z);
    let lowest = 0;
    const feet = sides.map((s) => {
      const u = (m.phase + (s < 0 ? 0.5 : 0)) % 1;
      const planted = u < m.contact || move < 0.09;
      const swing = clamp((u - m.contact) / (1 - m.contact));
      const reach = m.span * m.contact * 0.5;
      const along = planted
        ? reach - m.span * u
        : reach * (2 * ease(swing) - 1);
      const point = base
        .clone()
        .addScaledVector(right, rig.get("thigh" + s).position.x + s * (0.012 + 0.034 * brake))
        .addScaledVector(forward, along * move);
      if(combat){
        point.addScaledVector(forward,s*pose.step*.155);
        point.addScaledVector(right,s*.055*pose.weight);
      }
      if (!planted||combat) this.pins.delete(s);
      else {
        let pin = this.pins.get(s);
        const local = point.clone().sub(this.offset);
        if (!pin || Math.hypot(pin.x - local.x, pin.z - local.z) > 0.18) {
          pin = local;
          this.pins.set(s, pin);
        }
        point.copy(pin).add(this.offset);
      }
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
      const arc = sin(PI * swing);
      const lift =
        arc *
        move *
        (0.115 + speed * 0.26 + 0.19 * m.lift + 0.1 * clamp(m.depth * 3)) *
        (1 + 0.4 * cos(PI * swing));
      const pivotLift=.116*pose.pivot*Math.max(0,s*sin(pose.spin));
      const supportHeight = MathUtils.lerp(ground, base.y, arc * move);
      const sole = rig.ankleHeight / cos(slope * (1 - arc));
      point.y = supportHeight + sole + lift + pivotLift + .047*Math.max(0,s*pose.step);
      return { s, point, slope, arc, swing };
    });
    this.sink = MathUtils.damp(this.sink, clamp(lowest, -0.16, 0), 18, dt);
    pelvis.position.y = MathUtils.lerp(
      pelvis.position.y,
      0.925 +
        this.sink -
        move * 0.037 -
        bounce -
        0.268 * crouch -
        0.101 * brake - .075 * twist -
        0.064 * m.lift - pose.sink,
      w,
    );
    rig.rotate(
      "chest",
      w,
      -lean - 0.48 * crouch - 0.19 * brake + 0.014 * sin(m.age * 3),
      0.16 * move * cos(phase) + m.turn * 0.038,
      bank-.08*twist*Math.sign(m.turn),
    );
    rig.rotate(
      "head",
      w,
      lean * 0.52 + 0.19 * crouch,
      clamp(0.085 * m.turn, -0.38, 0.38) - 0.08 * move * cos(phase),
      -bank * 0.54,
    );
    for (const { s, point, slope, arc, swing } of feet) {
      const arm = -s * move * (0.32 + 0.63 * speed) * cos(phase - 0.21);
      rig.rotate(
        "arm" + s,
        w,
        arm - 0.46 * brake - 0.68 * crouch,
        0.06 * s,
        // Leave room for the hip socket beside the relaxed right hand.
        s * ((s === 1 ? 0.227 : 0.15) + 0.26 * brake + 0.15 * crouch + 0.23 * m.lift),
      );
      rig.rotate(
        "fore" + s,
        w,
        0.12 + speed * 0.97 + 0.14 * move * sin(phase) * s + 0.29 * brake,
      );
      const thigh = rig.get("thigh" + s);
      const v = point.sub(thigh.getWorldPosition(new Vector3()));
      const z = v.dot(forward),
        lateral = v.dot(right);
      // Analytical sagittal IK with lateral hip correction. Bind axes include
      // the model's slight forward knee bend. Keep the knee on the front pole.
      const upper = rig.get("calf" + s).position;
      const lower = rig.get("foot" + s).position;
      const a = upper.length(), b = lower.length();
      const thighBind = Math.atan2(-upper.z, -upper.y);
      const shinBind = Math.atan2(-lower.z, -lower.y);
      const dist = clamp(v.length(), 0.39, a + b - 0.0002);
      const knee = Math.acos(
        clamp((dist * dist - a * a - b * b) / (2 * a * b), -1, 1),
      );
      const hip = clamp(
        Math.atan2(z, -v.y) + Math.asin(clamp((b * sin(knee)) / dist, -1, 1)) - thighBind,
        -0.86,
        1.64,
      );
      const bend = clamp(thighBind - shinBind - knee, -2.04, thighBind - shinBind);
      rig.rotate(
        "thigh" + s,
        w,
        hip,
        0,
        clamp(Math.atan2(lateral, -v.y), -0.22, 0.22),
      );
      if(combat) thigh.quaternion.premultiply(this.counter.setFromAxisAngle(up,-pose.hip));
      rig.rotate("calf" + s, w, bend);
      rig.rotate(
        "foot" + s,
        w,
        clamp(slope * (1 - arc) - hip - bend - 0.47 * arc * (1 - swing), -0.73, 0.67),
      );
    }
  }
}
