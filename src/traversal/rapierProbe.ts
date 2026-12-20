import { Vec3, vec } from './math';
import type { Environment } from './traversal';
import { WindField } from './wind';
import type { Water } from './swim';

export interface WaterVolume extends Water { min: { x: number; z: number }; max: { x: number; z: number }; floorY: number }

/** 只读查询现有 Rapier 世界，不创建或修改任何刚体。RAPIER 由宿主注入，避免重复打包 WASM。 */
export class RapierProbe {
  constructor(
    private RAPIER: any,
    private world: any,
    private selfCollider: any,
    public wind = new WindField(),
    public water: WaterVolume[] = [],
    private maxRay = 100,
  ) {}

  sample(feet: Vec3, time: number): Environment {
    const ray = new this.RAPIER.Ray(vec(feet.x, feet.y + 0.05, feet.z), vec(0, -1, 0));
    const hit = this.world.castRay(
      ray, this.maxRay, true,
      this.RAPIER.QueryFilterFlags.EXCLUDE_SENSORS, undefined, this.selfCollider,
    );
    const toi = hit ? (hit.timeOfImpact ?? hit.toi) : undefined;
    const water = this.water.find(w =>
      feet.x >= w.min.x && feet.x <= w.max.x && feet.z >= w.min.z && feet.z <= w.max.z &&
      feet.y >= w.floorY && feet.y <= w.surfaceY) ?? null;
    return {
      position: { ...feet },
      wind: this.wind.sample(feet, time),
      water,
      groundDistance: toi === undefined ? Infinity : Math.max(0, toi - 0.05),
    };
  }
}
