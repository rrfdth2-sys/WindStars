import { Spiral } from "./spiral";
import { MathUtils, Vector3 } from "three";
const { clamp } = MathUtils;
export const climbSpan = .94; // metres of actual ascent per left/right pair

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
  climbRise = 0;
  climbWeight = 0;
  climbSide = 0;
  readonly wallNormal = new Vector3(0,0,1);
  readonly wallPoint = new Vector3();
  ledge = Infinity;
  wallY = 0;
  vault = false;
  stowing = false;
  crest = 0;
  private stepTime = 0;
  private releasing = false;
  private releaseWeight = 0;
  private releaseTime = 0;
  // Called after collision resolution. A change of clip, dropped render
  // frame or a ceiling cannot advance the hands by itself.
  observeWall(dt: number, p: Vector3, action: string, delta: Vector3): "grip" | "boot" | undefined {
    if (action === "climb") {
      if (this.lastAction !== "climb") {
        this.climbRise = this.climbSide = this.crest = 0;
        this.releasing = false;
      }
      const oldRise = this.climbRise;
      this.climbRise += delta.y;
      this.climbPhase = MathUtils.euclideanModulo(this.climbRise / climbSpan, 1);
      this.climbSide += this.wallNormal.z * delta.x - this.wallNormal.x * delta.z;
      this.wallY = p.y;
      this.climbWeight = Math.min(1, this.climbWeight + dt / .115);
      this.crest = MathUtils.smoothstep(p.y - this.ledge, -1.22, -.1);
      // Contacts are driven by accepted ascent, not elapsed clip time.
      // A ceiling, sideways slide or dropped render cannot repeat them.
      const gap = this.ledge - p.y;
      if (delta.y > .001) {
        if (gap <= .2 && gap + delta.y > .2) return "boot";
        if ((this.lastAction !== "climb" && gap > .85) || (gap > 1.63 &&
          Math.floor(this.climbRise*2/climbSpan) > Math.floor(oldRise*2/climbSpan)))
          return "grip";
      }
      return;
    }
    if (!this.climbWeight) return;
    if (!this.releasing) {
      this.releasing = true;
      this.releaseTime = 0;
      this.releaseWeight = this.climbWeight;
      // Only carry the vault through to touchdown if the capsule reached
      // the lip. Letting go half-way, a sideways exit or jump is a release.
      this.crest = this.ledge - p.y < .12 && delta.dot(this.wallNormal) < -.001 ? 1 : 0;
    }
    this.releaseTime += dt;
    // A kick is still leaving the last foothold. Keep its short release
    // blend so that the grounded jump's preload cannot fold into the wall.
    const free = /^(jump|air|fall|walk|run|sprint|idle|start|turn|brake|land|hard)$/.test(action);
    this.climbWeight = free ? this.releaseWeight *
      (1-MathUtils.smoothstep(this.releaseTime,0,this.crest ? .31 : .14)) : 0;
    if (!this.climbWeight) this.crest = 0;
  }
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
    this.readyTime = wield ? 0.46 : free && !this.stowing ? Math.max(0, this.readyTime - dt) : 0;
    this.draw = clamp(
      this.draw + (this.readyTime > 0 ? dt / (action==="charge"?.238:action==="slash1"||action==="lunge"?.145:.1) : -dt / (this.stowing ? .31 : .54)),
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
    if (!grounded) return;
    // Limit the distance a planted leg must reach. Fast gaits have an
    // unsupported flight interval instead of stretching the planted leg.
    this.span = clamp(1.03 + 0.36 * speed, 1.12, 3.96);
    this.contact = Math.min(0.54, 0.72 / this.span);
    if (speed > 0.065) this.phase = (this.phase + distance / this.span) % 1;
  }
}
