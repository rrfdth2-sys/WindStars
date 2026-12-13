// Determine the nearest laterally-adjoining actual wall of the old metre
// grid. Both the authoring guard and shared shell use the same rule.
// No save data/inferred safe-point positions, no wall through a portal.
import { cellAt, openJoin } from "./cells";
type Cell = NonNullable<ReturnType<typeof cellAt>>;
export function wallMount(x: number, z: number, allows: (c: Cell) => boolean) {
  let hit: { dx: number; dz: number; distance: number } | undefined;
  for (const [dx,dz] of [[1,0],[0,1],[-1,0],[0,-1]]) {
    for (let n=0;n<3;n++) {
      const c=cellAt(x+dx*n,z+dz*n);
      if (!c || c.open || !allows(c)) break;
      if (cellAt(c.x+dx,c.z+dz)) continue;
      if (openJoin(c,dx)) break;
      const distance = (c.x + Number(dx>0)-x)*dx + (c.z + Number(dz>0)-z)*dz;
      if (distance <= 2.15 && (!hit || distance < hit.distance))
        hit = {dx,dz,distance};
      break;
    }
  }
  return hit;
}
