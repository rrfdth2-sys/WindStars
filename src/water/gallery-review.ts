import { studies } from "../cartography/active";
import type { XYZ } from "../cartography/water/schema";
// This is an opt-in picture of a seep from the existing high cliff wall into
// the dry ledge. It is deliberately not a WaterPlan body or a new water outlet.
export const gallerySeep = {
  id:"river-balcony-seep-review",
  points:[[-80.38,-20.24,-160.04],[-80.72,-25.86,-159.95]] as [XYZ,XYZ],
  width:1.70,
};
export const reviewGalleryFall=()=>studies.some(d=>d.caveStudy?.galleryFall==="cliff-seep-v1");
