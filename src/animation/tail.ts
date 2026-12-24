import { Euler, MathUtils, Quaternion, Vector3 } from "three";
import type { GroundPose } from "./ground";
import type { FlightPose } from "./flight";
import type { Pose } from "./pose";
import type { MotionSample } from "./motion";
import type { Physics } from "../physics";

const names = ["tail", "tailMid", "fin", "tailBend", "tailFan", "tailTip"];
const up = new Vector3(0, 1, 0);
const behind = new Vector3(0, 0, 1);
const { sin, cos, PI } = Math;
const V = Vector3;
const limit = MathUtils.clamp;

// Express each link in pelvis space. Acceleration, stride and turn excite
// damped bends. A blocked link starts its return at the resolved position.
export class TailPose {
  private links;
  private origin = new V();
  private delta = new V();
  private axis = new V();
  private normal = new V();
  private target = new V();
  private rest = new V();
  private angles = new Euler();
  private parent = new Quaternion();
  private frame = new Quaternion();
  private inverse = new Quaternion();
  private rotation = new Quaternion();
  private tmp = new Quaternion();
  private legs = [-1, 1].map((s) => ({
    a: new V(),
    b: new V(),
    c: new V(),
    s,
  }));
  private edge = new V();
  private away = new V();
  private initialized = false;
  private trailing = 0;
  private previous = new Quaternion();
  private lastDirection = new V();
  constructor(pose: Pose) {
    // Cached pre-polish GLBs have only the two original tail joints.
    const chain = pose.get("tail").getObjectByName("tailMid")
      ? names
      : ["tail", "fin", "end"];
    this.links = chain.slice(0, -1).map((name, i) => {
      const bind =
        chain[i + 1] === "end"
          ? new V(0.64, 0.384, 0.055)
          : pose.get(chain[i + 1]).position;
      return {
        joint: pose.get(name),
        length: bind.length(),
        dir: bind.clone().normalize(),
        current: bind.clone().normalize(),
        velocity: new V(),
      };
    });
  }

