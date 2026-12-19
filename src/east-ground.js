import {Shape, ShapeGeometry, Vector2} from 'three'
import {band,ribbon} from './ground.js'
import {zhixing} from './plan.js'

// East Gate survey frame. The u-axis follows the adjoining stretch of Zhixing Road.
export const eastYaw=-Math.atan2(43,235)
const c=Math.cos(eastYaw),s=Math.sin(eastYaw)
export const eastOrigin=[47,-222]
export const eastPoint=(u,v)=>[eastOrigin[0]+c*u+s*v,eastOrigin[1]-s*u+c*v]

// Use a single surveyed edge for each bend, splay and terrace. The material
// still goes through the kit so the surface uses the campus palette.
export function eastSurface(q,points,color,y){
  const contour=new Shape(points.map(([x,z])=>new Vector2(x,-z)))
  const geometry=new ShapeGeometry(contour).rotateX(-Math.PI/2)
  const uv=geometry.attributes.uv
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/8,uv.getY(i)/8)
  const part=q.box(0,y,0,1,1,1,color)
  part.geometry=geometry
  return part
}

const asphalt='#777e80', pavement='#b3b5af', concrete='#cbc8bf', soil='#a98a62'

// Third coordinate is the tangent setback in metres. Keep surveyed straight
// edges intact between bends, including the narrow K8 service passage.
function rounded(points){
  return points.flatMap(([x,z,r],i)=>{
    if(!r)return [[x,z]]
    const tangent=([u,v])=>{
      const t=Math.min(.49,r/Math.hypot(u-x,v-z))
      return [(u-x)*t,(v-z)*t]
    }
    const [ax,az]=tangent(points[(i+points.length-1)%points.length])
    const [bx,bz]=tangent(points[(i+1)%points.length])
    return Array.from({length:7},(_,j)=>{
      const a=(1-j/6)**2,b=(j/6)**2
      return [x+a*ax+b*bx,z+a*az+b*bz]
    })
  })
}

// Project the actual northern kerb into the survey frame. Vehicle mouths
// open through the gutter. Pedestrian fans stop within the footway.
const edge=band(zhixing,w=>-w/2,0).slice(0,zhixing.length).map(([x,z])=>{
  x-=eastOrigin[0];z-=eastOrigin[1]
  return [c*x-s*z,s*x+c*z]
})
function kerb(u){
  const i=edge.findIndex(([x])=>x>=u)
  const [x,z]=edge[i-1],[a,b]=edge[i]
  return z+(u-x)*(b-z)/(a-x)
}
function approach(f,u,v,width,vehicle=false){
  const r=vehicle?3:1.15
  const side=sign=>{
    const x=u+sign*width/2
    return Array.from({length:9},(_,j)=>{
      const t=j/8,a=x+sign*r*t*t
      return [a,kerb(a)+(vehicle ? .12 : -1.15)-r*(1-t)**2]
    })
  }
  f.ground([[u-width/2,v],...side(-1),...side(1).reverse(),[u+width/2,v]],
    vehicle?asphalt:concrete,vehicle?-.002:-.015)
}

