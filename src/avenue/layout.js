import {gateRoad} from '../plan.js'

// Looking from the library towards Teaching 1, positive offsets are on the right.
// Use the same perpendicular offsets for the two walks, planting and traffic.
export const pitch=Math.atan(.104),brickLeft=5.52,brickRight=11.29
export const bedLeft=-1.38,walkLeft=-3.89
export const avenueZ=(x,d=0)=>-58.6-.104*x+d/Math.cos(pitch)
export function avenuePoint(station,d){
  const x=station+Math.sin(pitch)*d
  return [x,avenueZ(x,d)]
}

export function gateLine(x){
  const i=gateRoad.findIndex(p=>p[0]>x)
  const [a,b]=gateRoad[i-1],[u,v]=gateRoad[i],slope=(v-b)/(u-a)
  return {z:b+(x-a)*slope,slope}
}

export const railZ=x=>-114.46-(x-412)*Math.tan(.047)

export function gatePoint(x,offset=0){
  const {z,slope}=gateLine(x),d=offset/Math.hypot(1,slope)
  return [x-slope*d,z+d]
}

// Break the planted verge at the crossing, the museum and the turning walk.
export const gateBeds=[[417,424],[426,434],[436,443],[450,459.6],[462.4,474.8],[477.2,485.2]]
