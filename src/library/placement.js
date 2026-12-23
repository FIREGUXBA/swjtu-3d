import {Matrix4} from 'three'
import {registration} from '../survey.js'
import {teachingSites} from '../teaching/sites.js'

// The tower-to-tower line and the parking aisles are on two different grids.
export const libraryScale=.85,libraryYaw=-.16
export const thirdApproach=[110,-61]
const ox=-6.1,oz=-9.25,q=libraryScale
const library=registration(0,0,ox,oz,libraryYaw,q)
export const {point:libraryPoint,local:libraryLocal}=library
// The library model scales its vertical dimensions as well as its plan.
export const libraryXYZ=(x,y,z)=>library.xyz(x,y*q,z)
export const libraryPose=([x,z,...target])=>[...libraryPoint(x,z),...libraryXYZ(...target)]
export const parkingYaw=teachingSites[3][2]-Math.PI
export const sitePoint=registration(0,0,52.5,4,parkingYaw).point
export const libraryMatrix=new Matrix4().makeRotationY(libraryYaw).multiply(new Matrix4().makeScale(q,q,q)).setPosition(ox,0,oz)
export const libraryInverse=libraryMatrix.clone().invert()
