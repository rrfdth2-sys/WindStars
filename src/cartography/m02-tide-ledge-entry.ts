import r from "../../studio/examples/m02/tide-ledge.route.json";
import e from "../../studio/examples/m02/tide-ledge.earthwork.json";
import {openSurveyedBranch,type BranchHost} from "./m02-regional-branch";
export async function openM02WorldRail(host:BranchHost,bind=false){
 return openSurveyedBranch(host,r,e,"m02.tide-ledge","53a7fa6607fdf330342622121c2a575f4d151f1fd4c7330f3473d2365d24e03a",bind);
}
