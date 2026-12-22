import { Spiral } from "./spiral";
import { MathUtils, Vector3 } from "three";
const { clamp } = MathUtils;

// Observations only. The host owns time, displacement and every collision.
export class MotionSample {
  readonly spiral = new Spiral();
  speed = 0;
  acceleration = 0;
  turn = 0;
  slope = 0;
  phase = 0;
  span = 1.32;
  contact = 0.52;
  vertical = 0;
  impact = 0;
  jumpLead = 1;
  private launched = false;
  lift = 0;
  climbPhase = 0;
  crest = 0;
  private stepTime = 0;
  private climbRelease = 0;
  depth = 0;
  age = 0;
  draw = 0;
  power = 0;
  chargeTime = 0;
  private readyTime = 0;
  private aerialGuard = false;
  private lastAction = "";
  private heading = 0;
  constructor(yaw = 0) {
    this.heading = yaw;
  }
  observe(
    dt: number,
    delta: Vector3,
    yaw: number,
    action: string,
    grounded: boolean,
    vy: number,
    fall: number,
  ) {
    const distance = Math.hypot(delta.x, delta.z);
    const speed = distance / dt;
    const a = yaw - this.heading;
    this.heading = yaw;
    this.turn = MathUtils.damp(
      this.turn,
      clamp(Math.atan2(Math.sin(a), Math.cos(a)) / dt, -5, 5),
      11,
      dt,
    );
    this.acceleration = MathUtils.damp(
      this.acceleration,
      clamp((speed - this.speed) / dt, -30, 30),
      12,
      dt,
    );
    this.speed = speed;
    this.vertical = vy;
    this.age = this.lastAction === action ? this.age + dt : 0;
    // The passing leg continues its swing through takeoff. Keep its side
    // throughout flight, even when one render skips the jump clip.
    if (action === "jump" && this.lastAction !== "jump") {
      this.launched = true;
      this.jumpLead = Math.sin(2 * Math.PI * this.phase) > 0 ? -1 : 1;
    }
    if (!this.age && (action === "land" || action === "hard")) {
      this.impact = Math.max(0, -fall);
      // Resume the visual distance clock on a contact, not mid-flight.
      if (this.launched && speed > 0.5)
        this.phase = this.jumpLead > 0 ? 0 : 0.5;
    }
    if (grounded || !/^(jump|fall|air)$/.test(action)) this.launched = false;
    this.lastAction = action;
    // Keep the sword in hand between a rising cut and a delayed follow-up.
    this.aerialGuard =
      action === "riser" ||
      action === "chase" || action==="returnCut" || action==="wheelCut" ||
      (this.aerialGuard && (action === "air" || action === "fall"));
    const wield =
      this.aerialGuard ||
      /^(slash[1-4]|lunge|thrust|riser|chase|returnCut|wheelCut|heavy|charge|plunge(?:Prep|Land)?)$/.test(
        action,
      );
    const free = /^(idle|start|brake|land|hard|walk|run|sprint|turn)$/.test(
      action,
    );
    this.readyTime = wield ? 0.46 : free ? Math.max(0, this.readyTime - dt) : 0;
    this.draw = clamp(
      this.draw + (this.readyTime > 0 ? dt / (action==="charge"?.238:action==="slash1"||action==="lunge"?.145:.1) : -dt / .54),
      0,
      1,
    );
    const grade =
      grounded && distance > 0.005 ? clamp(delta.y / distance, -0.72, 0.72) : 0;
    this.slope = MathUtils.damp(this.slope, grade, 9, dt);
    // An autostep lasts one solver tick. Carry that event through the
    // following swing, even if the next render is six ticks later.
    const riser =
      grounded &&
      distance > 0.001 &&
      delta.y > Math.max(0.085, distance * 0.85);
    this.stepTime = riser ? 0.29 : Math.max(0, this.stepTime - dt);
    this.lift = Math.sin((Math.PI * this.stepTime) / 0.29);
    if (action === "climb") {
      this.climbPhase = (this.climbPhase + Math.abs(delta.y) / 1.55) % 1;
      this.climbRelease = 0.34;
    } else this.climbRelease = Math.max(0, this.climbRelease - dt);
    // Only roll over a lip after collision resolution permits forward travel.
    this.crest =
      !grounded && (action === "air" || action === "fall") && this.speed > 0.5
        ? Math.sin((Math.PI * this.climbRelease) / 0.34)
        : 0;
    if (!grounded) return;
    // Limit the distance a planted leg must reach. Fast gaits have an
    // unsupported flight interval instead of stretching the planted leg.
    this.span = clamp(1.03 + 0.36 * speed, 1.12, 3.96);
    this.contact = Math.min(0.54, 0.72 / this.span);
    if (speed > 0.065) this.phase = (this.phase + distance / this.span) % 1;
  }
}