  // Keep the tail outside each posed thigh and shin, even with lifted knees.
  private avoidLeg(a: Vector3, b: Vector3, r: number) {
    this.edge.subVectors(b, a);
    this.away.copy(this.origin).add(this.delta).sub(a);
    this.away.addScaledVector(
      this.edge,
      -limit(
        this.away.dot(this.edge) / Math.max(0.0001, this.edge.lengthSq()),
        0,
        1,
      ),
    );
    const len = this.away.length();
    if (len < r)
      this.delta.addScaledVector(this.away, (r - len) / Math.max(len, 0.001));
  }
  apply(
    pose: Pose,
    m: MotionSample,
    phys: Physics,
    time: number,
    dt: number,
    water: number,
    flying: boolean,
    ground: GroundPose,
    flight: FlightPose,
  ) {
    if (!phys.capsule.isEnabled()) {
      // Seated posing belongs to the existing ride host.
      for (const link of this.links) link.joint.quaternion.identity();
      this.initialized = false;
      this.trailing = 0;
      return;
    }
    if (!dt && this.initialized) return;
    pose.get("pelvis").getWorldQuaternion(this.frame);
    this.inverse.copy(this.frame).invert();
    this.parent.copy(this.frame);
    // Inertial drag from the actual pelvis, including combat turns.
    this.tmp.copy(this.inverse).multiply(this.previous);
    const lag = this.initialized
      ? limit(
          2 *
            Math.atan2(
              this.tmp.y * Math.sign(this.tmp.w),
              Math.abs(this.tmp.w),
            ),
          -0.64,
          0.64,
        )
      : 0;
    this.previous.copy(this.frame);
    this.links[0].joint.getWorldPosition(this.origin);
    for (const leg of this.legs) {
      pose.get("thigh" + leg.s).getWorldPosition(leg.a);
      pose.get("calf" + leg.s).getWorldPosition(leg.b);
      pose.get("foot" + leg.s).getWorldPosition(leg.c);
    }
    const land = (1 - water) * (flying ? 0 : 1);
    const gait = Math.min(1, m.speed / 2.1) * land;
    const inFlight = land * ground.airborne;
    const wall = land * m.climbWeight;
    const step = land * ground.stride;
    // The sculpt curls to one side in repose. Stream the middle links
    // behind the pelvis in motion, then let the idle curl return gradually.
    this.trailing = MathUtils.damp(
      this.trailing,
      Math.max(step, inFlight, wall*.81),
      7.5,
      dt,
    );
    const stream = this.trailing * land;
    const stroll = 1 - MathUtils.smoothstep(m.speed, 1.7, 3.7);
    const ascent = limit(m.vertical / 6.82, -1, 1);
    // The stride clock pauses off the ground. Let the root trail the
    // launch, then sweep the fan upward in descent and yield on impact.
    const airborneCurl = inFlight * (0.22 * ascent - 0.073);
    const impact = ground.compression * land;
    const fast = Math.min(1, m.speed / 8.6);
    const turn = limit(m.turn * 0.115, -0.55, 0.55);
    const accel = limit(m.acceleration * 0.005, -0.14, 0.14);
    const lift = limit(m.vertical * 0.017, -0.17, 0.14);
    const h = limit(dt, 0, 0.1);
    for (let i = 0; i < this.links.length; i++) {
      const { joint, length, dir, current, velocity } = this.links[i];
      const u = i / (this.links.length - 1);
      // One wave per full stride. The distal links lag both in phase and
      // in their response to drag. Continue the arc through the jump even
      // though the distance clock is stationary until the next contact.
      const beat = 2 * PI * m.phase - PI * m.contact - u * (1.13 + 0.36 * u);
      const flightBeat = beat + PI * (1 - ascent);
      const sweep =
        (1 - inFlight) * step * sin(beat) + inFlight * sin(flightBeat)
        - wall * (.36-.19*m.crest) * sin(2*PI*m.climbPhase-1.45*u);
      const idle = land * (1 - stream) * sin(time * 2.05 - 1.75 * u);
      const yaw =
        (0.085 + 0.2 * u) * idle +
        (0.47 + 0.53 * u + 0.015 * stroll) * sweep -
        stream * (0.29 + 0.45 * u) +
        inFlight * m.jumpLead * 0.13 * ascent +
        water * 0.28 * sin(time * 4.7 - u * 1.9) -
        turn * (0.52 + 0.48 * u) -
        fast * 0.28;
      const pitch =
        -0.17 -
        0.16 * fast -
        accel +
        lift +
        0.36 * water + wall * (.16-.24*m.crest) +
        gait * (1 - inFlight) * 0.09 * cos(beat * 2 - 0.33) +
        (0.56 + 0.44 * u) * airborneCurl +
        impact * (0.16 - 0.34 * u) +
        0.032 * sin(time * 1.83 - u);
      this.target
        .copy(dir)
        .applyEuler(
          this.angles.set(
            pitch,
            yaw,
            (0.16 - 0.62 * u * u) * sweep -
              0.24 * u * u * idle -
              0.11 * inFlight * u * m.jumpLead,
            "YXZ",
          ),
        );
      // The upright fan barely moves under yaw alone. Bend it sideways
      // in pelvis space after yaw, before inertia and the collision sweep.
      if (i === this.links.length - 1 && this.links.length > 2)
        this.target.applyAxisAngle(behind, 0.36 * stream - 0.55 * sweep);
      // The local -Y axis points aft as the pelvis pitches into flight.
      // Let the travelling wave reach the fin after the lift at the root.
      // The existing spring and volume sweeps still constrain every link.
      if (flying) {
        const drift = sin(4.15*time - 2.95*u);
        const curl = 1 - MathUtils.smoothstep(-m.vertical, 6, 16);
        this.target.applyAxisAngle(behind, (.12 + .32*u)*drift);
        this.target.lerp(this.rest.set(
          (.19+.44*u)*drift - flight.bank*(.16+.36*u) - curl*(.095+.24*u),
          -.98 + (.17+.46*curl)*u*u,
          .61-.4*u + .17*cos(4.2*time-2.73*u) + .1*flight.rig.lift + .44*curl*u**4,
        ).normalize(), flight.stream).normalize();
      }
      // Narrow the sweep along the legs in the inverted spin. Retain
      // per-link inertia and both leg and world contact constraints.
      if (m.spiral.invert)
        this.target.lerp(this.rest.set(.23-.42*u,-.88,.48-.28*u),m.spiral.invert).normalize();
      if (!this.initialized) {
        current.copy(this.target);
        velocity.setScalar(0);
      } else {
        current.applyAxisAngle(up, lag * (0.18 + 0.52 * u));
        // Exact critically damped response. Lower frequency farther from root.
        const w = 26 - 11 * u,
          decay = Math.exp(-w * h);
        const error = this.rest.subVectors(current, this.target);
        const rate = this.axis.copy(velocity).addScaledVector(error, w);
        current
          .copy(this.target)
          .addScaledVector(error, decay)
          .addScaledVector(rate, h * decay)
          .normalize();
        velocity.addScaledVector(rate, -w * h).multiplyScalar(decay);
      }
      this.delta
        .copy(current)
        .applyQuaternion(this.frame)
        .multiplyScalar(length);
      for (const leg of this.legs) {
        this.avoidLeg(leg.a, leg.b, 0.218);
        this.avoidLeg(leg.b, leg.c, 0.19);
      }
      this.delta.setLength(length);
      // Bound the fold before world contact. Preserve the original upward curl.
      if (i > 0 && this.delta.dot(this.lastDirection) < 0.28 * length) {
        this.delta
          .addScaledVector(
            this.lastDirection,
            0.29 * length - this.delta.dot(this.lastDirection),
          )
          .setLength(length);
      }
      // Finite-radius segment sweep. Project into a wall's tangent plane
      // and retry at corners. Keep length fixed; never move the capsule.
      for (let pass = 0; pass < 3; pass++) {
        const hit = phys.tailSweep(this.origin, this.delta, 0.134);
        if (!hit) break;
        this.normal.copy(hit.normal1);
        const approach = this.delta.dot(this.normal);
        if (approach >= 0) break;
        const allowed = limit(
          approach * hit.time_of_impact + 0.012,
          -length,
          length,
        );
        this.delta.addScaledVector(this.normal, -approach);
        if (i < 2) {
          // Route the base around the skirt when backing into a wall.
          this.axis.set(1, 0, 0).applyQuaternion(this.frame);
          this.axis.addScaledVector(this.normal, -this.axis.dot(this.normal));
          this.delta.addScaledVector(
            this.axis,
            0.26 * (1 - hit.time_of_impact),
          );
        }
        // A flank hitting the wall should slide back along it instead of
        // folding the fan into a sharp vertical hook.
        this.axis.set(0, 0, 1).applyQuaternion(this.frame);
        this.axis.addScaledVector(this.normal, -this.axis.dot(this.normal));
        this.delta.addScaledVector(this.axis, 0.14 * (1 - hit.time_of_impact));
        if (this.delta.lengthSq() < 1e-7) {
          this.delta.set(0, 1, 0);
          if (Math.abs(this.normal.y) > 0.95) this.delta.set(1, 0, 0);
          this.delta.addScaledVector(this.normal, -this.delta.dot(this.normal));
        }
        this.delta
          .setLength(
            Math.sqrt(Math.max(0, length * length - allowed * allowed)),
          )
          .addScaledVector(this.normal, allowed);
        velocity.setScalar(0);
      }
      this.lastDirection.copy(this.delta).normalize();
      this.origin.add(this.delta);
      current.copy(this.delta).applyQuaternion(this.inverse).normalize();
      this.rotation.setFromUnitVectors(dir, current).premultiply(this.frame);
      joint.quaternion
        .copy(this.tmp.copy(this.parent).invert())
        .multiply(this.rotation);
      this.parent.copy(this.rotation);
    }
    this.initialized = true;
  }
}
