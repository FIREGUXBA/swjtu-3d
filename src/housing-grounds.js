import {groundTools} from './ground.js'
import {arcSteps} from './ground-lines.js'

const paving='#cbc5b9', asphalt='#787b7a'

// Reserve the inner mitres first, then share the remaining straight between
// adjoining turns. Both edges follow concentric arcs through each bend.
function path(q,points,width,color=paving,height=.011,role=color===asphalt?'internal':'path',use){
  const half=width/2,last=points.length-1
  const heading=points.slice(1).map(([x,z],i)=>Math.atan2(z-points[i][1],x-points[i][0]))
  const turns=points.map((_,i)=>{
    if(!i||i===last)return 0
    const t=heading[i]-heading[i-1]
    return Math.atan2(Math.sin(t),Math.cos(t))
  })
  const inset=turns.map(t=>half*Math.abs(Math.tan(t/2)))
  const room=points.slice(1).map(([x,z],i)=>Math.hypot(x-points[i][0],z-points[i][1])-inset[i]-inset[i+1])
  function edge(side){
    const outline=[]
    for(const [i,[x,z,r]] of points.entries()){
      const angle=heading[i-1]??heading[0],c=Math.cos(angle),s=Math.sin(angle)
      const add=(u,v)=>outline.push([x+c*u-s*v,z+s*u+c*v])
      const turn=turns[i]
      if(r&&side){
        // A short approach compresses only the depth of the quarter ellipse.
        const depth=Math.min(r,(i?room.at(-1):room[0])/2)
        const steps=Math.ceil(arcSteps(r,Math.PI/2)*r/depth)
        for(let j=0;j<=steps;j++){
          const t=(i?steps-j:j)*Math.PI/(2*steps)
          add((i?-depth:depth)*(1-Math.cos(t)),side*(half+r*(1-Math.sin(t))))
        }
      }else if(Math.abs(turn)<1e-7)add(0,side*half)
      else{
        const d=Math.min(width*1.3,inset[i]+.45*Math.min(room[i-1],room[i]))
        const radius=d/Math.tan(turn/2),offset=radius-side*half
        const steps=arcSteps(Math.abs(radius)+half,turn)
        for(let j=0;j<=steps;j++){
          const t=turn*j/steps
          add(offset*Math.sin(t)-d,radius-offset*Math.cos(t))
        }
      }
    }
    return outline
  }
  const mesh=groundTools(q).area([...edge(1),...edge(-1).reverse()],color,height)
  mesh.userData.walkway=true
  // The centre follows the same bends. End radii only flare the two edges.
  use??=role==='access'?'apron':undefined
  mesh.userData.surface={role,points:use==='courtyard'||use==='apron'?undefined:edge(0),width,use}
  return mesh
}

// Set the shared station inside the receiving pavement and retain the surveyed lips.
function meet(mesh,first,last){
  const {points}=mesh.userData.surface
  if(first)points[0]=first
  if(last)points[points.length-1]=last
}

