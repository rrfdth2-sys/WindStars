// Measured near views, existing access ways and a point outside both tiles.
// Coordinates are world metres. All captures share the same projection.
export type XYZ=[number,number,number]
const pose=(name:string,tile:string,eye:XYZ,aim:XYZ)=>({name,tile,eye,aim})
export const projection={fov:54,near:.07,far:120,width:960,height:540}
export const views=[
 pose('fold-detail','mica-brow',[-108.5,-8.10,-94.5],[-109.24,-6.39,-98.95]),
 pose('fold-centre','mica-brow',[-113.8,-8.10,-93.2],[-111.92,-5.97,-99.1]),
 pose('fold-entry','mica-brow',[-121.8,-8.10,-91],[-112.4,-6.28,-99.1]),
 pose('iron-detail','copper-slit',[-93.3,-8.10,-100.15],[-89.5,-7.49,-100.86]),
 pose('iron-entry','copper-slit',[-92,-8.10,-95.4],[-89.6,-7.8,-100.5]),
 pose('outside','none',[-106,-17.96666667,-141],[-106,-16.174,-137])
]
export const pan=Array.from({length:9},(_,i)=>pose('west-pan-'+i,'mica-brow',
 [-127.18+i*.38,-8.1,-91.04],[-116.4+1.32*i,-6.12,-98.7]))
