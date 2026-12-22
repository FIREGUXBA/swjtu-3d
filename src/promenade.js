import {libraryPoint,libraryLocal,libraryScale,libraryYaw} from './library/placement.js'

// Digitised from the green on the flagstaff side of the library plaza.
// Keep the two straight centre lines in one place for people, trees and map.
const slope=.215,walkOffsetX=16.54
export const lawnX=z=>35.2-(z+211.7)*slope
export const walkX=(side,z)=>lawnX(z)+walkOffsetX*side
export const walkYaw=-Math.atan(slope)
export const flagZ=-211.7,flagX=lawnX(flagZ)
const cos=Math.cos(walkYaw)
export const walkNormalOffset=walkOffsetX*cos
// Intersect each long joint with the transverse course at the library.
export function plazaJoint(offset){
  const [x,z]=libraryPoint(0,-60)
  const d=(offset-(x-lawnX(z))*cos)/Math.cos(libraryYaw-walkYaw)
  return [x+d*Math.cos(libraryYaw),z-d*Math.sin(libraryYaw)]
}
export const longWalks=[-1,1].map(side=>{
  const start=side<0?-72:-74,end=side<0?-216:-210
  const z=(start+end)/2
  return {side,x:walkX(side,z),z,angle:walkYaw,length:(start-end)/cos,start,end}
})
export const shortWalks=[-1,1].map(side=>{
  const [x,z]=libraryPoint(21.72*side,side<0?-34.2:-37.2)
  return {side,x,z,angle:libraryYaw,length:(side<0?14.7:20.7)*libraryScale}
})
// Stop both planter rows short of the lateral road. The breaks follow the
// local direction of each walk and also split the seasonal paving and petals.
const flowerBeds=longWalks.flatMap(path=>{
  const crossing=path.side<0?-132.7:-126.3
  return [[path.start,crossing+3.3],[crossing-3.3,path.end]].map(([a,b])=>{
    const z=(a+b)/2
    return {x:walkX(path.side,z),z,angle:walkYaw,length:(a-b)/cos}
  })
})
export const lanes=[...flowerBeds,...shortWalks]
export function onLane(path,u,v){
  const c=Math.cos(path.angle),s=Math.sin(path.angle)
  return [path.x+c*u+s*v,path.z-s*u+c*v]
}
export function flowerWalk(x,z){
  if(z< -212||z> -25)return false
  const [u,v]=libraryLocal(x,z)
  if(v>=-48&&v<=-26)return Math.abs(Math.abs(u)-21.72)<3.2
  return z< -72&&Math.abs(Math.abs(x-lawnX(z))-walkOffsetX)<3.5
}
// This interaction is local. A landmark selection, aerial camera or flyover
// on its own must never reveal the season control.
export function byLibrary(nav,p){
  if(!nav.walking||nav.flying||p.y>4.3||p.z> -23.35||p.z< -81)return false
  const [x,z]=libraryLocal(p.x,p.z)
  if(z>=-23.35)return false
  if(z> -51)return Math.abs(x)<=26
  if(p.z>=-71)return p.x>=-26&&p.x<=36
  return p.x>=walkX(-1,p.z)-3.2&&p.x<=walkX(1,p.z)+3.2
}
export const bloomSpot={
  name:'图书馆前广场',short:'馆前广场',plaza:true,
  pin:[lawnX(-77),5,-77],view:[-14,31,-104,4,2.7,-62],
  walk:[walkX(1,-78),-78,walkX(1,-96),4.25,-96],
  note:'两条步道沿草坪通往旗台。沿途经过广场、绿篱和草坪，回望时可以看到图书馆。'
}
