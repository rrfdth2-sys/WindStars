import type * as T from "three";
import type {RailVec} from "../../src/cartography/rail-line";
export type ShaftAditCut={start:number;source:RailVec[];faces:RailVec[][]};
export function fitShaftAdit(three:typeof T,original:T.Mesh,patch:readonly ShaftAditCut[]):
 {removed:number;retainedTriangles:number;appended:number;undo:()=>void};
