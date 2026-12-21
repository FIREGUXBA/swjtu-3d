import {Matrix4} from 'three'
import {teachingSites} from '../teaching/sites.js'

// The tower-to-tower line and the parking aisles are on two different grids.
export const libraryScale=.85,libraryYaw=-.16
export const thirdCentre=teachingSites[3].slice(0,2),thirdApproach=[110,-61]
const q=libraryScale,c=Math.cos(libraryYaw),s=Math.sin(libraryYaw)
const ox=-6.1,oz=-9.25
export const libraryPoint=(x,z)=>[ox+q*(x*c+z*s),oz+q*(z*c-x*s)]
export const libraryLocal=(x,z)=>[((x-ox)*c-(z-oz)*s)/q,((z-oz)*c+(x-ox)*s)/q]
export const parkingYaw=teachingSites[3][2]-Math.PI
const pc=Math.cos(parkingYaw),ps=Math.sin(parkingYaw)
export const sitePoint=(x,z)=>[52.5+x*pc+z*ps,4+z*pc-x*ps]
export function libraryXYZ(x,y,z){
  const [a,b]=libraryPoint(x,z)
  return [a,y*q,b]
}
export const libraryPose=([x,z,...target])=>[...libraryPoint(x,z),...libraryXYZ(...target)]
export const libraryMatrix=new Matrix4().makeRotationY(libraryYaw).multiply(new Matrix4().makeScale(q,q,q)).setPosition(ox,0,oz)
export const libraryInverse=libraryMatrix.clone().invert()