export function teachingGround(f){
  const {ground,land}=f
  // Service ring behind K1–K5 and its transverse loading courts.
  // The outer north-south lane is already built by contextRoads[6].
  // The concrete cross lane runs below the asphalt mouths at K2 and K5.
  ground(rounded([[-172,-137],[-170.9,-128,6],[-46,-128,3],[-46,-119.4,3],
    [-130,-120.5],[-171.5,-121,6],[-172.6,-112],[-175,-112],[-174,-137]]),concrete,-.017)
  ground(rounded([[-148,-124],[-141,-121,5],[-143,-49],[-145,-23],[-145,-10,4],
    [-141,-7,3],[-133,-7],[-133,-10,2],[-136,-16,4],[-136,-45,4],
    [-131,-52,4],[-130,-62,4],[-132,-69],[-129.9,-90.6],[-129,-119,2],[-126,-124]]),asphalt,-.007)
  approach(f,-137,-7,8,true)
  ground(rounded([[-89,-124],[-83,-121,4],[-83,-81],[-84,-30,3],[-74,-30,3],
    [-74,-66,4],[-65,-72,4],[-67,-103],[-66,-124,2]]),asphalt,-.008)
  ground(rounded([[-174,-79],[-171,-77.5,1],[-142,-77.5],[-132,-90],[-78,-90],[-78,-81],
    [-131,-81],[-140,-68],[-171,-68,2],[-174,-66]]),concrete,-.027)
  ground([[-137,-61],[-78,-61],[-78,-50],[-136,-50]],concrete,-.011)
  ground(rounded([[-75,-77],[-51,-77,2],[-51,-72,1],[-44,-72],[-44,-68.2],
    [-75,-69.7]]),concrete,-.013)
  ground(rounded([[-49,-125],[-37,-125,4],[-38,-72],[-40,-29,4],[-44,-25,3],
    [-49,-25],[-45,-36,4],[-45,-120,3],[-49,-120]]),pavement,-.012)
  ground(rounded([[-160,-7],[-140,-7],[-140,5],[-150,13,3],[-161,8,4],[-164,2,4]]),concrete,-.013)
  ground(rounded([[-118,-39],[-109,-39],[-109,-21,3],[-90,-21],[-90,-10],
    [-111,-9,3],[-111,-25,3],[-118,-25]]),concrete,-.013)
  ground(rounded([[-94,-31],[-71,-31],[-71,-33],[-49,-33],[-43,-35,3],[-40,-33],
    [-40,-26,3],[-49,-26,3],[-54,-14,3],[-65.35,-13,2],[-71,-26,3],[-94,-26]]),concrete,-.009)
  approach(f,-60.2,-17,4.2)
  ground(rounded([[-72,-30,1],[-49,-30,1],[-49,-21.1,1],[-72,-21.1,1]]),'#d1c6b0',-.006)
  for(const u of [-68,-62,-56,-50])f.path(u,-30,u,-21.2,.19,'#cbc5b9',-.004)
  for(const v of [-28,-23.3])f.path(-72,v,-49,v,.19,'#cbc5b9',-.004)
  approach(f,-42,-30,4.3)
  land(-64,-128,34,4.2,concrete,-.01)
  // The pale transverse strip continues across the two dark lane mouths.
  ground([[-161,-124.1],[-124.3,-123.6],[-42.6,-121.8],[-42.4,-120.3],
    [-123.9,-121.7],[-160.6,-122.1]],concrete,-.005)
}

