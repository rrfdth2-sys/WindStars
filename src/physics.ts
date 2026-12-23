import { exteriors, renderedCell } from "./cartography/active";
import { allowedStep, RENDER_EDGE } from "./cartography/exterior";
import { propDelta } from "./water/interaction";
import { perforated } from "./cartography/cells";
import { mouth } from "./world/strata";
import R from "@dimforge/rapier3d-compat";
import * as T from "three";
import { height, islands, clamp, hypot, sin, cos, localOpenTriangle, localOpenIntersects } from "./land";
import { blockers } from "./nature";
export const step = 1 / 60;
const V = T.Vector3,
  C = R.ColliderDesc;
export const initPhysics = () => R.init();
export class Physics {
  // Displacement in the support frame, before carrier transport is added.
  relative = new V();
  support?: import("./cartography/traffic").Carrier;
  supportDelta = new V();
  carriers: import("./cartography/traffic").Carrier[] = [];
  world = new R.World({ x: 0, y: -9.81, z: 0 });
  body = this.world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased());
  capsule = this.world.createCollider(C.capsule(0.56, 0.3), this.body);
  controller = this.world.createCharacterController(0.012);
  chunks = new Map<string, R.Collider[]>();
  props: {
    kind: number;
    body: R.RigidBody;
    mesh: T.Object3D;
    old: T.Vector3;
    rot: T.Quaternion;
  }[] = [];
  sleeping = new Set<R.RigidBody>();
  center = "";
  grounded = true;
  wall = false;
  readonly wallNormal = new V();
  readonly wallPoint = new V();
  private lipRay = new V();
  private lipNormal = new V();
  // A cosmetic pre-contact probe. It may shorten a running stride, never
  // grant a climb or replace the capsule's authoritative wall contact.
  approachWall(p: T.Vector3, forward: T.Vector3, normal: T.Vector3) {
    this.lipRay.copy(p);
    this.lipRay.y += .433;
    const hit = this.world.castRayAndGetNormal(
      new R.Ray(this.lipRay, forward),
      1.08, true, R.QueryFilterFlags.EXCLUDE_SENSORS, undefined, this.capsule,
    );
    if (!hit || Math.abs(hit.normal.y) > .36 || this.barriers?.has(hit.collider)) return;
    const body = hit.collider.parent();
    if (body && !body.isFixed()) return;
    normal.set(hit.normal.x, 0, hit.normal.z).normalize();
    const approach = -normal.dot(forward);
    if (approach > .68) return hit.timeOfImpact * approach;
  }
  // Sample a walkable top just behind the contact. A ray starting inside
  // the cliff has no upward normal and must not become an imaginary ledge.
  wallTop(p: T.Vector3, normal = this.wallNormal) {
    this.lipRay.copy(p).addScaledVector(normal, -.46);
    this.lipRay.y += 1.98;
    return this.swordFloor(this.lipRay, 2, this.lipNormal);
  }
  // A contact on the vertical side of the capsule can slide down to
  // its lower tangent (0.30 m), even on a tall, continuous face. Only
  // retain an existing hold if this exact collider still extends above
  // the step threshold, within reach and with a matching face normal.
  private continuesAboveStep(p: T.Vector3, collider: R.Collider, normal: R.Vector) {
    this.lipRay.copy(p);
    this.lipRay.y += .34;
    this.lipNormal.set(-normal.x, 0, -normal.z).normalize();
    const reach = this.capsule.radius() + this.controller.offset() + .015;
    const hit = collider.castRayAndGetNormal(new R.Ray(this.lipRay, this.lipNormal), reach, true);
    return !!hit && hit.timeOfImpact > 0 && this.lipNormal.dot(hit.normal) < -.94;
  }
  // The B door, G gate and F railing use the same DEV wall classification.
  declare readonly nonClimbableDoors: WeakSet<R.Collider>;
  constructor() {
    if ((import.meta.env.DEV || __WS_PRIVATE_CREEK__)) this.nonClimbableDoors = (this.barriers ??= new WeakSet<R.Collider>());
    const k = this.controller;
    this.world.timestep = step;
    k.enableSnapToGround(0.31);
    k.enableAutostep(0.32, 0.22, false);
    k.setMaxSlopeClimbAngle(0.88);
    k.setMinSlopeSlideAngle(0.92);
    k.setCharacterMass(49);
    k.setApplyImpulsesToDynamicBodies(true);
    for (const [x, z, y, r] of islands)
      this.world.createCollider(
        C.cylinder(0.31, r).setTranslation(x, y - 0.31, z),
      );
    this.world.createCollider(
      C.cylinder(0.1, 8).setTranslation(130, height(130, -142) - 0.05, -142),
    );
  }
  // Visible guard meshes are solid obstructions, not cliffs. Tag only
  // explicitly registered DEV railings; never filter out a Rapier collision.
  private barriers?: WeakSet<R.Collider>;
  shell(vertices: number[], indices: number[], x: number, guard = false) {
    const desc = C.trimesh(
      new Float32Array(vertices),
      new Uint32Array(indices),
      R.TriMeshFlags.FIX_INTERNAL_EDGES,
    );
    const body = this.world.createCollider(desc.setTranslation(x, 0, 0));
    if ((import.meta.env.DEV || __WS_PRIVATE_CREEK__) && guard) (this.barriers ??= new WeakSet()).add(body);
  }
  // Opt-in static support for the wide, flat training disc only.
  levelDisc?: R.Collider;
  private levelDelta=new V();
  private onDisc(p: T.Vector3, d: R.Vector, plate: R.Collider) {
    const c=plate.translation();
    const gap=p.y-c.y-plate.halfHeight();
    if(Math.abs(gap-this.controller.offset())>.004)return false;
    const r=plate.radius()-this.capsule.radius();
    if(hypot(p.x-c.x,p.z-c.z)>r || hypot(p.x+d.x-c.x,p.z+d.z-c.z)>r)return false;
    // A long grazing sweep can produce a spurious normal on a very large
    // cylinder. Keep only the solver's horizontal travel if the entire
    // level path is clear for the same capsule. Test every collider.
    this.levelDelta.set(d.x,0,d.z);
    return !this.world.castShape(this.body.translation(),this.fixedRotation,
      this.levelDelta,this.capsule.shape,0,1,true,undefined,undefined,this.capsule);
  }
  disc(x: number, y: number, z: number, r: number, h: number) {
    return this.world.createCollider(C.cylinder(h, r).setTranslation(x, y, z));
  }
  box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    yaw = 0,
  ) {
    return this.world.createCollider(
      C.cuboid(w / 2, h / 2, d / 2)
        .setTranslation(x, y, z)
        .setRotation({ x: 0, y: sin(yaw / 2), z: 0, w: cos(yaw / 2) }),
    );
  }
  stream(p: T.Vector3) {
    const a = Math.floor(p.x / 32),
      b = Math.floor(p.z / 32);
    if (this.center === a + "," + b) return;
    this.center = a + "," + b;
    const keep = new Set<string>();
    for (let i = a - 1; i <= a + 1; i++)
      for (let j = b - 1; j <= b + 1; j++) {
        const key = i + "," + j;
        keep.add(key);
        if (this.chunks.has(key)) continue;
        const x = i * 32,
          z = j * 32,
          values = new Float32Array(33 * 33);
        for (let u = 0; u <= 32; u++)
          for (let v = 0; v <= 32; v++)
            values[33 * u + v] = height(x + u, z + v);
        let terrain: R.ColliderDesc;
        const portal=perforated(x,z,32);
        const clipped=exteriors.length>0&&Math.max(-x,-z,x+32,z+32)>RENDER_EDGE;
        if (portal||clipped||localOpenIntersects(x,z,32)) {
          // Keep legacy cave openings and clip only the outermost 32m chunks.
          const vertices: number[] = [],
            indices: number[] = [];
          for (let u = 0; u <= 32; u++)
            for (let v = 0; v <= 32; v++) {
              const n = 33 * u + v;
              vertices.push(x + u, values[n], z + v);
              if (u < 32 && v < 32 && (!portal || !mouth(x + u + 0.5, z + v + 0.5)) &&
                (!clipped || renderedCell(x+u,z+v))) {
                if(!localOpenTriangle(x+u,z+v,0))indices.push(n,n+1,n+33);
                if(!localOpenTriangle(x+u,z+v,1))indices.push(n+1,n+34,n+33);
              }
            }
          if(!indices.length){
            this.chunks.set(key,[]);
            continue;
          }
          terrain = C.trimesh(
            new Float32Array(vertices),
            new Uint32Array(indices),
          );
        } else
          terrain = C.heightfield(32, 32, values, {
            x: 32,
            y: 1,
            z: 32,
          }).setTranslation(x + 16, 0, z + 16);
        const list = [this.world.createCollider(terrain)];
        for (const [u, v, r, lo, hi] of blockers)
          if (u >= x && u < x + 32 && v >= z && v < z + 32)
            list.push(
              this.world.createCollider(
                C.cylinder((hi - lo) / 2, r).setTranslation(
                  u,
                  (hi + lo) / 2,
                  v,
                ),
              ),
            );
        this.chunks.set(key, list);
      }
    for (const [key, list] of this.chunks)
      if (!keep.has(key)) {
        list.forEach((c) => this.world.removeCollider(c, false));
        this.chunks.delete(key);
      }
    this.world.updateSceneQueries();
  }
  private shoalProbe = new R.Ball(0.19);
  private fixedRotation = {x:0, y:0, z:0, w:1};
  clearForFish(p: T.Vector3) {
    return !this.world.intersectionWithShape(
      p, this.fixedRotation, this.shoalProbe, undefined, undefined, this.capsule
    );
  }
  canStand(p: T.Vector3, swimming = false) {
    this.stream(p);
    if (!swimming && Math.abs(this.surface(p.x, p.y, p.z) - p.y) > 0.42)
      return false;
    let free = true;
    this.world.intersectionsWithShape(
      new V(p.x, p.y + 0.92, p.z),
      { x: 0, y: 0, z: 0, w: 1 },
      new R.Capsule(0.545, 0.289),
      () => {
        free = false;
        return false;
      },
      undefined,
      undefined,
      this.capsule,
    );
    return free;
  }
  warp(p: T.Vector3) {
    this.wall = false;
    this.support = undefined;
    this.stream(p);
    this.body.setTranslation(new V(p.x, p.y + 0.89, p.z), true);
    this.world.step();
  }
  addProp(mesh: T.Object3D, kind: number) {
    const b = this.world.createRigidBody(
      R.RigidBodyDesc.dynamic()
        .setTranslation(...mesh.position.toArray())
        .setCcdEnabled(true)
        .setLinearDamping(0.22),
    );
    this.world.createCollider(
      (kind === 0
        ? C.cuboid(0.46, 0.46, 0.46)
        : kind === 1
          ? C.cylinder(0.59, 0.41)
          : C.ball(0.42)
      )
        .setMass([5, 8, 21][kind])
        .setFriction([0.72, 0.53, 0.9][kind])
        .setRestitution([0.12, 0.24, 0.38][kind]),
      b,
    );
    this.props.push({
      kind,
      body: b,
      mesh,
      old: mesh.position.clone(),
      rot: mesh.quaternion.clone(),
    });
  }
  impulse(p: T.Vector3, r: number, power: number) {
    for (const { body } of this.props) {
      let v = new V().copy(body.translation()).sub(p),
        f = 1 - v.length() / r;
      if (f > 0) {
        v.y = 0.9;
        body.applyImpulse(v.normalize().multiplyScalar(power * f), true);
        body.applyTorqueImpulse(
          new V(0.08 * power * f, 0, 0.12 * power * f),
          true,
        );
      }
    }
  }
  private beforeStepping(p:T.Vector3,time:number) {
    this.stream(p);
    for (const { body, old, rot, mesh, kind } of this.props) {
      old.copy(body.translation());
      rot.copy(body.rotation());
      mesh.visible = old.distanceToSquared(p) < 72 ** 2;
      if (old.distanceToSquared(p) > 27 ** 2) {
        if (!body.isSleeping()) body.sleep();
        this.sleeping.add(body);
        continue;
      }
      if (this.sleeping.delete(body)) body.wakeUp();
      if (body.isSleeping()) continue;
      const delta=propDelta(old,body.linvel(),time,step,kind);
      if (delta) {
        body.applyImpulse(delta.multiplyScalar(body.mass()), true);
      } else {
        const wind = sin(time + old.x * 0.2);
        body.applyImpulse(new V(wind * 0.012, 0, 0), true);
      }
    }
  }
  // The caller already owns the attached seat path. Advance the same world
  // at the normal fixed cadence, with no player walking integrator underneath.
  tickSeatedRail(p:T.Vector3,time:number) {
    this.wall=false;
    this.beforeStepping(p,time);
    this.relative.setScalar(0);this.supportDelta.setScalar(0);this.support=undefined;
    for(const c of this.carriers)c.advance(p,false);
    this.body.setNextKinematicTranslation(new V(p.x,p.y+.86,p.z));
    this.world.step();
  }
  finishSeatedRail(p:T.Vector3) {
    this.wall=false;
    this.stream(p);
    this.body.setTranslation(new V(p.x,p.y+.86,p.z),false);
    this.body.setNextKinematicTranslation(new V(p.x,p.y+.86,p.z));
    this.capsule.setEnabled(true);
    this.grounded=true;
    this.world.propagateModifiedBodyPositionsToColliders();this.world.updateSceneQueries();
    this.world.step();
  }
  move(
    p: T.Vector3,
    vel: T.Vector3,
    time: number,
    traversalDelta?: { x: number; y: number; z: number },
    climbing = false,
  ) {
    this.beforeStepping(p,time);
    const k = this.controller;
    // In flight/glide/swim do not let stair stepping or snap pull the capsule down.
    if (traversalDelta || climbing) {
      k.disableSnapToGround();
      k.disableAutostep();
    } else {
      k.enableSnapToGround(0.31);
      k.enableAutostep(0.32, 0.22, false);
    }
    // Solve walking relative to the support once on board. Letting Rapier
    // resolve the deck again also applies its last kinematic velocity.
    const ferry = this.carriers.find((c) => c.aboard(p) || c.supported(p));
    const held = !traversalDelta && !!ferry?.supported(p);
    const riding =
      !traversalDelta &&
      vel.y <= 0 &&
      ferry?.aboard(p) &&
      p.y >= ferry.floor() - 0.015;
    k.computeColliderMovement(
      this.capsule,
      traversalDelta ?? vel.clone().multiplyScalar(step),
      undefined,
      undefined,
      riding || held ? (c) => c.handle !== ferry!.collider.handle : undefined,
    );
    let d = k.computedMovement();
    let support=this.grounded && vel.y<=0 && !traversalDelta && !ferry ? this.levelDisc : undefined;
    this.wall = false;
    let strongest = -Infinity;
    for (let i = 0; i < k.numComputedCollisions(); i++) {
      let hit = k.computedCollision(i);
      if(support && hit?.collider?.handle!==support.handle)support=undefined;
      // A low stair riser is a walking contact, not a climbable wall.
      if (hit && Math.abs(hit.normal1.y) < 0.56 &&
          (hit.witness1.y > p.y + .32 ||
           (climbing && hit.collider && this.continuesAboveStep(p, hit.collider, hit.normal1))) &&
          !((import.meta.env.DEV || __WS_PRIVATE_CREEK__) && hit.collider && this.barriers?.has(hit.collider))) {
        const body = hit.collider?.parent();
        if (body && !body.isFixed()) continue;
        // Use the blocking face, not a glancing corner or a moving carriage.
        const n = hit.normal1;
        const into = -vel.x*n.x - vel.z*n.z;
        if (into > strongest) {
          this.wall = true;
          this.wallNormal.set(n.x,0,n.z).normalize();
          this.wallPoint.copy(hit.witness1);
          strongest = into;
        }
      }
    }
    this.grounded = k.computedGrounded() && vel.y <= 0;
    if(support && (!this.grounded || Math.abs(d.y)>.0005) && this.onDisc(p,d,support)){
      d.y=0;
      this.grounded=true;
    }
    if (riding) {
      d.y = Math.max(ferry!.floor() + 0.014 - p.y, d.y);
      this.grounded = true;
    }
    if (held && ferry) {
      // Walk and jump in deck space until arrival. A regular jump should not
      // leave the player behind at 20 m/s; deliberate flight remains free.
      d.x = clamp(p.x + d.x - ferry.pos.x, -2.02, 2.02) + ferry.pos.x - p.x;
      d.z = clamp(p.z + d.z - ferry.pos.z, -1.48, 1.48) + ferry.pos.z - p.z;
      const y = p.y + d.y - ferry.pos.y;
      d.y =
        clamp(
          y,
          0.014,
          ferry.line?.kind === "boat" || !ferry.line ? 2.5 : 1.06,
        ) +
        ferry.pos.y -
        p.y;
      if (y <= 0.014 && vel.y <= 0) this.grounded = true;
      if (vel.y > 0 && y >= 1.06 && ferry.line && ferry.line.kind !== "boat")
        vel.y = 0;
    }
    // A slope can redirect a permitted movement beyond the outer ridge.
    if(exteriors.length) [d.x,d.z]=allowedStep(p.x,p.z,d.x,d.z,exteriors);
    this.relative.copy(d);
    this.support = riding || held ? ferry : undefined;
    this.supportDelta.setScalar(0);
    for (const c of this.carriers) {
      const next =
        c.cableStatus?.doors === "closing" ? p.clone().add(d) : undefined;
      const carry = c.advance(p, (!!riding || held) && c === ferry, next);
      if (carry) {
        this.supportDelta.copy(carry);
        d.x += carry.x;
        d.y += carry.y;
        d.z += carry.z;
      }
    }
    this.body.setNextKinematicTranslation(
      new V().copy(this.body.translation()).add(d),
    );
    this.world.step();
    p.copy(this.body.translation());
    p.y -= 0.86;
    if (vel.y > 0 && d.y < vel.y * step * 0.25) vel.y = 0;
    if (this.grounded) vel.y = 0;
    return new V().copy(d);
  }
  draw(alpha: number) {
    for (const c of this.carriers) c.draw(alpha);
    for (let { body, mesh, old, rot } of this.props) {
      mesh.position.lerpVectors(old, body.translation(), alpha);
      mesh.quaternion
        .copy(rot)
        .slerp(new T.Quaternion().copy(body.rotation()), alpha);
    }
  }
  // Sweeping a sphere along each bone covers the whole segment, including
  // the space between its joints. Queries never apply impulses or block travel.
  private tailBall = new R.Ball(.12);
  tailSweep(start: T.Vector3, delta: T.Vector3, radius: number) {
    this.tailBall.radius = radius;
    return this.world.castShape(start, this.fixedRotation, delta, this.tailBall,
      .006, 1, true, R.QueryFilterFlags.EXCLUDE_SENSORS, undefined, this.capsule);
  }
  private railCameraBall = new R.Ball(.14);
  /** Camera probe only: no new bodies, filters, or movement integration. */
  railCameraRoom(origin:T.Vector3,dir:T.Vector3,max:number){
    const delta=dir.clone().multiplyScalar(max);
    const hit=this.world.castShape(origin,this.fixedRotation,delta,this.railCameraBall,.014,1,true,
      undefined,undefined,this.capsule);
    return hit?max*Math.max(0,hit.time_of_impact):max;
  }
  ray(p: T.Vector3, d: T.Vector3, length: number) {
    return (
      this.world.castRay(
        new R.Ray(p, d),
        length,
        true,
        undefined,
        undefined,
        this.capsule,
      )?.timeOfImpact ?? length
    );
  }
  // A sword can plant on a supporting face, never on a wall, moving
  // carrier or loose prop. Use the same broad phase as the capsule.
  swordFloor(from:T.Vector3, max:number, normal:T.Vector3) {
    const hit=this.world.castRayAndGetNormal(
      new R.Ray(from,new V(0,-1,0)),max,true,undefined,undefined,this.capsule);
    const body=hit?.collider.parent();
    if(hit)normal.copy(hit.normal);
    return hit && hit.normal.y>.77 && (!body || body.isFixed())
      ? from.y-hit.timeOfImpact : undefined;
  }
  surface(x: number, y: number, z: number) {
    return y + 0.62 - this.ray(new V(x, y + 0.62, z), new V(0, -1, 0), 1.3);
  }
}
