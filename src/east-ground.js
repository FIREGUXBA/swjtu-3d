import {planGeometry} from './kit.js'
import {band,roadEdge,ribbon,roundPaving,soften} from './ground.js'
import {zhixing} from './plan.js'

// East Gate survey frame. The u-axis follows the adjoining stretch of Zhixing Road.
export const eastYaw=-Math.atan2(43,235)
const c=Math.cos(eastYaw),s=Math.sin(eastYaw)
export const eastOrigin=[47,-222]
export const eastPoint=(u,v)=>[eastOrigin[0]+c*u+s*v,eastOrigin[1]-s*u+c*v]

// v decreases towards the gate. The two diversions meet the straights tangentially.
export function eastSection(v){
  const blend=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
  const island=blend(1-Math.abs(v+132.4)/21),gate=blend((-v-222)/30)
  const centre=-6.65-.7*island+2.26*gate
  const half=6.05+4.9*island+1.7*gate
  return {centre,half}
}

// Use a single surveyed edge for each bend, splay and terrace. The material
// still goes through the kit so the surface uses the campus palette.
export function eastSurface(q,points,color,y,surface,point){
  // The avenue kit already carries the survey transform. Other kits need it
  // on both the outline and the axes, leaving full station widths unchanged.
  if(point){
    points=points.map(p=>point(...p))
    const project=route=>({...route,points:route.points.map(([u,v,...w])=>[...point(u,v),...w])})
    if(surface?.points)surface=project(surface)
    if(surface?.routes)surface={...surface,routes:surface.routes.map(project)}
  }
  const geometry=planGeometry(points)
  const uv=geometry.attributes.uv
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/8,uv.getY(i)/8)
  const mesh=q.mesh(geometry,color,0,y)
  if(surface)mesh.userData.surface=surface
  return mesh
}

const asphalt='#777e80', pavement='#b3b5af', concrete='#cbc8bf', soil='#a98a62'

// Third coordinate is the tangent setback in metres. Keep surveyed straight
// edges intact between bends, including the narrow K8 service passage.
function rounded(points){
  return roundPaving(points,([,,setback=0])=>setback)
}

function walk(f,points,width,color,y){
  return f.ground(ribbon(points,width),color,y,{role:'path',points,width})
}

// Project the actual northern kerb into the survey frame. Vehicle mouths
// open through the gutter. Pedestrian fans stop within the footway.
const edge=roadEdge(zhixing,-1).map(([x,z])=>{
  x-=eastOrigin[0];z-=eastOrigin[1]
  return [c*x-s*z,s*x+c*z]
})
function kerb(u){
  const i=edge.findIndex(([x])=>x>=u)
  const [x,z]=edge[i-1],[a,b]=edge[i]
  return z+(u-x)*(b-z)/(a-x)
}
function approach(f,u,v,width,vehicle=false,use){
  const r=vehicle?3:1.15,offset=vehicle ? .12 : -1.15
  const side=sign=>{
    const x=u+sign*width/2
    return Array.from({length:9},(_,j)=>{
      const t=j/8,a=x+sign*r*t*t
      return [a,kerb(a)+offset-r*(1-t)**2]
    })
  }
  const left=side(-1),right=side(1),end=(left.at(-1)[1]+right.at(-1)[1])/2
  f.ground([[u-width/2,v],...left,...right.reverse(),[u+width/2,v]],
    vehicle?asphalt:concrete,vehicle?-.002:-.015,{role:vehicle?'internal':'access',width,use,
      points:[[u,v],[u,end-r],[u,end,width+2*r]]})
}

