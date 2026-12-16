import r from "../../studio/examples/m02/silver-ridge.route.json";
import e from "../../studio/examples/m02/silver-ridge.earthwork.json";
import {openSurveyedBranch,type BranchHost} from "./m02-regional-branch";
export async function openM02WorldRail(host:BranchHost,bind=false){
 return openSurveyedBranch(host,r,e,"m02.silver-ridge","4575829d42b1f5e907e7481d341862c3d6d603ab59cb23cff1e381ff77c0d8bd",bind);
}
