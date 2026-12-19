import {Matrix4} from 'three'
import {podiumCorner} from './layout.js'

// Registration against the fixed west wall of Teaching 3. In the overhead
// imagery the line between the end screens turns ~15.5° from the parking
// grid and spans ~107 campus units (125.5 in the detailed local model).
export const libraryScale=.85,libraryYaw=-.27
export const thirdCentre=[125,-13],thirdApproach=[125,-57]
const cornerX=thirdCentre[0]-25-41.5,cornerZ=thirdCentre[1]+14.5
const q=libraryScale,c=Math.cos(libraryYaw),s=Math.sin(libraryYaw)
const [u,v]=podiumCorner
const ox=cornerX-q*(u*c+v*s),oz=cornerZ-q*(v*c-u*s)
export const libraryPoint=(x,z)=>[ox+q*(x*c+z*s),oz+q*(z*c-x*s)]
export const libraryLocal=(x,z)=>[((x-ox)*c-(z-oz)*s)/q,((z-oz)*c+(x-ox)*s)/q]
export const sitePoint=(x,z)=>[cornerX+x,cornerZ+z]
export function libraryXYZ(x,y,z){
  const [a,b]=libraryPoint(x,z)
  return [a,y*q,b]
}
export const libraryPose=([x,z,...target])=>[...libraryPoint(x,z),...libraryXYZ(...target)]
export const libraryMatrix=new Matrix4().makeRotationY(libraryYaw).multiply(new Matrix4().makeScale(q,q,q)).setPosition(ox,0,oz)
export const libraryInverse=libraryMatrix.clone().invert()