export function teachingGround(f){
  const {ground,land}=f
  // Service ring behind K1–K5 and its transverse loading courts.
  // The outer north-south lane is already built by contextRoads[6].
  // Run the loading slabs up to the skewed wall lines. Building footprints
  // trim the overlap without moving the service axes or their junctions.
  ground(rounded([[-172,-137],[-170.9,-128,6],[-46,-128,3],[-46,-119.4,3],
    [-81,-118.3],[-128,-119.4],[-130,-120.5],[-171.5,-121,6],[-172.6,-112],[-175,-112],[-174,-137]]),concrete,-.017,
    {role:'internal',id:'east-teaching-north',width:7.5,points:[[-173,-124.5,7],[-135,-124.28],[-130,-124.25],[-74.5,-123.89],[-46,-124.7,8.6]]})
  land(-153.5,-120.6,19,1.2,concrete,-.017,'apron')
  ground(rounded([[-148,-124],[-141,-121,5],[-143,-49],[-145,-23],[-145,-10,4],
    [-141,-7,3],[-133,-7],[-133,-10,2],[-136,-16,4],[-136,-45,4],
    [-131,-52,4],[-128.6,-62,2],[-127.1,-119,2],[-126,-124]]),asphalt,-.007,
    {role:'internal',id:'east-k1-k2',width:9,points:[[-135,-124.28,12],[-135.9,-91,12],[-137,-69,10],
      [-136.4,-60,12.6],[-137,-52,12],...soften([[-139.6,-45,7],[-140.5,-23,9],[-140,-14,10],[-137,-7,8]],1.2)]})
  approach(f,-137,-7,8,true,'link')
  ground(rounded([[-89,-124],[-83,-121,4],[-83.8,-81],[-84.4,-61],[-84,-30,3],[-74,-30,3],
    [-74,-66,4],[-65,-72,4],[-67,-103],[-66,-124,2]]),asphalt,-.008,
    {role:'internal',id:'east-k5',width:10,points:[[-74.5,-123.89,17],[-75,-103,16],[-74.3,-74,17.5],[-78.7,-66,9.3],[-79,-30]]})
  ground(rounded([[-174,-79],[-171,-77.5,1],[-142,-77.5],[-132,-90.8],[-78,-90],[-78,-80.5],
    [-131,-81],[-140,-67.5],[-171,-68,2],[-174,-66]]),concrete,-.027,
    {role:'internal',width:9,points:soften([[-174,-72.75,9.5],[-141,-72.75,9.5],[-131.5,-85.5,9],[-78,-85.5,9]],1.6)})
  ground([[-137,-63.1],[-78,-61.3],[-78,-48.4],[-136,-49.6]],concrete,-.011,
    {role:'internal',width:11,points:[[-136.5,-55.5],[-78,-55.5]]})
  ground(rounded([[-75,-77],[-51,-77,2],[-51,-72,1],[-44,-72],[-44,-68.2],
    [-75,-69.7]]),concrete,-.013,{role:'internal',width:3.8,points:[[-75,-73.35,7.3],[-53,-72.9,8.2],[-50,-70.25],[-44,-70.1]]})
  ground(rounded([[-49,-125],[-37,-125,4],[-38,-72],[-40,-29,4],[-44,-25,3],
    [-49,-25],[-45,-36,4],[-45,-120,3],[-49,-120]]),pavement,-.012,
    {role:'internal',width:7,points:[[-43,-124.7,5],[-41,-119,8],[-41.5,-72],[-42.3,-36,5.4],[-44,-28,8]]})
  ground(rounded([[-160,-7],[-138.5,-8.5],[-140,5],[-150,13,3],[-161,8,4],[-164,2,4]]),concrete,-.013,{role:'plaza'})
  ground(rounded([[-118,-39],[-109,-39],[-109,-21,3],[-90,-21],[-90,-10],
    [-111,-9,3],[-111,-25,3],[-118,-25]]),concrete,-.013,{role:'plaza'})
  ground(rounded([[-94,-31],[-71,-31],[-71,-33],[-49,-33],[-43,-35,3],[-40,-33],
    [-40,-26,3],[-49,-26,3],[-54,-14,3],[-67.44,-13.3],[-67.44,-18.5],[-71,-26,3],[-94,-26]]),concrete,-.009,
    {role:'path',width:5,points:[[-89.2,-28.5],[-71,-28.5],[-49,-29.5,7],[-42,-29.5,7]],
      ends:['十教与十一教之间的横道止于十教短翼外墙，墙面在东门测绘坐标 u≈−89.67',null]})
  approach(f,-60.2,-17,4.2,false,'apron')
  ground(rounded([[-72,-30,1],[-49,-30,1],[-49,-21.1,1],[-72,-21.1,1]]),concrete,-.006,{role:'plaza'})
  approach(f,-42,-30,4.3)
  land(-64,-128,34,4.2,concrete,-.01,'junction')
}