export function laboratoriesGround(f){
  const {ground,land,path}=f
  // Paved aisles, loading apron and the curved forecourt beside K8.
  ground(rounded([[54,-120,5],[142,-120,5],[142,-76,3],[147,-73],[132,-73],[137,-76,3],
    [137,-115,3],[63,-115,4],[63,-26.5,4],[70,-24],[52,-24],[55,-31,4],
    [50.3,-41.7,3],[49.5,-77.9],[50.2,-114.4,3]]),asphalt,-.003)
  // The retained research centre occupies part of the older service lane.
  // Taper into the passage between its entrance apron and the end of K8.
  ground(rounded([[95,-76,5],[111,-75.6,2],[113,-74.35,1],[129,-74.35,1],[132,-75.7,2],
    [166,-75.7,4],[171,-74.2,2],[176,-70.7,2],[192.8,-70.7,3],[193,-95,4],[185,-98],
    [185,-105],[192.4,-105,2],[196.5,-97,4],[196.5,-80],[195,-64],[194,-17],[188,-17],[188.5,-69.1,2],
    [177,-69.1],[172,-69.3],[161,-70.3,4],[161,-23,3],[166,-21],[153,-21],
    [155.5,-24,2],[155.5,-70.3,4],[101,-70.6,5],[101,-25,3],[107,-22],
    [89,-24],[95,-28,3]]),asphalt,-.004)
  for(const [u,v,w,d] of [[78,-51,36,52],[128.4,-47.7,58,48],[174.8,-46.7,31,48.4]])land(u,v,w,d,pavement,-.012)
  for(const [u,v,w] of [[121,-76.1,15.4],[133,-24.55,15.6],[177.3,-22.42,13.1]])land(u,v,w,3,concrete,-.001)
  ground(rounded([[190,-65],[199,-65,4],[212,-59,5],[219,-46,6],[218,-41,3],
    [210,-27,4],[205,-25,3],[190,-25]]),'#d1c6b0',-.009)
  for(const u of [198.5,203.4,208.3]){
    ground(ribbon([[u,-53],[u,-48],[u+2,-45],[u+2,-41],[u,-37],[u,-33]],.48),'#cbc5b9',-.006)
  }
  ground(rounded([[182,-98],[190,-100],[204.35,-100,2],[204.35,-80.4,2],[182,-80.4]]),concrete,-.011)
  for(const v of [-99,-94,-89,-84])path(197,v,204,v,.09,'#ede7d7',.001)
  ground(rounded([[50.5,-26.6,3],[92,-26],[125,-23.7],[156,-23.7],[171,-21.1],[188,-21.1,3],
    [191,-26],[191,-14],[188,-17.6,3],[105,-19.2,4],[105,-14],[100.8,-14],[100.8,-20,4],
    [55.5,-21.5,3],[55.5,-16],[50.5,-16]]),asphalt,.001)
  approach(f,53,-18,5,true)
  approach(f,102.9,-16,4.2,true)
  approach(f,191,-19,6,true)
  for(const u of [77,133,178])approach(f,u,-21,3.4)
  for(let j=0;j<22;j++){
    if([6,7,8,16,17].includes(j))continue
    const x=60+j*5.8,z=x<125?-24+(x-60)*.04:-21.4+(x-125)*.035
    path(x,z,x+2.2,z+.07,.08,'#ede7d7',.009)
    if(x>102&&x<155&&Math.abs(x-139)>5)path(x,-73,x+2.2,-73,.08,'#ede7d7',.009)
  }
  ground(rounded([[27,-32],[29.2,-28.5,2],[39,-23,2],[52,-23],[52,-21],[39,-21,2],
    [28.7,-26,1],[27,-23]]),pavement,-.014)
  ground(ribbon([[34,-129],[34,-125],[28,-87],[28,-31],[27,-19],[27,-14]],2.4),pavement,-.013)
  approach(f,27,-16,2.4)
}

