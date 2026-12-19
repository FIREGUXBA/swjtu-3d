// Horizontal distances use campus coordinates, vertical dimensions use metres.
// The terrace and both wings share this section at x = ±hallHalfWidth.
export const hallHalfWidth=13.5
// A straight path between the central hedge and the first row of desks.
export const entranceLane=1.28
export const floorHeight=6.32
export const floors=[0, floorHeight,12.2,17.98,23.76,30.5]
export const canopy=36.36
export const towerHeight=43.45
export const walkHeight=.42
export const walkDepth=6.15
export const railInset=.09
export const columnOffset=2.52
// Coordinates relative to the hall centreline. In the lake photographs the
// centre of the roof arc is about half a bay to the left of the entrance.
export const axis=-2.17, radius=46.9
export const arcPoint=(s,a,r=radius)=>[axis+s*r*Math.sin(a),radius-r*Math.cos(a)]
export function wingPlan(s){
  const front=[[s*hallHalfWidth,0]]
  const back=[[s*hallHalfWidth,-24]]
  // Seven exposed shafts on the left, six on the right, then the return.
  for(let i=s<0?0:1;i<=7;i++)front.push(arcPoint(s,.36+i*.099))
  const start=Math.asin((hallHalfWidth-s*axis)/71)
  for(let i=1;i<front.length;i++){
    back.push(arcPoint(s,start+(.91-start)*i/(front.length-1),71))
  }
  function offset([x,z],distance){
    if(Math.abs(x)===hallHalfWidth)return [x,z+distance]
    const k=distance/Math.hypot(x-axis,radius-z)
    return [x-(x-axis)*k,z+(radius-z)*k]
  }
  return {front,back,offset}
}

// The end walls turn outwards. Keep their local tile grid, applied after
// positioning the arc, so cladding, roof frames and collision rotate together.
export const towerTurn=.34, towerScale=1.4
export function towerPoint(s,x,z){
  const u=(x-62.75)*towerScale,v=z-22.7,c=Math.cos(towerTurn),t=Math.sin(towerTurn)
  return [axis+s*(62.75+c*u+t*v),24.7-t*u+c*v]
}