export function laboratoriesGround(f){
  const {ground,land,path}=f
  // Each open aisle meets the front lane at a common station.
  const westMouth=[59,-23.89],middleMouth=[98,-22.61],eastMouth=[158.25,-20.77]
  // Paved aisles, loading apron and the curved forecourt beside K8.
  ground(rounded([[54,-120,5],[142,-120,5],[142,-76,3],[147,-73],[132,-73],[137,-76,3],
    [137,-115,3],[63,-115,4],[63,-26.5,4],[70,-24],[52,-24],[55,-31,4],
    [50.3,-41.7,3],[49.5,-77.9],[50.2,-114.4,3]]),asphalt,-.003,
    {role:'internal',id:'east-k6-ring',width:5,points:[[...westMouth,8],[59,-31,8],[56.6,-42,12.7],
      [56.25,-78,13.5],...soften([[56.6,-113,12.8],[60,-117.5,5],[136.5,-117.5,5],
        [139.5,-115,5],[139.5,-73,5]],1.5)]})
  // The retained research centre occupies part of the older service lane.
  // Taper into the passage between its entrance apron and the end of K8.
  ground(rounded([[95,-76,5],[111,-75.6,2],[113,-74.35,1],[129,-74.35,1],[132,-75.7,2],
    [166,-75.7,4],[171,-74.2,2],[176,-70.7,2],[192,-70.7,3],[192,-95,4],[185,-98],
    [185,-105],[192.4,-105,2],[196.5,-97,4],[196.5,-80],[195,-64],[194,-17],[188,-17],[188.5,-69.1,2],
    [177,-69.1],[172,-69.3],[161,-70.3,4],[161,-23,3],[166,-21],[153,-21],
    [155.5,-24,2],[155.5,-70.3,4],[101,-70.6,5],[101,-25,3],[107,-22],
    [89,-24],[95,-28,3]]),asphalt,-.004,{role:'internal',routes:[
      {role:'internal',id:'east-k6-k8',width:5.4,points:[[...middleMouth,6],[98,-68,6],[99,-71,6],[102,-73],
        [111,-73,5],[113,-72.45,3.8],[129,-72.4,4],[132,-73],[165,-73],[170,-72,4.9],
        [177,-69.9,1.6],[188,-69.9,1.6],[191.6,-68,6.5],[191,-19,6]]},
      {role:'internal',id:'east-k7-k8',width:5.5,points:[[158.25,-73],eastMouth]},
      {role:'internal',id:'east-research-loading',width:3.6,points:[[191.6,-68,6.5],[194,-71],
        [194.7,-80],[194.7,-96],[191,-101,6],[185,-101.5,7]]}
    ]})
  for(const [u,v,w,d] of [[78,-51,36,52],[128.4,-47.7,58,48],[174.8,-45.95,31,49.9]])land(u,v,w,d,pavement,-.012,'apron')
  land(63.5,-95,1.2,37,pavement,-.012,'apron')
  for(const [u,v,w] of [[121,-76.1,15.4],[133,-24.55,15.6],[177.3,-22.42,13.1]])land(u,v,w,3,concrete,-.001,'apron')
  ground(rounded([[190,-65],[199,-65,4],[210,-59,4],[213,-55,2],[219,-55],[219,-46],[218,-41,3],
    [210,-27,4],[205,-25,3],[190,-25]]),concrete,-.009,{role:'plaza'})
  ground(rounded([[182,-98],[190,-100],[204.35,-100,2],[204.35,-80.4,2],[182,-80.4]]),concrete,-.011,{role:'parking'})
  for(const v of [-99,-94,-89,-84])path(197,v,204,v,.09,'#ede7d7',.001,'inlay')
  ground(rounded([[50.5,-26.6,3],[92,-26],[125,-23.7],[156,-23.7],[171,-21.1],[188,-21.1,3],
    [191,-26],[191,-14],[188,-17.6,3],[105,-19.2,4],[105,-14],[100.8,-14],[100.8,-20,4],
    [55.5,-21.5,3],[55.5,-16],[50.5,-16]]),asphalt,.001,{role:'internal',routes:[
      {role:'internal',id:'east-lab-front',width:5,points:[[53,-18],[53,-22],[55,-24],westMouth,[92,-23],
        [...middleMouth,5.55],[102.9,-22.3,6],[125,-21.25,4.9],[156,-21,5.5],[...eastMouth,5.155],
        [171,-19.5,3.2],[188,-19.35,3.5],[191,-19,3.5]]},
      {role:'internal',use:'link',width:4.2,points:[[102.9,-22.3],[102.9,-16]]}
    ]})
  approach(f,53,-18,5,true)
  approach(f,102.9,-16,4.2,true,'link')
  approach(f,191,-19,6,true)
  for(const u of [77,133,178])approach(f,u,-21,3.4,false,'apron')
  for(let j=0;j<22;j++){
    if([6,7,8,16,17].includes(j))continue
    const x=60+j*5.8,z=x<125?-24+(x-60)*.04:-21.4+(x-125)*.035
    path(x,z,x+2.2,z+.07,.08,'#ede7d7',.009,'inlay')
    if(x>102&&x<155&&Math.abs(x-139)>5)path(x,-73,x+2.2,-73,.08,'#ede7d7',.009,'inlay')
  }
  ground(rounded([[27,-32],[29.2,-28.5,2],[39,-23,2],[52,-23],[52,-21],[39,-21,2],
    [28.7,-26,1],[27,-23]]),pavement,-.014,{role:'path',width:2,points:[[27.7,-27.4],[29,-27.2],[39,-22],[52,-22]]})
  // Overlapping slab ends meet the park path and the flared approach only once.
  const pathLine=soften([[34,-125],[28,-87],[28,-31],[27,-19],[27,-16]],1.1)
  ground(ribbon([...pathLine,[27,-14]],2.4),pavement,-.013,{role:'path',points:pathLine,width:2.4})
  approach(f,27,-16,2.4,false,'apron')
}

