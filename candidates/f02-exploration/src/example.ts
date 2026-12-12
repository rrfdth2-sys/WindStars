import type {Catalog} from './exploration.js';
import type {Hint} from './interactions.js';
/** Synthetic test fixture. Coordinates are region-local, not verified in the live world. */
export const exampleCatalog:Catalog={id:'f02.scenic.v1',sites:[
 {id:'f02.view.inn-window',name:'驿站窗景',kind:'viewpoint',at:{region:'windstars.cloudridge-inn.west',layer:'L0',xyz:[0,3.6,2]},radius:1.2},
 {id:'f02.landmark.inn-balcony',name:'驿站露台',kind:'landmark',at:{region:'windstars.cloudridge-inn.west',layer:'L0',xyz:[0,3.6,6.1]},radius:1.2},
 {id:'f02.collect.wind-note',name:'风语便笺',kind:'collectible',at:{region:'windstars.cloudridge-inn.west',layer:'L0',xyz:[-1,3.6,1]},radius:1.0}
]};
export const exampleHints:readonly Hint[]=[{id:'f02.hint.wind-note',kind:'collect',targetId:'f02.collect.wind-note',text:'拾起风语便笺',priority:10,at:exampleCatalog.sites[2]!.at,radius:1}];
