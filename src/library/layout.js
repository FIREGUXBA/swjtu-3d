// Horizontal distances use campus coordinates, vertical dimensions use metres.
// The terrace and both wings share this section at x = ±hallHalfWidth.
export const hallHalfWidth=13.5
// Inner corner of the sign wing where the dark landing meets the glazing.
export const signReturnX=15.85,signReturnZ=-19.16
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
export const westShift=[-3.06,-2.04]
export function towerPoint(s,x,z){
  const u=(x-62.75)*towerScale,v=z-22.7,c=Math.cos(towerTurn),t=Math.sin(towerTurn)
  // The western cap ends further out and closer to the forecourt. Apply
  // its offset to the return glazing, lakeside walk and collision together.
  return [axis+s*(62.75+c*u+t*v)+(s<0?westShift[0]:0),24.7-t*u+c*v+(s<0?westShift[1]:0)]
}

// Use the lakeside corner of the low wing as the common survey point for
// the stair, the car park and the nearest wall of Teaching Building 3.
export const podiumFoot=73.22,podiumEnd=11.56
export const podiumCorner=towerPoint(1,podiumFoot,podiumEnd)
export function podiumEdge(t){
  const [x,z]=podiumCorner,u=1-t
  return [u*u*x+2*u*t*67.75+t*t*57.8,u*u*z-2*u*t*4.56-t*t*15.8]
}

// Parking-side corner. The outer radius tightens as the curtain wall turns
// towards the tower. Normal offsets keep the eave and window heads parallel.
export const bendAngle=.91-2*(.91-Math.asin((hallHalfWidth-axis)/71))/7
export function sideCurve(t,out=0){
  const [a,b]=arcPoint(1,bendAngle,71),[c,d]=towerPoint(1,62.45,10.08)
  const x1=a+7.5*Math.cos(bendAngle),z1=b+7.5*Math.sin(bendAngle)
  const x2=c-1.62,z2=d-7.56,u=1-t
  const coord=(p,q,r,s)=>u**3*p+3*t*u*u*q+3*t*t*u*r+t**3*s
  const slope=(p,q,r,s)=>u*u*(q-p)+2*u*t*(r-q)+t*t*(s-r)
  const dx=slope(a,x1,x2,c),dz=slope(b,z1,z2,d),k=out/Math.hypot(dx,dz)
  return [coord(a,x1,x2,c)+k*dz,coord(b,z1,z2,d)-k*dx]
}