export function parkGround(f,east){
  const {ground}=f
  // Build the surveyed unsealed portions around the retained planning sites.
  if(east){
    ground([[201.9,-180],[209.3,-188.2],[216.8,-186.3],[228.4,-182.3],[239.5,-180.3],
      [239.7,-176],[219.4,-178.9],[208.9,-179]],soil,-.021,{role:'soil'})
    ground([[194.6,-240.7],[208.6,-239.4],[220.2,-237],[227.8,-238.6],
      [227.6,-231.2],[216.3,-233],[205.5,-235.1],[193.3,-236.7]],soil,-.022,{role:'soil'})
    walk(f,soften([[34,-125],[34,-214],[35,-218],[38,-221],[42,-222],[173,-222],[178,-221],
      [181,-218],[182,-214],[182,-125],[182.5,-122],[183.5,-120.5],[184.055,-120.302]],1.25),3.15,concrete,-.014)
    f.land(36,-182.86,1,29.83,pavement,-.014,'apron')
    ground([[8,-156],[19,-163],[27,-154],[37,-158],[38,-152],[32,-145],[20,-138],[7,-136]],soil,-.02,{role:'soil'})
    ground([[50,-175],[56,-202],[71,-206],[95,-201],[100,-194],[99,-181],[80,-174]],soil,-.02,{role:'soil'})
    f.path(34,-129,44,-129,2.9,pavement,-.008)
      .userData.surface.use='apron'
    f.path(74,-131,74,-125,12.8,pavement,-.009,'access',[[74,-129.65,74,-125]])
      .userData.surface.use='apron'
    ground([[104,-154],[137,-159],[143,-173],[172,-171],[176,-148],[177,-132],
      [163,-132],[147,-138],[124,-139],[103,-140]],soil,-.019,{role:'soil'})
    ground([[170,-171],[177,-171],[178,-164],[171,-165]],soil,-.024,{role:'soil'})
    // The west wing occupies the first four bays. Leave a clear path along its wall.
    ground(rounded([[130,-165,1],[158,-165,1],[160,-144,2],[130,-143,2]]),concrete,-.013,{role:'parking'})
    for(let i=0;i<=10;i++){
      const u=139.6+i*1.65
      f.path(u,-158.4,u,-155.2,.07,'#ede7d7',.003,'inlay')
    }
    f.path(139.6,-158.4,156.1,-158.4,.07,'#ede7d7',.003,'inlay')
  }else{
    walk(f,soften([[-29,-124],[-29,-215],[-32,-221],[-37,-224],[-104,-224],[-153,-203],[-153,-125]],
      ([u,v])=>u===-29&&v===-215?0:1.6),3.1,concrete,-.013)
    ground(rounded([[-52,-127],[-29,-127,2],[-29,-122.4,2],[-52,-122.4]]),asphalt,-.004,
      {role:'internal',width:4.6,points:[[-46,-124.7],[-43,-124.7],[-29,-124.7]]})
    ground(rounded([[-57,-250,2],[-27,-250,2],[-26,-224,2],[-54,-224,2],[-56,-235]]),pavement,-.015,{role:'plaza'})
    walk(f,[[-29,-215],[-29,-225],[-25,-231],[-16,-233]],3.8,concrete,-.009)
    ground([[-36,-226],[-28,-226],[-28,-219],[-32,-219]],concrete,-.018,{role:'apron'})
    ground([[-108,-224],[-97,-224],[-97,-221],[-105,-219]],soil,-.022,{role:'soil'})
    f.path(-46,-133,-46,-125,9.6,pavement,-.009,'access',[[-46,-132.36,-46,-125]])
      .userData.surface.use='apron'
    ground([[-118,-151],[-107,-151],[-90,-148],[-53,-148],[-43,-144],[-44,-131],
      [-113,-132],[-121,-136]],soil,-.019,{role:'soil'})
    ground([[-102,-227],[-98,-232],[-61,-233],[-49,-225],[-54,-218],[-97,-218]],soil,-.019,{role:'soil'})
    // Grid 14: the two light bends cross the darker yard surface.
    ground([[-100,-221],[-97,-229.4],[-83.3,-233],[-58,-229.4],[-53.3,-226],
      [-54,-220],[-57.3,-220],[-56.8,-225.6],[-83,-229.6],[-94.1,-226],[-96.7,-221]],concrete,-.016,
      {role:'path',width:3.4,points:[[-98.35,-221],[-95.55,-227.7],[-83.15,-231.3],[-57.4,-227.5],[-55,-225.6],[-55.65,-220]]})
    // The planned offices cover the rest of the old bends.
    ground([[-104,-151],[-101,-151.4],[-98,-148],[-64,-144.1],[-60,-145.6],
      [-60,-141.3],[-65,-140.4],[-100,-144.3]],concrete,-.016,
      {role:'path',use:'paving'})
    ground([[-105,-151.3],[-102.1,-149.8],[-97.6,-146.1],[-89.1,-144.1],
      [-90.5,-141.8],[-98.5,-142.6],[-102,-145]],concrete,-.015,{role:'apron'})
    ground([[-83.2,-140.8],[-68.7,-139.2],[-69.9,-132.1],[-76.4,-132.7],
      [-76.5,-136],[-83.6,-136.2]],concrete,-.015,{role:'apron'})
    // The registered image shows the west strip bending through the opening at x≈−157.
    const west=soften([[-230.77,-127.81],[-230.54,-131.55],[-227.75,-133.49],[-205.45,-133.7]],1.15)
    const north=band(west,-1.5).slice(0,-1),south=band(west,1.5).slice(0,-1).reverse()
    ground([...north,[-205.7,-135.2],[-179.6,-136.9],[-179.8,-132.8],[-205.2,-132.2],...south],concrete,-.018,
      {role:'path',width:3,points:[...west,[-179.7,-134.85,4.1]]})
    // The slab overlaps both footways, so its axis ends at their centrelines.
    ground([[-172,-136.2],[-150,-135.2],[-149.4,-133.3],[-172,-134.2]],concrete,-.018,
      {role:'path',width:2,points:[[-169.281,-135.084],[-153,-134.39,1.9]]})
  }
}

