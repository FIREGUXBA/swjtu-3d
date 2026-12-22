// Looking from the library towards Teaching 1, positive offsets are on the right.
// Use the same perpendicular offsets for the two walks, planting and traffic.
export const pitch=Math.atan(.104),brickLeft=5.52,brickRight=11.29
export const bedLeft=-1.38,walkLeft=-3.89
export const avenueZ=(x,d=0)=>-58.6-.104*x+d/Math.cos(pitch)
export function avenuePoint(station,d){
  const x=station+Math.sin(pitch)*d
  return [x,avenueZ(x,d)]
}
