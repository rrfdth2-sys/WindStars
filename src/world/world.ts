import { oldWorld } from "../cartography/exterior";
import { districts, districtAt, withinWorld } from "../cartography/active";
import { buildInfrastructure } from "../cartography/roads";
import {diveSites,siteAt,sitePrefix} from "../cartography/water/discovery";
import { skyways, westSpur } from "../cartography/skyways";
import { stations, terraceAt } from "../cartography/stations";
import { galleries } from "../cartography/galleries";
import {DISCOVERY_FOOT_ANCHOR,discoveryFootGround} from "../cartography/m02-discovery-foot-shared";
import { excavation } from "../cartography/excavation";
import {patchMineRock,recordMineRock} from "../cartography/m02-shaft-landscape";
import { underground } from "../cartography/cells";
import { connections } from "../cartography/traffic";
import { layout, networkId } from "../cartography/layout";
import { populate } from "../cartography/props";
import { skyPass, ridgeY } from "./ferry";
import { pool } from "../cartography/water/map";
import { depthRegion, below, belowIds, lodge, homeId } from "./strata";
import { caverns } from "./caverns";
import * as T from "three";
import { V, glow, mesh, group } from "../art";
import { riverPass, area, sites, ground } from "../land";
import { plots, type Layer, type Region } from "../core/protocol";
import { record, SITE_IDS, type Save, type Location } from "../core/save";
import { timberHouse, STOREY } from "./timber";
import { terrace } from "./terrace";
import type { Physics } from "../physics";
import { chime } from "../audio";
import { step } from "../physics";
type House = ReturnType<typeof timberHouse>;
export type Point = {
  id: string;
  title: string;
  at: T.Vector3;
  layer: Layer;
  region: Region;
};
type Place = { point: Point; origin: T.Vector3; gem: T.Group; house?: House };
export type Interaction = { prompt: string; action: () => void };
const zero = new V();
export class WorldCore {
  readonly markers = [
    ["hearth", "听风楼", "L0", 61, 6.5, 114],
    ["adit", "月脉矿口", "L0", -144, 8.3, -37],
    ["pine", "银月林脊", "L0", -144, ground(-144, -90), -90],
    ["crystal", "辉晶洞窟", "L-1", -144, -9.7, -90],
    ["shore", "夜镜地湖", "L-2", -144, -26, -145],
    ["vault", "星泉密殿", "L-2", -144, -26, -198],
    ["ridge", "听云栈道", "L+1", 154, ridgeY, -140],
    ["pier", "云栈渡口", "L+2", 130, 100, -208],
    ["zenith", "天衡台", "L+2", 167, 112, -208],
  ].map(([key, title, layer, x, y, z]) => ({
    id: "windstars.base.strata." + key,
    title: String(title),
    layer: layer as Layer,
    at: new V(+x, +y, +z),
  }));
  // Public registries remain scoped to independently installed packages.
  places: Place[] = [];
  private structures: Place[] = [];
  readonly ferry: ReturnType<typeof skyPass>;
  readonly drip: ReturnType<typeof excavation>;
  readonly cavern: ReturnType<typeof caverns>;
  origins = new Map<string, T.Vector3>();
  points: Point[] = [];
  constructor(
    scene: T.Scene,
    private phys: Physics,
    hall: T.Group,
    collection: T.Group,
    regions: Region[],
    readonly save: Save,
    private announce: (s: string) => void,
    private persist: () => void,
  ) {
    SITE_IDS.forEach((id, i) => {
      const [, x, z] = sites[i];
      this.origins.set(id, new V(x, i === 2 ? 36 : ground(x, z), z));
    });
    populate(scene, phys, hall, collection);
    buildInfrastructure(scene, phys, hall);
    for (const d of districts) {
      // An edit to the trial start point must never move a save. Surface
      // offsets use the stable world origin; houses keep local offsets.
      this.origins.set(networkId(d.id), new V());
      for (const s of d.structures) {
        if (s.kind !== "inn") continue;
        const id = networkId(s.id),
          [x, y, z, layer] = s.at,
          origin = new V(x, y, z);
        const palette = s.color === 0x45476f ? "indigo" : "jade";
        const house = timberHouse(scene, phys, origin, palette, s.title);
        house.root.name = id;
        const region: Region = {
          id,
          packId: "windstars.base",
          entryId: id + ".entry",
          name: s.title,
          layer,
          data: "",
          questId: id + ".beacon",
          body: { kind: "timber-inn", plot: id, palette, letter: "" },
        };
        const point = {
          id: region.entryId,
          title: s.title,
          at: origin.clone().add(new V(0, 0, 9)),
          region,
          layer,
        };
        const gem = new T.Group();
        gem.visible = false; // no quest or reward in editor houses
        this.structures.push({ point, origin, house, gem });
        this.origins.set(id, origin);
      }
    }
    for (const f of layout.features)
      if (f.kind === "mark") {
        const [x, y, z, layer] = f.points[0];
        this.markers.push({
          id: networkId(f.id),
          title: f.title,
          layer,
          at: new V(x, y, z),
        });
      }
    for(const s of diveSites){
      const at=new V(...s.at);
      if(pool(at))this.markers.push({id:s.key,title:s.title,at,layer:s.layer});
    }
    for (const { id, title, x, y, z, layer } of stations)
      this.markers.push({ id, title, at: new V(x, y, z), layer });
    for (const f of layout.features)
      if (["tunnel", "portal", "island", "lift"].includes(f.kind)) {
        const [x, y, z] = f.points[0];
        this.origins.set(networkId(f.id), new V(x, y, z));
      }
    this.ferry = skyPass(scene, phys, hall);
    connections(scene, phys);
    if(import.meta.env.VITE_WS_M02_SHAFT_PIN){
      phys.fitNextMineShell(()=>{
        const mesh=scene.getObjectByName("network/rock");
        if(!(mesh instanceof T.Mesh))throw Error("Missing continuous cave shell before fitting an adit");
        return {...patchMineRock(mesh),bound:recordMineRock};
      });
    }
    this.drip = excavation(scene, phys);
    galleries(scene, phys);
    skyways(scene, phys, regions);
    this.cavern = caverns(scene, phys, collection);
    this.origins.set(belowIds["L-1"], new V(-144, -9.7, -90));
    this.origins.set(belowIds["L-2"], new V(-144, -26, -145));
    const home: Region = {
      id: homeId,
      packId: "windstars.base",
      name: "听风楼",
      layer: "L0",
      entryId: homeId + ".entry",
      data: "",
      questId: homeId + ".beacon",
      body: {
        kind: "timber-inn",
        plot: homeId,
        palette: "indigo",
        letter:
          "穿过银月林的石门，沿铜轨而下。湖底石幕下有一条通往星泉的水道。",
      },
    };
    for (const region of [...regions, home]) {
      const body = region.body;
      let origin: T.Vector3, gem: T.Group, house: House | undefined;
      if (body.kind === "sky-terrace") {
        origin = new V(body.x, body.y, body.z);
        gem = terrace(scene, phys, hall, body, region.id);
      } else {
        const plot = region === home ? lodge : plots.get(body.plot)!;
        origin = new V(plot.x, plot.y, plot.z);
        house = timberHouse(scene, phys, origin, body.palette, region.name);
        house.root.name = region.id;
        gem = group(scene, origin.x - 2.4, origin.y + 4.91, origin.z - 2.96);
        mesh(
          gem,
          new T.OctahedronGeometry(0.18),
          new T.MeshBasicMaterial({ color: 0xffe8a5 }),
        ).scale.y = 1.55;
        glow(gem, 0, 0, 0, 1.24, 0xffdb78);
      }
      gem.visible = !save.quests.includes(region.questId);
      const point: Point = {
        id: region.entryId,
        title: region.name,
        layer: region.layer,
        at: origin.clone().add(new V(0, 0.1, house ? 9 : 5)),
        region,
      };
      this.origins.set(region.id, origin);
      const place = { point, origin, house, gem };
      this.structures.push(place);
      if (region === home) continue;
      this.places.push(place);
      this.points.push(point);
    }
  }
  local(p: T.Vector3) {
    return this.structures.find(({ origin, house, point }) => {
      const d = p.y - origin.y,
        body = point.region.body;
      return house
        ? Math.abs(p.x - origin.x) < 7.4 &&
            Math.abs(p.z - origin.z - 0.9) < 7.32 &&
            d > -0.5 &&
            d < 10
        : body.kind === "sky-terrace" &&
            d > -0.5 &&
            d < 12 &&
            Math.hypot(p.x - origin.x, p.z - origin.z) < body.r + 0.12;
    });
  }
  label(p: T.Vector3) {
    const place = this.local(p);
    if (!place) {
      for (const c of this.phys.carriers)
        if (c.aboard(p) || c.supported(p)) return c.label;
      const sky = terraceAt(p);
      if (sky) return sky.title;
      const station = stations.find(
        (s) => Math.hypot(p.x - s.x, p.y - s.y, p.z - s.z) < 3,
      );
      if (station) return station.title;
      if (Math.abs(p.y - 112) < 6 && Math.hypot(p.x - 171, p.z + 208) < 9.3)
        return "天衡台";
      if (
        Math.abs(p.y - ridgeY) < 5 &&
        p.x > 137 &&
        p.x < 160 &&
        Math.abs(p.z + 140) < 6
      )
        return "听云栈道";
      const dive=siteAt(p);
      if(dive&&pool(p))return dive.title;
      const link = underground(p);
      if (link)
        return (
          layout.features.find((f) => f.id === link.id)?.title || "地下廊道"
        );
      if (this.simulationDepth(p) && !depthRegion(p)) return "望台南侧步道";
      const stratum = depthRegion(p);
      if (stratum === "L-1")
        return p.z > -74 ? "月脉矿道" : p.z > -95 ? "辉晶洞窟" : "沉钟遗迹";
      if (stratum === "L-2")
        return p.z < -187 ? "星泉密殿" : pool(p) ? "潜星水道" : "夜镜地湖";
      return districtAt(p.x, p.z)?.title ?? "";
    }
    const dy = p.y - place.origin.y;
    return (
      place.point.title +
      (place.house
        ? dy >= 6.8
          ? " · 屋顶"
          : dy > 3.38
            ? " · 二层"
            : " · 一层"
        : "")
    );
  }
  private depthSample?:{x:number;y:number;z:number;layer:Layer|null};
  beginDepthFrame(){this.depthSample=undefined;}
  simulationDepth(p:T.Vector3):Layer|null{
    const old=depthRegion(p);
    if(old||import.meta.env.VITE_WS_M02_DISCOVERY_WALK_TEST!=="1")return old;
    const sample=this.depthSample;
    if(sample&&p.x===sample.x&&p.y===sample.y&&p.z===sample.z)return sample.layer;
    const layer=this.discoveryFloor(p)!==null?DISCOVERY_FOOT_ANCHOR.layer:null;
    this.depthSample={x:p.x,y:p.y,z:p.z,layer};
    return layer;
  }
  inside(p: T.Vector3) {
    return !!this.simulationDepth(p) || !!this.local(p)?.house?.inside(p);
  }
  private discoveryFloor(p:T.Vector3) {
    // Old identities retain priority wherever their original footprint exists.
    if (below(p) || underground(p) || this.local(p)) return null;
    return discoveryFootGround(this.phys,p);
  }
  layer(p: T.Vector3): Layer {
    const local = this.local(p);
    if (local) return local.point.layer;
    const ride = this.phys.carriers.find(
      (c) => (c.aboard(p) || c.supported(p)) && c.line,
    );
    if (ride?.line) return ride.line.points[ride.closest()][3];
    const sky = terraceAt(p);
    if (sky) return sky.points[0][3];
    if (this.discoveryFloor(p)!==null) return DISCOVERY_FOOT_ANCHOR.layer;
    const cavern = depthRegion(p);
    if (cavern) return cavern;
    if (districtAt(p.x, p.z) && Math.abs(p.y - ground(p.x, p.z)) < 2.25)
      return "L0";
    return p.y > 93 || area(p.x, p.z, p.y) === 2
      ? "L+2"
      : p.y > 30
        ? "L+1"
        : "L0";
  }
  identify(p: T.Vector3) {
    if (
      this.origins.has(westSpur) &&
      p.x >= 105.4 &&
      p.x <= 134 &&
      Math.abs(p.z + 132) < 1.9 &&
      Math.abs(p.y - 112) < 2
    )
      return westSpur;
    const link = underground(p) ?? terraceAt(p);
    if (link) return networkId(link.id);
    if (this.discoveryFloor(p)!==null) return DISCOVERY_FOOT_ANCHOR.region;
    const d = districtAt(p.x, p.z);
    if (d && !this.local(p) && !below(p) && this.layer(p) === "L0")
      return networkId(d.id);
    return (
      this.local(p)?.point.region.id ??
      below(p) ??
      SITE_IDS[area(p.x, p.z, p.y)]
    );
  }
  locate(p: T.Vector3, yaw: number): Location {
    for (const c of this.phys.carriers)
      if (c.aboard(p) || c.supported(p)) {
        p = c.berth();
        break;
      }
    const region = this.identify(p),
      offset = region===DISCOVERY_FOOT_ANCHOR.region ? new V(...DISCOVERY_FOOT_ANCHOR.origin) : this.origins.get(region) ?? zero;
    return {
      region,
      layer: this.layer(p),
      xyz: [p.x - offset.x, p.y - offset.y, p.z - offset.z],
      yaw,
    };
  }
  restore(location: Location) {
    // No registration in origins/points, and no navigation, quest or travel
    // entry. Only a validated position in the private save copy can restore.
    if(location.region===DISCOVERY_FOOT_ANCHOR.region){
      if(location.layer!==DISCOVERY_FOOT_ANCHOR.layer||!Number.isFinite(location.yaw))return null;
      const p=new V(...DISCOVERY_FOOT_ANCHOR.origin).add(new V(...location.xyz));
      const y=this.discoveryFloor(p);
      if(y===null||!withinWorld(p.x,p.z))return null;
      p.y=y;
      return this.phys.canStand(p)?p:null;
    }
    const origin = this.origins.get(location.region);
    if (!origin) {
      // The optional west bridge is removed atomically with its island.
      // A save on either side returns to the permanent east landing.
      if (
        location.region === westSpur &&
        location.layer === "L+2" &&
        this.origins.has(networkId("iris"))
      ) {
        const safe = new V(137, 112, -132);
        return this.phys.canStand(safe) ? safe : null;
      }
      return null;
    }
    const p = origin.clone().add(new V(...location.xyz));
    // An old surface save still addresses the pre-expansion site. Reproject
    // only within a new survey and only if the original site ID matches.
    const legacy =
      oldWorld(p.x,p.z) &&
      location.layer === "L0" &&
      SITE_IDS[area(p.x, p.z, p.y)] === location.region &&
      !!districtAt(p.x, p.z);
    if (legacy) p.y = ground(p.x, p.z);
    let reprojected = false;
    if (!legacy && riverPass && (location.layer === "L+1" || location.layer === "L0")) {
      // A new physical rail may obstruct an old slab edge. Only project
      // blocked contacts inward; all valid local positions stay untouched.
      const timber = location.layer === "L0" && location.region === SITE_IDS[6]
        ? riverPass.restoredDeck(p.x,p.z,p.y)
        : undefined;
      if (timber && !this.phys.canStand(p)) {
        // At an oblique guard rail Y varies across the old slab. Re-read
        // the exact triangle under the new footprint, not its axis height.
        p.set(timber[0], this.phys.surface(timber[0],timber[1],timber[2]), timber[2]);
      } else {
        // Only an old dry ground contact with the same site identity may
        // follow grading. Do not move an airborne, swimming or lifted save.
        const y = riverPass.restoredGround(p.x,p.z,p.y);
        const id = districtAt(p.x,p.z)?.id;
        if (y !== undefined &&
            (id ? networkId(id) : SITE_IDS[area(p.x,p.z,p.y)]) === location.region &&
            location.layer === (id || p.y <= 30 ? "L0" : "L+1") &&
            !pool(p) && !this.phys.canStand(p)) {
          // A new tree can occupy exactly the old standing point. Only
          // use an adjacent patch of the same layer and site, after real
          // capsule, water and terrain support checks. No general warp.
          const ring = riverPass.rootSpace(p.x,p.z,p.y);
          p.y = y;
          if (ring.length && !this.phys.canStand(p)) {
            for (const [u,level,v] of ring) {
              const q = new V(u, level, v);
              if (withinWorld(u,v) && this.identify(q) === location.region &&
                  this.layer(q) === location.layer && !pool(q) && this.phys.canStand(q) &&
                  Math.abs(this.phys.surface(u,level,v)-level) < .05) {
                p.copy(q);
                break;
              }
            }
          }
          reprojected = true;
        }
      }
    }
    if (
      !withinWorld(p.x,p.z) ||
      p.y > 151 ||
      p.y < -34 ||
      (p.y < -10 && !below(p) && !pool(p)) ||
      (this.layer(p) !== location.layer && !(reprojected && this.layer(p) === "L0")) ||
      (!legacy && this.identify(p) !== location.region)
    )
      return null;
    const wet=pool(p);
    const swimming=!!wet && p.y < wet.surfaceY-.08;
    if (!this.phys.canStand(p, swimming)) return null;
    if (swimming) return p;
    p.y = this.phys.surface(p.x, p.y, p.z);
    return p;
  }
  private collect(place: Place, message: string) {
    if (record(this.save.quests, place.point.region.questId)) {
      record(this.save.items, place.point.region.questId + ".reward");
      place.gem.visible = false;
      this.persist();
      chime();
    }
    this.announce(message);
  }
  interact(p: T.Vector3): Interaction | undefined {
    for (const c of this.phys.carriers) {
      const ride = c.interact(p);
      if (ride) return ride;
    }
    const place = this.structures.find(
      (t) => t.house && p.distanceToSquared(t.origin) < 16 ** 2,
    );
    if (!place?.house) return;
    const { origin, house, point } = place;
    const x = p.x - origin.x,
      y = p.y - origin.y,
      z = p.z - origin.z;
    if (Math.abs(y) < 1.35 && Math.hypot(x, z - 5.42) < 2.6)
      return {
        prompt: house.opened ? "合上木门" : "推开木门",
        action: () => {
          if (!house.toggleDoor(p)) this.announce("先离开门槛");
          else this.announce(house.opened ? "右侧木梯通往阁楼" : "木门已合上");
        },
      };
    const data = point.region.body;
    if (data.kind !== "timber-inn") return;
    if (
      data.letter &&
      Math.abs(y - STOREY) < 1.2 &&
      Math.hypot(x + 2.4, z + 2.96) < 2.35
    )
      return {
        prompt: place.gem.visible ? "收取旅人的信" : "重读旅人的信",
        action: () => this.collect(place, data.letter),
      };
    if (Math.abs(y) < 1.2 && Math.hypot(x + 3.32, z + 0.94) < 2.18)
      return {
        prompt: house.lit ? "熄灯" : "点灯",
        action: () =>
          this.announce(house.toggleLamp() ? "灯火初明" : "灯火已熄"),
      };
  }
  tick(p: T.Vector3) {
    const swimming=!!pool(p);
    if (this.phys.grounded || swimming)
      for (const marker of this.markers) {
        if(marker.id.startsWith(sitePrefix)?!swimming:!this.phys.grounded)continue;
        if (
          marker.at.distanceToSquared(p) < 10 &&
          this.layer(p) === marker.layer &&
          record(this.save.visits, marker.id)
        ) {
          this.persist();
          this.announce("已点亮 · " + marker.title + "  " + marker.layer);
        }
      }
    for (const place of this.structures) {
      const { point, origin, gem, house } = place;
      house?.tick(p, step);
      if (gem.visible) {
        gem.rotation.y += 0.022;
        if (!house && p.distanceToSquared(origin) < 3.24)
          this.collect(place, point.title + " · 星核已点亮");
      }
    }
    const place = this.local(p);
    if (place) {
      const id = place.point.region.id;
      const floor =
        place.house && p.y - place.origin.y >= 3.4 ? ".loft" : ".entry";
      if (record(this.save.visits, id + floor)) this.persist();
    }
  }
}
