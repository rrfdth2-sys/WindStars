export type XYZ=[number,number,number]
export type XZ=[number,number]
export type Glyph="pinion"|"feather"|"fan"|"eye"
export type TrailStop={
  key:string
  name:string
  hint:string
  at:XYZ
  radius:number
  glyph:Glyph
  region:string
}
export type Plant={
  model:"Flower_3_Group"|"Fern_1"
  xyz:XYZ
  yaw:number
  scale:number
  tint:number
}
export type Wing={
  plot:number
  pivot:XYZ
  center:XYZ
  side:1|-1
  span:number
  socket:number
}
export type Trail={
  id:string
  title:string
  layer:"L0"
  tile:number
  seed:number
  stops:TrailStop[]
  reward:string
  sight:XYZ
  wings:Wing[]
  plants:Plant[]
  chips:[number,number,number][]
}
