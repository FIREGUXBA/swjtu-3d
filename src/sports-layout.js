import {localUnits, METRES} from './scale.js'

// The registration image stores x and z at four pixels per scene unit.
// Angles here follow the image, clockwise from +x toward +z.
export const mainTrack={name:'南区体育场',x:-29.5,z:214.7,angle:.326}
export const southTrack={name:'南区运动场',x:495.8,z:250,angle:.586}

const trackUnit=localUnits(mainTrack.name)*METRES
export const trackLaneWidth=1.22/trackUnit
export const trackStraight=84.39/(2*trackUnit)
export const trackKerb=(400-4*trackStraight*trackUnit)/(2*Math.PI*trackUnit)-.30/trackUnit

export function sportsPoint({x,z,angle},u,v) {
  const c=Math.cos(angle),s=Math.sin(angle)
  return [x+c*u-s*v,z+s*u+c*v]
}