export function housingGrounds(q,north){
  const {area}=groundTools(q)
  const yard=(points,width,color=paving,y=.011,role='path')=>path(q,points,width,color,y,role,'courtyard')
  const entrance=(points,width)=>path(q,points,width,paving,.009,'path','apron')
  const court=(points,color=paving,y=.007,role='plaza')=>{
    area(points,color,y).userData.surface={role}
  }
  if(north){
    // The tree-lined lane and two cross walks run outside the long/short rows.
    path(q,[[-379.5,142.1,1.6],[-374.8,140.8],[-365,143],[-351,143],[-316,143],[-277,143.6],[-231,143.5],[-186,143.4],[-156.1,144,1.8]],4.4,paving,.013)
    path(q,[[-372.5,166.7,1.4],[-368,164],[-361,159],[-356,151],[-354,143],[-354,122],[-353,110],[-349,104],[-342.25,101],[-339.8,96.1,1.1]],3.3,asphalt,.012)
    path(q,[[-352,144.9,1.2],[-352,168],[-353,189],[-354,210],[-352.5,249.1,.7]],3.2,paving)
    for(const [x,z] of [[-340,120],[-308,123],[-274,123],[-242,115]]){
      path(q,[[x+1,z+13],[x+1,141.7,.8]],3.5,paving,.011,'access')
      path(q,[[x-12,141.6,.8],[x-12,z+2],[x===-340?-351:x-10,z-9],[x,z-11],[x+11,z-10],[x+12,141.6,.8]],2)
    }
    path(q,[[-224,141.6,1],[-225,113],[-223.4,95],[-223,89,1]],3.4)
    path(q,[[-194,141.6,1],[-193,134],[-192,106],[-193,96],[-196,93.5],[-195.3,91.7,1]],3.7)
    path(q,[[-172,141.7,.9],[-172,134],[-179,133],[-180,119],[-180,103],[-177,98,.9]],2.3)
    yard([[-355.4,213],[-335,212.9],[-308,212.2],[-280,213.8],[-250,213.6],[-225,214.6],[-201,213.9],[-180,214.5],[-155.2,215.5,1.7]],4.9,paving,.013)
    // Join the parallel walk beyond the last tree at (-203,201.5).
    court([[-208,199],[-205,200],[-203,203],[-201,203],[-201,212],[-207,212],[-208,206]],paving,.012,'apron')
    path(q,[[-206.1,202],[-206,206],[-206,212.25,1.25]],4.05,paving,.012,'access')
    // The raised pool surround meets the lower walk along its western side.
    court([[-228.1,97],[-227,95.6],[-224,94.4],[-211,94.1],[-198,95],[-195.4,96.7],
      [-196,97.5],[-223.9,97.5],[-224.4,100],[-224.1,122],[-225.1,125],[-228,125]],paving,.014,'apron')
    meet(path(q,[[-353.2,251,1.5],[-333,251.2],[-312,251.45]],4.4,paving,.013),[-352.426816293,251.007655284])
    path(q,[[-312,251.45],[-279,250.1],[-251,250.5],[-222,251.4],[-194,252.2],[-164,251.9],[-155.2,251.9,1.4]],4.4,paving,.013)
    for(const [x,z,start] of [[-318,249.6,145],[-265,248.5,145.7],[-201,250.1,145.7]])
      yard([[x-1,start,1],[x,213],[x,z,1]],3.2)
    yard([[-235,145.4,1],[-234,184],[-226.9,187],[-227,201],[-233,213],[-233,249.2,1]],2.6)
    yard([[-174,145.6,1],[-173,184],[-169.6,188],[-169.7,201],[-173,214],[-173,250,1]],2.6)
    // Widen only the east shoulder of the existing service lane.
    court([[-356.5,243],[-353.4,248],[-351.9,251],[-351,255],[-350.3,270],[-349.8,289],[-349.6,291.5],[-349,292.7],[-348,293.5],[-353,293.7],[-354,270]],asphalt,.015,'junction')
    path(q,[[-413.4,254,1],[-388,252],[-367,253],[-360.7,253.4,1.4]],3.2)
    // Join the existing forecourt walk instead of laying a parallel strip.
    path(q,[[-365.2,254.4,1],[-365.6,272],[-365.1,284.9,1]],3.1)
    // The fourth hall's raised landing starts at z=257.61.
    court([[-219,252],[-164,252],[-164,256],[-178,256],[-178,258],[-215.8,258],[-215.8,263],[-219,263]],paving,.007,'apron')
    // The service lane wraps around the west side of the fifth dining hall.
    const diningLane=path(q,[[-304,255.15,1.1],[-325,255],[-336.2,254.9],[-338.8,255.3],[-340.1,257.4],
      [-340.1,271],[-341.9,278.7],[-341.6,283],[-340,286.3],[-337.5,289],[-336.4,294.5,1.5]],4.7,asphalt,.016).userData.surface
    diningLane.id='天佑斋北区/internal/3'
    // The two east–west strips form one lane at the mouth of the south turn.
    const mouth=[-340.1,255.1]
    const frontage=path(q,[[-352.6,255.1,1.3],[-345,255.1],[-339.6,255]],4.15,asphalt,.015).userData.surface
    frontage.id='天佑斋北区/internal/4'
    frontage.points=[[-357.474074074,255.1],mouth,
      ...diningLane.points.filter(([x,z])=>x>-337&&z<256).reverse().map(([x,z])=>[x,z,4.7])]
    frontage.ends=[null,'第五食堂北侧服务车道东端止于 (-304,255.15)，北缘在 (-306,252.785) 至 (-304.5,252.629) 与步道共边，仅作步行接面']
    diningLane.points=[mouth,...diningLane.points.filter(([,z])=>z>=258.39)]
    const southMouth=path(q,[[-352.3,282.1,1.4],[-347.6,285.3],[-343.6,287.7],[-338,289.4]],4.1,asphalt,.014)
    southMouth.userData.surface.id='天佑斋北区/internal/5'
    meet(southMouth,[-355.803558394,279.71459854],[-337.533454855,289.541629776])
    court([[-349,252],[-313,252],[-310,258],[-307,276],[-313,286.4],[-341,286.4],[-348,275]])
    path(q,[[-349.9,288,1],[-322,288],[-302,288],[-274,288],[-249,288],[-221.7,288,1]],3.2)
    court([[-310,286.1],[-222.7,286.1],[-222.7,288],[-310,288]],paving,.007,'apron')
    court([[-241,289],[-221,288.6],[-221,292.5],[-241,292.2]],paving,-.024,'apron')
    // The surveyed strips meet solid wings of halls 4–5 and units 5–7.
    // The shared footprint cut retains the separate approaches and inner court.
    entrance([[-313,251.45,1],[-313,261],[-311,272],[-312,286.7,1]],3.9)
    entrance([[-265,252.3,1],[-264,260],[-264,276],[-262,286.7,1]],2.5)
    path(q,[[-218.3,260,1],[-208,259],[-201,261],[-194,268],[-181,269],[-164,266],[-155.2,266,1]],3.6)
    entrance([[-218,277,1],[-200,277],[-179,277],[-155.2,277,1]],3.4)
    // The asphalt alley joins footways at both ends.
    court([[-223,263.18],[-221,263.18],[-221,286.4],[-223,286.4]],paving,.007,'apron')
    path(q,[[-221,253.3,1],[-220,271],[-219.7,287],[-219.7,292,1.2]],4.52,asphalt,.012,'path')
      .userData.surface.id='天佑斋北区/internal/2'
    return
  }

  const concrete='#b5b3ac',lawn='#71874c'
  // Courts and entrance walks share the same paving up to the planted beds.
  const apron=(points,use='plaza')=>court(points,paving,.003,use)
  const bed=points=>court(points,lawn,.005,'green')
  const walk=(points,width=2.1,role='path')=>path(q,points,width,paving,.009,role)

  // West courts. The tree belt narrows the paved strip north of the crossing.
  apron([[186,160],[201,160],[201,174],[200.49,179],[200.49,208.685],[208.55,208.685],
    [204.38,215],[204.38,258],[197,264],[181,263],[181,250],[187,239],[189,227],[187,211],[190,199],[190,179],[185,174]],'courtyard')
  bed([[176,213],[188,213],[190,225],[189,237],[184,248],[181,257],[175,257]])
  bed([[195,232],[200,227],[203,230],[203,256],[199,255],[195,248]])
  apron([[126,174],[177.2,174],[177.2,170],[186,170],[190,179.55],[146.2,179.55],[146.2,193],[141,193],[141,217],[134,221],[126,218]],'courtyard')
  apron([[140,193],[151,192],[153,200],[151,208.25],[178,208.25],[178,215.25],[158,215.25],[163,221],[164,248.1],[155,248.1],
    [154,246],[143,246],[143,229],[140,217]],'courtyard')
  apron([[199,174],[245,174],[245,219],[236,222],[235,255],[228.45,258],[228.45,246],[216,246],[216,230],[215,230],[215,218],[213,215],
    [200,211],[208,207],[208.81,180.395],[199,180.395]],'courtyard')
  bed([[212,179],[222,179],[224,183],[223,191],[215,195],[211,192]])
  bed([[217.6,220],[222,220],[224,229],[218,232],[217,231]])
  yard([[129,219.4,1.2],[139,219.4],[148,217],[159,213],[165,211.7],[174,211.7],[195,212],[212,212],[222,216],[232,217],[241,219.3],[255,220],[266,223],[272.3,223,1.5]],3.4,paving,.014)
  yard([[129.9,176.8,1],[154.5,176.8],[178,177],[192.5,177],[212,177.4],[230,177.6],[236,178.5],[249.4,178.5,1]],2.5)
  yard([[177,170],[185,170],[192.5,171],[201,171]],3.1,paving,.009,'access')
  yard([[143,177],[143.6,195],[145,211],[149,217],[143,224],[143,246.92],[151,246.92]],2.1)
  yard([[161,186],[165,186],[165,196],[149,196],[149,210],[152,215]],2.3)
  yard([[212,177],[212,196],[225,197],[232,201],[232,217]],2.4)
  yard([[233,178.8,1],[233,191],[232,201]],3.2)
  yard([[214,213],[217,219],[216,235],[216,246],[231,246]],2.1)
  yard([[151,241],[151,251],[151,264.1,1]],2.6)
  yard([[179.7,212],[179,232],[175.8,249],[175.8,262]],2.1)

  // East courts open onto a diagonal fork. The central square has a planted
  // strip between two hard surfaces, with steps in the edge by the south wing.
  apron([[275,160],[331.5,160],[331.5,163.2],[338,163.2],[338,161],[346,162],[395,162],[395,182],[390,182],[389,168],
    [346.09,168],[346.09,182.1],[346,201.9],[348.2,201.9],[368,214.2],[371,215],[379,212],[380,201],[388,202],[389,224],
    [379,231],[365,230],[352,219],[340,213],[332,211],[317,218],[303,226],[303,229],[297.4,229],[290,233],[282,230],
    [283,211],[292,204],[298,208],[303,213],[321,203.5],[325.45,198],[325.45,166.75],[275,166.75]],'courtyard')
  apron([[314,224],[326,213],[335,209],[347,216],[356,222],[356,261],[341,258],[327,259],[313.33,263],[313.33,248.745],[314,248.745]],'courtyard')
  bed([[315,230],[331,230],[335,232],[334,244],[331,248],[316,248]])
  bed([[338,234],[345,231],[350,234],[348,241],[342,244],[338,242]])
  bed([[326,212],[330,210],[333,212],[333,221],[329,220]])
  court([[314,224],[322,219],[330,222],[334,216],[338,218],[338,249],[333,249],[334,244],[335,232],[331,230],[314,230]])
  yard([[276.9,223,1.5],[282,223],[292,220],[304,216],[316,211],[325,206],[331,204],[338,205],[347,209],[358,214],[368,218],[378,221],[389,220.7],[393.9,220.9,1.4]],4.1,paving,.014)
  yard([[288,221],[291,208],[291,196],[291,178],[315,178],[316,196],[312,202],[308,205]],2.5)
  yard([[357,204],[357,190],[357,178],[381,178],[381,198],[379,220]],2.5)
  apron([[356,176.1],[382,176.1],[382,178],[356,178]],'courtyard')
  yard([[358,196],[373,196],[380,201]],2.1)
  apron([[373,196],[380,196],[380,201]],'courtyard')
  yard([[291,198],[300,198],[308,195]],2.1)
  yard([[289,221],[287,230],[287,250],[303,250],[304,227],[301,218]],2.4)
  yard([[368,218],[365.28,232],[365.28,251],[383,251],[384,228],[378,221]],2.4)
  yard([[337,205],[337,226],[336,244],[336,249]],3.1,paving,.009)
  const diningJunction=[352,261.873688877]
  yard([[354,220],[353,229],[352,246],[352,263]],2.8)
  yard([[315,228],[317,226],[336,226],[353,226]],2.5,paving,.009)
  walk([[399.7,185,1],[408,185],[408,207],[399,207,1]],2.4)
  apron([[394.7,167],[397.8,167],[398,184],[409,184],[409,208],[398,208],[394.7,184]])

  // Continue to the raised landings and shop corners. At the oval hall the
  // low side wings and rear wall frame both sides of the entrance.
  apron([[121,259],[169,259],[181,255],[194,255],[209,263],[226,261],[238,257],[251,258],[273,258],[273,269],[272,296],[265,296],
    [264,280.945],[244.04,280.945],[244.04,276.9],[238.4,276.9],[208,277],[204.9,277],[204.9,273.26],
    [172.3,273.26],[172.3,278],[167,277],[134,277],[132,293],[125,291],[123,284]])
  apron([[276,259],[306,259],[315,250],[351,250],[356,259],[395,262],[395,273],[375,274],[359.3,274],[359.3,277.16],
    [354.2,277.16],[354.2,271.92],[316.38,271.92],[316.38,275.88],[306,276.03],[277,276.03]])
  const diningWalk=path(q,[[121,269],[125,267],[129,266],[132,266],[141,268],[151,266],[162,264],[175,263],[185,260],[195,260],[207,265],[219,266],[232,264],[246,258],[257,257],[266,261],[280,267],[298,268],[309,266],[319,261],[329,257],[341,257],[351,261],[356,265],[380,268],[395,268,1.6]],4.5,paving,.014).userData.surface
  diningWalk.points=[[128,266],...diningWalk.points.filter(([x])=>x>129)]
  // The sidewalk follows the variable-width verge of westRoad. Keep the
  // service walks in the gaps between the shops, then open onto the verge.
  walk([[130,267.9,1],[130,286],[131,291],[131,294.5,1.2]],3.2)
  walk([[166,265.7,1],[170.9,273],[171.2,287],[171.2,295,1.2]],2.6)
  entrance([[204,264],[204,274],[204,295.3,1.1]],2.1)
  entrance([[237,262],[244.47,273],[244.47,295.8,1.2]],2.5)
  entrance([[267,262],[269,274],[269,296.1,1.2]],3)
  walk([[279,267],[279.7,276],[279.7,297.1,1.1]],2.4)
  meet(walk([[351,263],[355.1,274],[355,296.2,1.3]],3.2),diningJunction)
  walk([[385.4,268],[385.4,298,1]],2.1)
  apron([[383.7,273],[387.02,273],[387.02,292.31],[383.7,292.31]])
  apron([[311.16,274],[316.38,274],[316.38,298],[311.16,298]])
  court([[122,260],[147,260],[156,262],[160,265],[159,272],[125,272],[122,270]],paving,.006)
  court([[207,264],[220,262],[232,262],[231,269],[216,271],[210,269]])
  court([[245,239],[254,239],[260,242],[262,248],[264,258],[257,261],[245,258]],paving,.0135)
  court([[277,264],[301,264],[310,262],[310,268],[300,272],[278,272]])
  // Keep the landing and the curved edge within the continuous dining forecourt.
  area([[316,248.6],[353,248.6],[353,262],[339,259],[330,260],[316,264]],paving,.015).userData.surface={role:'apron',landing:true}
  path(q,[[130.9,264.2],[136,267.3],[140,268],[144,267.6],[150,264.6],[154,263.9],[158,264.4],[164,267.4],[168,267.9]],3.75,paving,.016)
    .userData.surface.routes=[]

  // Hongzhe tower entrances face southeast, offset from the middle of each slab.
  apron([[122,133],[146,133],[151,128],[158,133],[179,133],[186,131],[203,136],[217,137],[224,135],[250,136],[250,144],[192,143],[185,140],[150,139],[122,142]])
  for(const [x,z,end] of [[135.5,122.4,140+9.5/35],[169,122.7,140.4],[202.9,124.9,143],[234.4,125.8,143]]){
    walk([[x+9,z+9],[x+11,z+11],[x+11,end]],3.1,'access')
    court([[x-9,z+12],[x-4,z+8],[x+3,z+9],[x+6,z+13],[x-6,z+13]],lawn,.008,'green')
  }
  for(const [x,z] of [[151.4,98],[185.5,103.3],[218.4,106.5]]){
    yard([[x,z,1],[x,118.6]],2.2)
    entrance([[x,140.4],[x,x<190?141:143]],2.3)
  }
  meet(path(q,[[121,141],[156,140],[186,140.5],[193,143],[221,143.5],[250,143.3]],3.9),[128,141])
  meet(path(q,[[126.1,159.2,1],[152,160],[192,161],[218,161.3],[251,162],[272.8,162,1.2]],2.9),[126.272116363,159.205316336])
  yard([[192.5,162.1,1.4],[192.6,181],[192.6,212],[192.1,236],[193.5,258.2,1.4]],4.1)
  yard([[232,217],[232,239],[232,257],[230,264]],2.7)
  apron([[248,109],[250,109],[253,107],[254,107],[255,139],[264,139],[264,111],[266,111],[266,139],
    [273,139],[273,162],[275,162],[275,164],[273,164],[273,260],[264,258],[260,243],[252,240],[249,222],
    [248,136],[246.65,136],[246.65,115.4],[248,115.4]])
  // The walk runs between the row at x=265.2 and the parking drive.
  area([[266,111],[273,111],[273,139],[266,139]],paving,.003).userData.surface={
    id:'housing.hongzhe.east',role:'path',points:[[268.5,111],[269,139]],width:5
  }
  bed([[254,111],[260,112],[262,136],[255,138]])
  bed([[254,145],[265,145],[265,148],[259,153],[264,157],[264,160],[254,160]])
  bed([[248,165],[254,165],[256,181],[255,201],[255,214],[248,214]])
  bed([[248,222],[256,222],[258,231],[257,239],[248,237]])
  // Leave the crossing and stop line on lakeRoad clear. Only the vehicle
  // entrance opens through the sidewalk, ending at the asphalt edge.
  path(q,[[249,109,1.35],[249,115],[249.3,139],[250.7,162],[251.1,191],[251.3,216],[251.7,255.4,1.25]],3.7,paving,.013)
  entrance([[245.58,189],[251,189],[256,189]],2.8)
  path(q,[[273.6,107.1,2.1],[273.6,115],[274.5,138],[275.1,161],[275,163]],5.3,concrete,.016,'internal')
  path(q,[[275,163],[274.2,195],[274.6,218],[274.8,265],[273.6,289],[273.6,297.9,2]],5.3,asphalt,.016)
  // Change surface under the access road. Keep the concrete below the entries.
  path(q,[[250.9,142,1.1],[275,141.4]],3.5,paving,.012)
  const drive=path(q,[[275,140.6,2],[279,140.6],[288,139.4],[299,137.9],[305,136.6],[313,135.7],[326,135.5],[331.7,135.5,1]],3.8,concrete,.014,'internal').userData.surface
  // Clip each approach inside its outer slab. The 0.05 gaps at Hongzhe 3 are not roads.
  drive.routes=[drive.points.filter(([x])=>x<301.74),drive.points.filter(([x])=>x>312.66)]
    .map((points,i)=>({role:drive.role,width:drive.width,points,use:i?'parking':undefined}))
  court([[276,134],[279,138.5],[284,140],[279,143],[276,146]],concrete,.013,'junction')
  path(q,[[302.6,106.9,1],[303.8,119]],2.6,paving,.011,'access')
  path(q,[[306,137,1.7],[306.7,145],[306.7,159.9,1]],4,concrete,.013,'access')
  court([[329,163],[344.5,163],[344.5,207],[338,205],[331,204],[329,205]],paving,.013)
  court([[326,197],[344.5,205],[369,215],[369,221],[344,210],[326,206]],paving,.012)
  path(q,[[397,164],[398.1,176],[397.2,204],[395.1,229],[396.9,260],[397.3,287],[397.3,297.5,2]],4.7,asphalt,.016)
  path(q,[[313.5,265.8],[313.6,279],[313.6,299.6,1.9]],4.1,asphalt,.012)
  court([[277,112],[308,110],[331,107],[331,134],[305,136],[276,140]],'#a98a62',.002,'soil')
  court([[276,141],[306,137],[331.1,135.6],[331.5,143],[331.5,162],[276,162]],concrete,.003,'parking')
  for(const [x,z,w] of [[278,146,19],[280,155,16],[307,146,15],[309,155,14]])
    q.foot(x+w/2,z,w,1.6,lawn,.008,0,{role:'green'})
  for(const x of [277.9,309])for(const z of [149.7,158.2]){
    for(let k=0;k<14;k++)q.foot(x+k*1.61,z,.07,3.25,'#ede7d7',.02)
  }
  path(q,[[277.2,153,.8],[305,153],[332.55,152,1.3]],2.4,concrete,.015,'internal','parking')
  // The transverse walk crosses the end of the parking drive at mapRoutes[10].
  const bridgeCourt=path(q,[[277.4,162,1.25],[303,162],[332.4,163],[334.8,163],[336,163],[338,162],[342,162],
    [347,163],[371,163],[383,163],[391,166.5],[395.3,166.5,1.25]],3.8).userData.surface
  // The bridge walk carries the common paved stretch up to the east court fork.
  bridgeCourt.routes=[
    {id:'天佑斋南区/path/45',role:'path',width:3.8,points:[...bridgeCourt.points.filter(([x])=>x<346.59932763),[346.59932763,162.8386574]]},
    {id:'housing.bridgeCourt.eastWalk',role:'path',width:3.8,points:[[363.096931196,161.743163867],...bridgeCourt.points.filter(([x])=>x>368)]}
  ]
  for(const x of [126,157,188,222,244]){
    const link=walk([[x,x<190?141:143],[x+.8,151],[x,x<190?160:162]],2.2)
    // At x=126 the same tree-belt pavement already carries dorm-walk.
    if(x===126)link.userData.surface.routes=[]
  }
  meet(path(q,[[125.8,151.1,.85],[153,152],[185,153],[217,154],[249.1,154,.85]],1.8,paving,.012),
    [125.985049834,151.023920266])
  for(const [x,z,n] of [[278.8,145.8,7],[280,154.8,6],[308,146,5],[310,154,5]])
    q.row(x,z,2.8,0,n,0,4.2)
}