export function parkGround(f,east){
  const {ground}=f
  // Build the surveyed unsealed portions around the retained planning sites.
  if(east){
    ground([[201.9,-180],[209.3,-188.2],[216.8,-186.3],[228.4,-182.3],[239.5,-180.3],
      [239.7,-176],[219.4,-178.9],[208.9,-179]],soil,-.021)
    ground([[194.6,-240.7],[208.6,-239.4],[220.2,-237],[227.8,-238.6],
      [227.6,-231.2],[216.3,-233],[205.5,-235.1],[193.3,-236.7]],soil,-.022)
    ground(ribbon([[34,-125],[34,-214],[35,-218],[38,-221],[42,-222],[173,-222],[178,-221],
      [181,-218],[182,-214],[182,-125],[182.5,-122],[183.5,-120.5],[184.9,-120]],3.15),concrete,-.014)
    ground([[8,-156],[19,-163],[27,-154],[37,-158],[38,-152],[32,-145],[20,-138],[7,-136]],soil,-.02)
    ground([[50,-175],[56,-202],[71,-206],[95,-201],[100,-194],[99,-181],[80,-174]],soil,-.02)
    f.path(34,-129,44,-129,2.9,pavement,-.008)
    f.path(74,-131,74,-125,12.8,pavement,-.009)
    ground([[104,-154],[137,-159],[143,-173],[172,-171],[176,-148],[177,-132],
      [163,-132],[147,-138],[124,-139],[103,-140]],soil,-.019)
    ground([[170,-171],[177,-171],[178,-164],[171,-165]],soil,-.024)
    // Flat light slab with two lines of bays in the older aerial imagery.
    ground(rounded([[113,-165,1],[158,-165,1],[160,-144,2],[114,-143,2]]),concrete,-.013)
    for(let i=0;i<=12;i++){
      const u=120.3+i*2.64
      f.path(u,-158.4,u,-153.1,.085,'#ede7d7',.003)
    }
    f.path(120.3,-158.4,151.98,-158.4,.085,'#ede7d7',.003)
  }else{
    ground(ribbon([[-29,-124],[-29,-215],[-32,-221],[-37,-224],[-104,-224],[-153,-203],[-153,-125]],3.1),concrete,-.013)
    ground(rounded([[-52,-127],[-29,-127,2],[-29,-122.4,2],[-52,-122.4]]),asphalt,-.004)
    ground(rounded([[-57,-250,2],[-27,-250,2],[-26,-224,2],[-54,-224,2],[-56,-235]]),pavement,-.015)
    for(let j=0;j<7;j++)f.path(-53,-248+j*3.5,-29,-248+j*3.5,.6,concrete,-.007)
    ground(ribbon([[-29,-215],[-29,-225],[-25,-231],[-16,-233]],3.8),concrete,-.009)
    ground([[-36,-226],[-28,-226],[-28,-219],[-32,-219]],concrete,-.018)
    ground([[-108,-224],[-97,-224],[-97,-221],[-105,-219]],soil,-.022)
    f.path(-46,-133,-46,-125,9.6,pavement,-.009)
    ground([[-118,-151],[-107,-151],[-90,-148],[-53,-148],[-43,-144],[-44,-131],
      [-113,-132],[-121,-136]],soil,-.019)
    ground([[-102,-227],[-98,-232],[-61,-233],[-49,-225],[-54,-218],[-97,-218]],soil,-.019)
    // Grid 14: the two light bends cross the darker yard surface.
    ground([[-100,-221],[-97,-229.4],[-83.3,-233],[-58,-229.4],[-53.3,-226],
      [-54,-220],[-57.3,-220],[-56.8,-225.6],[-83,-229.6],[-94.1,-226],[-96.7,-221]],concrete,-.016)
    ground([[-104,-151],[-101,-151.4],[-98,-148],[-64,-144.1],[-60,-145.6],
      [-60,-141.3],[-65,-140.4],[-100,-144.3]],concrete,-.016)
    ground([[-105,-151.3],[-102.1,-149.8],[-97.6,-146.1],[-89.1,-144.1],
      [-90.5,-141.8],[-98.5,-142.6],[-102,-145]],concrete,-.015)
    ground([[-83.2,-140.8],[-68.7,-139.2],[-69.9,-132.1],[-76.4,-132.7],
      [-76.5,-136],[-83.6,-136.2]],concrete,-.015)
    // Stop on either side of the existing north-south carriageway.
    ground([[-205.7,-135.2],[-179.6,-136.9],[-179.8,-132.8],[-205.2,-132.2]],concrete,-.018)
    ground([[-172,-136.2],[-150,-135.2],[-149.4,-133.3],[-172,-134.2]],concrete,-.018)
  }
}

export function researchGround(f){
  const {ground,land}=f
  ground(rounded([[210,-47.5,3],[296,-47.5],[302,-46,2],[302,-38],[212,-38,3]]),pavement,-.016)
  ground(ribbon([[200,-27],[209,-27],[212,-26],[213,-23],[213,-17],[214,-14],[217,-12.7],
    [294,-12.7],[302,-11.7],[372,-12.4],[439,-11.7]],3),pavement,-.016)
  ground(ribbon([[302,-12],[302,-39],[301.8,-47],[302.4,-85],[303,-102]],2.6),pavement,-.014)
  for(const u of [230,255.5,281]){
    land(u,-14.3,9,3.4,concrete,-.012)
    approach(f,u,-14,2.3)
  }
  land(375,-54,58,33,concrete,-.023)
  // Grid 16 predates the planned labs. Keep the exposed track between
  // their wings, clear of the central walk, garden beds and service lane.
  ground([[331.4,-78],[341.6,-80],[341.6,-77],[331.4,-75.6]],soil,-.021)
  ground([[349.3,-77.7],[370.8,-77.7],[370.8,-75.6],[349.3,-75.5]],soil,-.021)
  ground([[379.2,-79.5],[383.9,-80.1],[403.8,-80.1],[403.8,-66.9],
    [399.4,-67.2],[399.4,-68.9],[383.9,-68.9]],soil,-.021)
  ground([[430,-110],[452,-121],[455,-104],[450,-82],[444,-76],[443,-97],[431,-99]],soil,-.02)
  ground([[395.1,-98],[405.4,-98.3],[412.4,-96.5],[417.8,-90.7],[422.9,-80.7],
    [421.5,-76.9],[416,-86.5],[411.3,-94.1],[404.8,-96.2]],soil,-.022)
}