export function researchGround(f){
  const {ground,land}=f
  ground(rounded([[210,-47.5,3],[296,-47.5],[302,-46,2],[302,-38],[212,-38,3]]),pavement,-.016,
    {role:'internal',width:9.5,points:[[211,-42.75],[296,-42.75],[302,-42,8]]})
  walk(f,[[200,-27],[209,-27],[212,-26],[213,-23],[213,-17],[214,-14],[217,-12.7],
    [294,-12.7],[302,-11.7],[372,-12.4],[439,-11.7]],3,pavement,-.016)
    .userData.surface.ends=[null,'临路步道沿环材中心东翼布置，末端与东翼最外侧墙角对齐（u≈438.98）']
  // The curved earth track starts here and meets the new west wing across its northern wall.
  const earthJoin=[302.82,-97.31]
  walk(f,[[302,-11.7],[302,-39],[301.8,-47],[302.4,-85],earthJoin],2.6,pavement,-.014)
  const track=soften([earthJoin,[309.46,-101.22],[315.1,-100.17],[319.4,-98.65],[322,-97.07]],1)
  ground(ribbon(track,2.6),soil,-.021,{role:'soil',routes:[
    {id:'east-research-earth-walk',role:'path',width:2.6,points:track}
  ]})
  for(const u of [230,255.5,281]){
    land(u,-14.3,9,3.4,concrete,-.012,'apron')
    approach(f,u,-14,2.3,false,'apron')
  }
  // Leave one continuous maintenance walk around all four diagonal gardens.
  land(375.1,-43.4,58.2,54.2,concrete,-.023)
  // Grid 16 predates the planned labs. Keep the exposed track between
  // their wings, clear of the central walk, garden beds and service lane.
  ground([[331.4,-78],[341.6,-80],[341.6,-77],[331.4,-75.6]],soil,-.021,{role:'soil'})
  ground([[349.3,-77.7],[370.8,-77.7],[370.8,-75.6],[349.3,-75.5]],soil,-.021,{role:'soil'})
  ground([[379.2,-79.5],[383.9,-80.1],[403.8,-80.1],[403.8,-66.9],
    [399.4,-67.2],[399.4,-68.9],[383.9,-68.9]],soil,-.021,{role:'soil'})
  ground([[430,-110],[452,-121],[455,-104],[456,-82],[444,-76],[443,-97],[431,-99]],soil,-.02,{role:'soil'})
  ground([[395.1,-98],[405.4,-98.3],[412.4,-96.5],[417.8,-90.7],[422.9,-80.7],
    [421.5,-76.9],[416,-86.5],[411.3,-94.1],[404.8,-96.2]],soil,-.022,{role:'soil'})
}
