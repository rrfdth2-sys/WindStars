import type { Field } from "../../src/cartography/region";
import { baseWater, surveyedBed } from "../../src/cartography/water/map";
import {
  checkTributary,
  type Tributary,
} from "../../src/cartography/water/tributary";
import type { ExteriorDesign } from "./exterior";

export function compileTributary(e: ExteriorDesign, field: Field): Tributary {
  if (!e.s4 || !e.channel) throw Error("No opt-in tributary");
  const c = e.channel;
  const survey: Tributary = {
    ...e.s4,
    id: c.id,
    flowTo: c.flowTo,
    points: c.points,
    sections: c.sections.map((q) => [
      q.bedY,
      q.bottomWidth_m + 2 * q.sideSlope * q.bankfullDepth_m,
      q.bankfullDepth_m,
    ]),
  };
  const { target } = checkTributary(survey, e, field, baseWater);
  const [x, , z] = target.points[0],
    old = surveyedBed(target, x, z);
  if (
    old === undefined ||
    !Number.isFinite(old) ||
    Math.abs(old - c.sections.at(-1)!.bedY) > 0.01
  )
    throw Error("Trial bed misses receiving terrain");
  return survey;
}
