import * as T from 'three'
import {band,ribbon,roadEdge,roundPaving,soften} from '../ground.js'
import {mall,parkingEntry} from '../library/site.js'
import {zhixing} from '../plan.js'
import {classroomSite,museumSite} from './sites.js'
import {atriumOpening} from './third/layout.js'
import {avenuePoint,pitch} from '../avenue/layout.js'

// Independent paving boundaries in campus coordinates. The tree-lined walks
// between buildings have short visible stretches at either end of the canopy.
export function teachingGrounds({area,roadLine,pad,mouth,road,pave,stone,thirdWalk,granite,concrete,lawn,earth,stripe}){
  function slab(role,...args){
    const mesh=pad(...args)
    if(mesh)mesh.userData.surface={role}
  }
  function parking(x,z,yaw,n,depth=3.2){
    const c=Math.cos(yaw),s=Math.sin(yaw)
    for(let i=0;i<=n;i++)slab('inlay',x+c*i*1.55,z-s*i*1.55,.065,depth,stripe,yaw,.003)
  }
  // Use the same mitred edges as streets.js. The last few metres of a
  // branch meet the receiving strip squarely, even on the sloping mall.
  const north=roadEdge(mall,-1,.45),south=roadEdge(mall,1,.45),ring=roadEdge(zhixing,1)
  // The library forecourt meets the planted court and the teaching walks.
  area([[-26,-55],[-25.4,-67.6],[-20,-71],[-13,-79],[-9,-87],[27,-79],[25,-71],[31,-68],[39,-64],
    [38,-53],[32,-51],[24,-47],[8,-47],[-10,-51]],stone,-.009).userData.surface={role:'plaza'}
  area([[-7,-128],[2,-132],[39,-124],[37,-115],[30,-111],[2,-117],[-5,-118]],stone,-.008).userData.surface={role:'plaza'}
  area([[-2.8,-118.6],[4.8,-116.8],[-1.4,-86.5],[-9.25,-87.2]],stone,-.006).userData.surface={
    id:'teaching.forecourt',role:'path',use:'plaza'
  }
  // The west parking aisle curves south. Pick up its north edge with a
  // swept fork instead of crossing three square-ended asphalt strips.
  const westLane=[[-9,-138],[-7.8,-144],[-7,-152],[-5,-167]]
  const fork=area([[-20,-131.63],[-17.8,-131.7],[-15.3,-132.3],[-13.4,-133.6],[-11.8,-135.5],
    band(westLane,-1.95)[0],band(westLane,1.95)[0],[-7.2,-136.6],[-6.8,-135.9],[-5.8,-135.5],
    [0,-135.6],[18.5,-132.05],[34.4,-128.76],[37.44,-128.26],[36.56,-123.14],
    [33.6,-123.64],[17.5,-126.95],[-.3,-130.36],[-7,-130.2],[-9,-129.7],
    [-10.7,-128.5],[-11.8,-126.5],[-12,-124.1],[-15.4,-123.6],[-16.1,-126.1],
    [-17.6,-128],[-20,-129.15]],road,-.006)
  fork.userData.walkway=true
  fork.userData.surface={role:'internal',routes:[
    {id:'teaching.westAisle',role:'internal',width:5.2,points:[[-20,-130.39,2.48],[-16,-130.6,3.6],[-12,-132],[-7,-132.85],[-.15,-132.98],[18,-129.5],[34,-126.2],[37,-125.7]]},
    {id:'teaching.westFork',role:'internal',width:3.9,points:[[-9,-138],[-10,-134.9],[-12,-132],[-13.4,-128],[-13.7,-123.85,3.44]]}
  ]}
  area([[37.44,-128.26],[39,-127.8],[41,-126.94],[44.3,-126.32],[57.3,-124.12],
    [56.7,-120.48],[43.7,-122.68],[40.5,-123.14],[38,-123.1],[36.56,-123.14]],concrete,-.009).userData.surface={
    id:'teaching.westLot',role:'internal',use:'parking',points:[[37,-125.7,5.2],[40.75,-125.04],[44,-124.5],[57,-122.3]],width:3.7
  }
  for(const x of [6,11.2,16.4,21.6,26.8])slab('inlay',x,-133+x*.195,2.35,.09,stripe,-.193,.002)
  roadLine(westLane,3.9,road,-.01)
  roadLine([[35,-126],[40,-131],[44,-148],[51,-180],[58,-210],[63,-223]],2.3,pave,-.015)
  area([[47,-166],[70,-161.3],[76,-157.2],[72,-142],[43,-149]],stone,-.011).userData.surface={role:'plaza'}
  for(const [x,z] of [[56.4,-162.1],[56,-158.5],[54.1,-151.1],[53.1,-147.8]]){
    for(const s of [-1,1])slab('green',x+4.1*s,z+.85*s,7,1.72,lawn,-.205,-.004)
  }
  area([[37,-129],[43,-142],[52,-140],[60,-135],[61,-121],[54,-117],[40,-118]],concrete,-.018).userData.surface={role:'parking'}
  parking(41,-127.9,-.205,11);parking(42.6,-134.9,-.205,10)
  area([[-17,-179],[-10,-181],[-6,-176],[7,-173],[5,-162],[-15,-167]],concrete,-.008).userData.surface={role:'apron'}
  // The concrete walk continues past the rear entrance. The asphalt flares
  // into its western edge without reaching the far kerb.
  roadLine([[-8,-239],[-7,-226],[-7,-216],[-7.4,-213.3],[-8.6,-210],[-9.5,-206],[-9.85,-203.6],
    [-10.35,-196.91],[-11.2,-189],[-11.5,-184],[-11.2,-181.6],[-10,-178.8]],4.1,concrete,-.011,0,{role:'sidewalk'})
  roadLine([[-10,-178.8],[-6,-170],
    [-10,-151],[-14,-133],[-18,-110],[-22.4,-89],[-28,-58]],4.1,concrete,-.016,0,{role:'sidewalk',linkParts:[1]})
  const rearEdge=[[-43,-209.2],[-32,-207.1],[-22.5,-204.6]]
  roadLine([...mouth(rearEdge,-29.55,-1,2.35,1.3,concrete,-.016),[-27.7,-213],[-25,-218],
    [-23,-219.4],[-20.8,-220.3],[-17,-221],[-9.05,-221]],2.35,concrete,-.016,0,{role:'access'})
  roadLine([[-59,-202],[-59,-199],[-58,-193],[-59,-169],[-55,-157],[-51,-148]],3.6,pave,-.018)
  const ninthJunction=[-60.5,-81]
  // End the service drive at the plaza threshold, clear of the transverse walk.
  roadLine([ninthJunction,[-53,-82],[-42,-80],[-30,-77],[-25,-74],[-22,-70],[-22,-67]],4.5,road,-.015)

  // Teaching 8 and 9 share the same stone field through the garden.
  area(roundPaving([[-155,-95],[-151,-97.8],[-142,-95.2],[-133,-91.4],[-134,-86.7],
    [-141,-87.8],[-148,-89.9]],1.6),earth,-.022).userData.surface={role:'soil'}
  area(roundPaving([[-178,43],[-161,42],[-151,41],[-152,51],[-157,54],[-173,54],[-178,49]],2.5),stone,-.023).userData.surface={role:'plaza'}
  area([[-118,-136],[-96,-140],[-53,-131],[-59,-93],[-64,-63],[-64,-54],[-80,-53],[-105,-57],[-130,-63]],stone,-.024).userData.surface={role:'apron'}
  const ninthWestJunction=[-125.36171816126601,-96.46269781461945]
  // The parking drive takes over at its west end behind Teaching 9.
  roadLine([...mouth(north,-132,-1,4.8,2.4,concrete,-.014),[-131,-62],[-129,-81],ninthWestJunction,
    [-121,-118],[-117.4,-135.6],[-116.5,-137.9],[-115,-140],[-111.6,-143.4],[-109.8,-144.6],
    [-107.8,-145.2],[-105.8,-145.3],[-98,-144],[-78,-140.4],[-62.25615212527958,-137.56610738255034]],4.8,road,-.014)
  area([[-129,-121],[-123,-120],[-127.4,-97.6],[-133.3,-98.6]],concrete,-.02).userData.surface={role:'parking'}
  for(let i=0;i<=12;i++)slab('inlay',-126.4-i*.32,-119+i*1.57,3.2,.08,stripe,-.20,.001)
  area([[-20,-235],[-8,-234],[-9,-224],[-19,-223],[-22,-225],[-21,-230]],concrete,-.026).userData.surface={role:'apron'}
  roadLine([[-113,-133],[-118,-110],[-123,-86],[-126,-65]],3.45,concrete,-.012,0,{role:'sidewalk'})
  roadLine([[-159,-104],[-152,-101],[-140,-99],ninthWestJunction],3.55,road,-.016)
  // The east wing and the administration car park leave a narrow strip beside the sidewalk.
  roadLine([...mouth(north,-64,-1,3.8,2.3,concrete,-.015),[-64,-64],[-62.4,-73],ninthJunction,
    [-58.44660151065157,-94.0264326949323],[-51.8,-127.5],[-51.8,-130],[-54.93979610058605,-136.69956492800208]],3.8,road,-.015,0,
    {id:'teaching.ninth.eastAisle'})
  const gardenFork=[-146,-72],gardenLoopFork=[-144.5,-70],gardenJoin=[-142.8,-75.8]
  for(const line of [
    [[-178,-54],[-171,-55],[-166,-57],[-162,-61],[-157,-62],[-153,-61],[-150,-63],[-149,-69],gardenFork,[-144,-75],gardenJoin,[-141,-83],[-141,-91],[-140,-97.2]],
    [[-173,-88],[-166,-83],[-159,-79],[-154,-74],[-151,-72],gardenFork,gardenLoopFork,[-143,-68],[-139,-65],[-136,-68],[-132,-71]],
    [[-176,-43],[-174,-46],[-168,-49],[-161,-51],[-153,-51],[-147,-52],[-142,-57],[-139,-65]]
  ])roadLine(line,1.44,stone,-.011)
  for(const arc of [[gardenLoopFork,[-143,-70],[-140,-72],[-139.5,-74]],[[-139.5,-74],[-139,-76],[-141,-77],gardenJoin]])
    roadLine(arc,1.44,stone,-.011,0,{use:'courtyard'})
  area([[-101,-68],[-81,-64],[-83,-50],[-105,-50]],stone,-.011).userData.surface={role:'plaza'}
  area([[-105,-47],[-98,-48],[-99.5,-43.5],[-105,-42]],stone,-.011).userData.surface={role:'apron'}
  area([[-191,-15],[-173,-24],[-142,-28],[-121,-30],[-108,-22],[-112,1],[-125,37],[-174,48],[-192,40]],stone,-.025).userData.surface={role:'apron'}
  area([[-178,-9],[-165,-12],[-160,10],[-162,30],[-174,32]],lawn,-.019).userData.surface={role:'green'}
  roadLine([[-223,-27],[-210,-27],[-191,-30],[-178,-32],[-151,-36],[-131,-38],[-106,-42],[-102,-43.1],[-100,-44.7],[-99.5,-46]],3.1,pave,-.012)
  // Two approaches share the paved bridgehead and one through axis.
  const eighthBridge=[-158,53,2.4],eighthMerge=[-165,53-7/19]
  const eighthWestWalk=[[-210,-27],[-208,-10],[-208,10],[-204,37],[-202,46],[-195,50],[-177,52]]
  roadLine([...eighthWestWalk,[-158,54],[-150,57],[-149,60]],4.35,stone,-.013,0,
    {generate:false,points:[...eighthWestWalk,eighthMerge,eighthBridge]})
  roadLine([[-211,52],[-197,54],[-179,56],[-160,54]],5.6,stone,-.016,0,
    {generate:false,points:[[-211,52],[-197,54],[-179,56],eighthMerge]})
  roadLine([...mouth(south,-135,1,4.8,1.7,stone,-.014),[-134,-34],[-132,-26],[-121,-24.5],[-119,-23.8],[-117.5,-22.3],[-117,-20],[-117,-12],[-118,6],[-119,19]],4.8,stone,-.014,0,{role:'access',id:'teaching.eighth.entry'})
  roadLine([[-151,55],[-145,57],[-137,55],[-124,49],[-113,40],[-103,29],[-96,17],[-90,9],[-81,4],[-68,4]],2.8,stone,-.014,0,
    {ends:[null,'亲水步道止于图书馆西塔外的临湖铺装，前方为塔基与水岸']})
  slab('plaza',-138,-34.3,14.5,17.2,stone,.13,-.009)

  // Teaching 1–3 and the large stone apron behind the east bridgehead.
  // Round the lawn end tangent to the parking aisle and the inside of the lake walk.
  const lawnEnd=new T.CubicBezierCurve(new T.Vector2(88.9,22.19),new T.Vector2(94.5,24.26),
    new T.Vector2(94.5,20.46),new T.Vector2(89,18.71)).getPoints(28).map(p=>p.toArray())
  area([[82,-61.25],[140,-68],[149,20],[98,26],[94,18],[89,17],[84.2,-55],[82.7,-57.5]],concrete,-.021,atriumOpening).userData.surface={role:'apron'}
  area([[99,18],[99,25],[89,24],...lawnEnd,[89,17]],stone,-.017).userData.surface={role:'apron'}
  // The parking aisle flares across the north ends of both rows of bays.
  area([[67,-56.7],[80.6,-58.65],[82.1,-58.63],[83.3,-58.13],[84.7,-57.92],
    [86.1,-57.99],[101.5,-60.05],[102,-55],[92,-54.2],
    [86,-53.2],[83.6,-51.6],[82,-48.6],[74,-48.4],[68,-50]],road,-.013).userData.surface={
    id:'teaching.third.northAisle',role:'internal',width:5.1,
    points:[[67.5,-53.35,6.78],[74,-53.1,9.3],[...parkingEntry.at(-1),10],[86,-55.6,4.8],[101.75,-57.525]]
  }
  // The east aisle follows the tower wall. Its outer edge meets the side
  // walk on the library parking grid, with two banks of bays along the walk.
  roadLine([...mouth(south,136.7,1,5.4,2.15,concrete,-.012),[138.1,-55.4],[146.6,19.6]],5.4,road,-.012,0,
    {id:'teaching.third.eastAisle',role:'internal',ends:[null,'三教东侧停车车道尽头有半圆形回车场，外接湖边石铺步道']})
  area([[143.91,19.9],[149.29,19.3],[149.3,21],[148.8,22],[147.5,22.7],[145.8,22.9],
    [144.8,22.5],[144.2,21.6]],road,-.012).userData.surface={role:'junction'}
  roadLine([[136.7,-57.5],[141,-18.5],[144.9,17]],.16,stripe,-.003,0,{role:'inlay'})
  parking(142.1,-36,-1.461,10,2.6)
  parking(145.3,-7.2,-1.461,14,2.6)
  // One stone field from the glass entry around the asphalt turning head to the lake walk.
  area([[119,20.96],[143.68,18.2],[143.91,19.9],[144.2,21.6],[144.8,22.5],
    [145.8,22.9],[147.5,22.7],[148.8,22],[149.3,21],[149.29,19.3],
    [154,20],[164,21],[170,18],[183,20],[185,31],[163,31],[156,28],
    [150,26.2],[130,27.8],[119.8,28.9]],thirdWalk,-.005).userData.surface={role:'apron'}
  // Keep the two route segments on one continuous stone walk past the bench.
  const seam=[153,29.65]
  const narrow=soften([[133,31.2],[148,31.2],[151,29.65],seam],1.6)
  const lakeside=soften([seam,[155,29.65],[158,31.8],[165,32.1],[171,32.2],[175.4,34.4]],1.6)
  area([[82.64,22],[100,25.9],[113,25.9],[126,25.8],
    ...soften([[130,27],[130,30.375],[133,30.375]],1.1).slice(0,-1),
    ...band(narrow,-.825,.825),
    ...soften([[115,32.6],[106,31.4],[98,29.8],[91,27.1],[82.64,23.718]],3.5)],stone,-.007).userData.surface={
    id:'teaching.third.lakeWalk',role:'path',width:1.65,points:[[82.64,22.859],[91,25.49,3.2],[98,27.6,4.3],
      [106,28.65,5.5],[115,29.2,6.7],[126,29.2,6.8],[129,30,5],[130.6,31.2],...narrow]
  }
  area(ribbon(lakeside,1.65),stone,-.013).userData.surface={id:'teaching.third.lakeLink',role:'path',points:lakeside,width:1.65}
  // Carry the rainbow bridge forecourt finish through both pedestrian courts.
  area([[168,-61],[221,-68],[229,-23],[230,14],[225,21],[180,28],[168,21]],stone,-.023).userData.surface={role:'apron'}
  area([[175,-26],[228,-30],[232,15],[184,21]],stone,-.018).userData.surface={role:'apron'}
  area([[188,-18],[197,-19],[198,-3],[201,7],[190,8]],lawn,-.012).userData.surface={role:'green'}
  roadLine([...mouth(south,166.7,1,4.1,1.65,concrete,-.015),[170,-33],[171,-13],[172,11],[173,18],[174,21],[175.7,22.9],[178,24],[181,24.3]],4.1,stone,-.015)
  roadLine([...mouth(south,229,1,3.1,1.55,stone,-.013),[230,-57],[232,-29],[234,-8],[236,12],[238,19]],3.1,stone,-.013)
  roadLine([[232,-28],[242,-30],[258,-31],[268,-33]],1.9,stone,-.015,0,{role:'access'})
  area([[262,-68],[305,-75],[316,16],[292,13],[277,9],[258,11],[252,8]],stone,-.021).userData.surface={role:'apron'}
  area([[289,-59],[300,-60],[303,-35],[285,-33]],lawn,-.014).userData.surface={role:'green'}
  area([[285,-26],[303,-27],[304,-7],[299,-5],[282,-8]],lawn,-.014).userData.surface={role:'green'}
  roadLine([...mouth(south,262.5,1,3.6,1.55,concrete,-.017),[262.6,-74],[261,-66],[260,-42],[257,-21],[253,8]],3.6,stone,-.017)
  const zeroWestEntry=[316,-62.75]
  roadLine([...mouth(south,310,1,4.3,1.85,concrete,-.016),[313,-77],zeroWestEntry,[317,-58],[320,-42],[322,-35],[322,-31.4],
    [319,-21],[319,-6],[320,10],[319,17],[314,20]],4.3,concrete,-.016)
  const crossAisle=[[322,-32.6],[335,-34],[369,-37],[386,-39]]
  const zeroWestJunction=[326.25,-32.6-4.25*1.4/13]
  const lotEdge=band(crossAisle,-1.85)
  const mallLotEdge=[[333.6,-84.6],[351,-85.6],[367,-86.5],[381,-88]]
  area([[317,-68.5],[317.8,-67.1],[318.8,-66],[320.3,-64.85],[321.354,-63.728],
    [318.646,-61.672],[318.38,-61.63],[316,-61.2],[315.5,-64.1]],concrete,-.011).userData.surface={role:'junction'}
  // The old aisle meets the west walk. Motor access through the walk is unverified.
  const westMouthX=zeroWestJunction[0]-1.85*1.4/Math.hypot(13,1.4)
  const zeroWestAisle=[[320,-62.7],[322.2,-59.8],[325,-55],[326.2,-44],
    ...mouth(lotEdge,westMouthX,-1,3.4,1.6,concrete,-.011).reverse()]
  roadLine(zeroWestAisle,3.4,road,-.011,0,{id:'teaching.zero.westAisle',generate:false,
    points:[zeroWestEntry,...zeroWestAisle,zeroWestJunction]})
  // Teaching 0 is a proposed building over the surveyed lot. Keep the
  // full strips for footprint clipping, including the isolated court inside.
  roadLine(crossAisle,3.7,concrete,-.015,0,{role:'internal',use:'parking',id:'teaching.crossAisle'})
  area([[339.2,-82.25],[379,-86],[384,-40],[371,-38],[354,-37],[343,-37]],concrete,-.024).userData.surface={role:'parking'}
  for(let i=0;i<4;i++){
    const x=343.7+9.7*i,z=-60.6-i*.88
    const aisle=[...mouth(mallLotEdge,x-2.25,1,4.7,1.54,road,-.012),[x+1.21,z+13],
      ...mouth(lotEdge,x+2,-1,4.7,1.25,concrete,-.012).reverse()]
    // The proposed east wing cuts into the court end of the third strip.
    // Centre the clear part between its painted edge and the wall at x=364.88.
    let points=aisle.slice()
    if(i===2){
      const edge=band(aisle,2.35)
      points=[...aisle.slice(0,-2),[363.55,-45.4,2.6],
        ...edge.slice(-2).map(([u],j)=>[(u+364.88)/2,aisle.at(j-2)[1],364.88-u])]
    }
    // The last 1.25 units of the approach are paved by mouth(), up to the cross aisle.
    const [a,b]=points.at(-2),[u,v,w=4.7]=points.at(-1),t=1.25/Math.hypot(u-a,v-b)
    points.push([u+t*(u-a),v+t*(v-b),w])
    roadLine(aisle,4.7,road,-.012,0,{id:`teaching.aisle.${i}`,use:'parking',generate:false,points})
    // Paint bypasses footprint clipping. Skip only the stripes under the north and east wings.
    for(let j=-11;j<=11;j++){
      const row=z+j*1.72
      if(i<2&&row>-54.96&&row< -45.4)continue
      if(i===2&&row>-56.09)continue
      slab('inlay',x+3.86+j*.154,row,3.1,.072,stripe,.093,-.002)
    }
  }
  // Two stair flights face the avenue. The planter between them is solid.
  const thirdCourt=pad(110,-68,22,19,stone,.104,-.009)
  if(thirdCourt)thirdCourt.userData.surface={role:'plaza',use:'apron'}
  // Keep the stone field clear around the statue.
  const panel=(a,b,d,e)=>[avenuePoint(a,d),avenuePoint(b,d),avenuePoint(b,e),avenuePoint(a,e)]
  const statueCourt=area(panel(185.12,223,-6.08,5.52),pave,-.004)
  if(statueCourt)statueCourt.userData.surface={role:'plaza',routes:[
    {id:'teaching.second.entry',role:'access',use:'link',width:2.4,points:[classroomSite.point(210,-64),classroomSite.point(210,-56.04)],
      ends:[null,'二教门廊前接通往 2101 教室的内院地面']}
  ]}
  // A single ring keeps all four mitres intact around the plinth.
  const frame=r=>panel(200.057-r,200.057+r,1.192-r,1.192+r)
  area(frame(2.31),granite,-.004,frame(2.13)).userData.surface={id:'statue/frame',role:'inlay',median:true}
  area(frame(2.13),stone,-.004).userData.surface={role:'kerb',median:true}
  // Carry the slab field to the two building ends along the north edge.
  area([[232,6.5],[238,7],[243,8],[250,7],[257,8.5],[261,10],
    [260.8,12.5],[233,15.5]],stone,-.0145).userData.surface={role:'apron'}

  // Four rear service lanes, with vehicle courts behind buildings 4–7.
  area([[69,-112],[119,-117],[125,-87],[117,-80],[82,-78],[71,-79]],stone,-.019).userData.surface={role:'plaza',routes:[
    {role:'access',use:'link',id:'teaching.fourth.museum',width:1.8,points:[[105.00612617294644,-82.58226372166882],museumSite.point(97,-103.73)],
      ends:[null,'四教柱廊下的通道通至校史博物馆玻璃门，门内为序厅']}
  ]}
  area([[78,-176],[117,-176],[124,-119],[84,-117],[75,-130]],concrete,-.022).userData.surface={role:'parking'}
  area([[82,-161],[109,-160],[112,-134],[82,-128]],lawn,-.019).userData.surface={role:'green'}
  roadLine([[70,-224],[66,-204],[61,-181],[57,-165],[53,-148],[48,-125],[42,-92],[38,-62]],3.4,pave,-.021)
  roadLine([[63.63513513513514,-193.1216216216216],[73,-190],[87,-187],[106,-184],[121,-180]],2.7,concrete,-.02,0,{id:'teaching.fourth.rearWalk',use:'apron'})
  roadLine([[56.294117647058826,-162],[75,-160],[78.4,-159.32]],3.4,stone,-.015,0,{role:'access',id:'teaching.fourth.sideEntry'})
  // This stone landing is surrounded by the court lawn at both ends.
  area([[86.2,-154],[94,-152.1],[101.5,-146.6],[104,-143.4],[96,-144.7],
    [85,-148.3]],stone,-.015).userData.surface={role:'apron',id:'teaching.fourth.garden',landing:true}
  area([[84,-100],[101,-102.3],[103.4,-84],[86.5,-81.8]],stone,-.011).userData.surface={role:'plaza'}
  const rearWalk=[[143.1,-92],[152.5,-93.5],[172,-96],[208,-99],[231,-100.6],[253,-103.4],[278,-105.5],[300,-108],[327,-111.0375],[350,-113],[381,-116]]
  const rearNorth=band(rearWalk,-1.875)
  roadLine([...mouth(ring,132.4,1,4.25,3.1,road,-.009),[131.8,-198.8],[133.3,-186],[135.4,-165],[138.6,-139],
    [141.8,-111],[143.41,-88.35]],4.25,road,-.013)
  const fifthRearFork=[154.04,-187.99],fifthFrontTie=[157,-93.5-4.5*2.12/16.5]
  // Preserve the flared concrete lip, but stop the approach at the transverse walk.
  const fifthSide=[[133,-191],fifthRearFork,[156.6,-167],[158,-154],[160.6,-130],[162,-103],[158,-96]]
  roadLine([...fifthSide,[145,-92.3]],3.9,concrete,-.015,0,{generate:false,points:[...fifthSide,fifthFrontTie]})
  // The stair walk flares against the east kerb of the 4.25-wide lane.
  const stairWalk=area([[138.35,-158.6],[138.76,-157.5],[139.53,-156.72],[140.7,-156.15],
    [143.24,-155.3],[153.72,-153.9],[162.25,-152.49],[161.75,-149.51],
    [153.28,-150.9],[142.76,-152.3],[140.76,-152.55],[139.96,-152.4],
    [139.49,-151.95],[139.25,-151.3]],stone,-.012)
  stairWalk.userData.walkway=true
  stairWalk.userData.surface={id:'teaching.stairWalk',role:'access',width:3,
    points:[[138.8,-154.95,7.36],[140.73,-154.35,3.6],[143,-153.8],[153.5,-152.4],[162,-151]]}
  area([[152,-189],[211,-177],[216,-142],[217,-106],[209,-99],[168,-95],[161,-108]],concrete,-.023).userData.surface={role:'parking'}
  area(roundPaving([[181,-167],[199,-164],[201,-135],[182,-133]],1.4),lawn,-.016).userData.surface={role:'green'}
  area([[182,-116],[203,-119],[204,-105],[183,-103]],concrete,-.017).userData.surface={role:'apron'}
  roadLine([fifthRearFork,[205,-178],[219,-175],[237,-171]],2.45,concrete,-.016)
  // The narrow aisle beside Teaching 5 and the loading apron of Teaching 6
  // are separated by a strip of trees. Leave a crossing at the stair.
  roadLine([[178.6,-169],[180.3,-153],[181.4,-143],[184.6,-115]],3.6,concrete,-.012,0,{role:'access'})
  roadLine([[215.8,-141.5],[224,-141],[235,-142],[246,-143]],2.9,stone,-.015,0,{role:'access'})
  area([[234,-178],[289,-166],[300,-109],[278,-104],[242,-102],[236,-130]],concrete,-.022).userData.surface={role:'parking'}
  area([[263,-147],[284,-149],[286,-121],[266,-119]],concrete,-.017).userData.surface={role:'apron'}
  area([[267,-141],[274,-142],[275,-127],[268,-126]],lawn,-.014).userData.surface={role:'green'}
  slab('apron',280,-126,4,8,concrete,.1,-.014)
  // The loading lane ends square to the uninterrupted mall walk. Mark the
  // crossing of the building-side path before the final paved landing.
  roadLine([...mouth(ring,239.7,1,4.7,3,road,-.008),[239.9,-174],[240,-165],[241.2,-149],[244,-132],
    avenuePoint(248.775,-26),avenuePoint(248.775,-8.33)],4.7,road,-.011)
  for(let j=-4;j<=4;j++)slab('inlay',...avenuePoint(248.775+j*.5,-18),.245,1.96,stripe,pitch,.002)
  area([[235.2,-175],[242,-173.7],[248,-170.3],[251,-142],[254,-109],[246,-107],[241,-132],[239,-138],[234.5,-139],[234,-149]],road,-.014).userData.surface={role:'junction'}
  area([[215,-185],[221,-184],[224,-147],[229,-103],[222,-100],[218,-140]],pave,-.024).userData.surface={role:'sidewalk'}
  roadLine([...mouth(ring,217.9,1,3.55,2.35,road,-.012),[218.4,-177.5],[219.7,-162],[221,-144],[223.5,-120],
    ...mouth(rearNorth,225.4,-1,3.55,1.8,concrete,-.012).reverse()],3.55,road,-.012)
  area([[221.4,-177],[234,-174],[231,-146],[223.5,-144]],lawn,-.018).userData.surface={role:'green'}
  area([[224,-138],[236,-139],[240,-134],[243,-105],[228,-103]],lawn,-.018).userData.surface={role:'green'}
  roadLine([...mouth(ring,316.4,1,4.25,2.9,road,-.008),[316,-159],[317,-154],[319.5,-131],
    ...mouth(rearNorth,321.6,-1,4.25,1.9,concrete,-.013).reverse()],4.25,road,-.013)
  roadLine([[309,-168],[311.8,-147],[313.1,-128],[314.8,-114],[314.7,-110]],2.7,concrete,-.016,0,{role:'sidewalk'})
  area([[325,-157],[366,-149],[370,-109],[334,-105]],concrete,-.022).userData.surface={role:'parking'}
  area([[347,-137],[358,-138],[360,-119],[348,-118]],lawn,-.018).userData.surface={role:'green'}
  // Keep both original ribbons. Centre the walks on the paving left clear
  // by the ends of Teaching 5 and 7 and the projecting stair tower of Teaching 4.
  roadLine(rearWalk,3.75,pave,-.014,0,{id:'teaching.rearWalk',generate:false,points:[
    ...rearWalk.slice(0,2),[169,-95.62],[173,-95.14,1.84],[184,-96.22,2.18],[188,-97.33],
    [204,-98.67],[207.5,-97.89,1.62],[218,-98.84,2.08],[222,-99.97],...rearWalk.slice(4,-2),
    [340,-112.12],[343,-111.37,1.7],[350,-112.12,1.95],[361,-113.14,1.88],[367.5,-113.76,1.86],
    [371,-115.03],rearWalk.at(-1)
  ]})
  const fourthWalk=soften([avenuePoint(76,-13.1),avenuePoint(117,-13.1),avenuePoint(124,-11.25),
    avenuePoint(151,-11.25),avenuePoint(158,-14.1),fifthFrontTie],3)
  roadLine(fourthWalk,2.05,pave,-.004,0,{id:'teaching.fourth.frontWalk',generate:false})
  // The worn track has two ruts and a pale fan just above the bend.
  area(roundPaving([[375.2,-167],[378.1,-174],[380.2,-184],[381.5,-195],[381,-209],
    [380.8,-221],[384.3,-221],[385.8,-208],[386.7,-196],[387.5,-188],[386.7,-187],
    [382.6,-177],[379.2,-169],[376.9,-166]],1.45),earth,-.019).userData.surface={role:'soil'}
}
