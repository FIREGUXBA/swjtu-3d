import * as T from 'three'
import {car} from '../life.js'
import {rng} from '../kit.js'
import {METRES} from '../scale.js'
import {axis,hallWidth,lakeZ,thirdSite} from '../teaching/third/layout.js'
import {sitePaths,parkingEntry,parking,sideDrive,thirdForecourt,sideCourt,rearSteps,shorePath,podiumPath,northWalk,sideStairPath,plazaOutline,lakeRoad} from './site.js'
import {libraryPoint,libraryScale,parkingYaw,sitePoint} from './placement.js'
import {entranceLane} from './layout.js'
import {stairProfile} from './stairs.js'
import {groundTools,ribbon,soften} from '../ground.js'

// Keep the route outlines separate, but share one stone finish across the
// forecourts, stair aprons and pedestrian paths on both sides of the library.
export function libraryGrounds(k,{road,stone,plant,light,bench}){
  const {box,block,cylinder}=k,random=rng(751)
  const {area:surface}=groundTools(k)
  // The entrance continues past the islands. The second aisle runs midway
  // between the paired rows, with a cross aisle beyond the planted noses.
  surface(soften(parking,2.7,true),road,-.014).userData.surface={role:'parking',routes:[
    {id:'library.parking.east',role:'internal',points:[parkingEntry.at(-1),sitePoint(34,15)],width:7,
      ends:[null,'东排停车道止于停车场临湖斜边，外侧为湖岸步道']},
    {id:'library.parking.middle',role:'internal',points:[sitePoint(20.8,-50.5),sitePoint(20.8,3)],width:4.16,
      ends:[null,'两排停车岛之间的车道在临湖斜列车位前收口']},
    {id:'library.parking.cross',role:'internal',points:[sitePoint(9,-50.5),sitePoint(34,-50.5)],width:3.8}
  ]}
  surface(plazaOutline,stone,-.011).userData.surface={role:'plaza',routes:[
    {id:'library.mainSteps',role:'access',use:'link',width:2*(entranceLane-stairProfile.bedHalf)*libraryScale,
      points:[libraryPoint(entranceLane,-60),libraryPoint(entranceLane,stairProfile.stairFoot)],
      ends:[null,'馆前广场的入口通道止于中央花池旁的大台阶，拾级可至阅览厅']}
  ]}
  surface(thirdForecourt,stone,-.023).userData.surface={role:'plaza'}
  surface(sideCourt,stone,-.017).userData.surface={role:'plaza'}
  surface([[35.6,-34.2],[39.7,-33.6],[38.92,-30.7],[35,-31.15]],stone,-.022).userData.surface={role:'apron'}
  surface(rearSteps,stone,-.018).userData.surface={role:'apron',routes:[
    {id:'teaching.third.lakeEntry',role:'access',use:'link',width:hallWidth*4/30,
      points:[thirdSite.point(axis,-40),thirdSite.point(axis,lakeZ-1.8-5*.185)],
      ends:[null,'湖岸步道接三教玻璃中庭入口，五级台阶从此处起步']}
  ]}
  // Offset the whole polyline, with mitred corners, so the paving is a
  // continuous strip even around the two tight turns at the stair foot.
  for(const [i,[path,width]] of sitePaths.entries()){
    const points=soften(path,width*.8)
    const role=path===parkingEntry?'internal':path===sideDrive?'sidewalk':
      [shorePath,podiumPath,northWalk].includes(path)?'path':'access'
    surface(ribbon(points,width),path===parkingEntry?road:stone,-.006).userData.surface={
      id:`library.sitePaths.${i}`,role,points,width,
      use:path===parkingEntry?'parking':path===sideStairPath?'apron':undefined
    }
  }
  const stripe='#ebe9d7',kerb='#aaa99e'
  const paint=[0xecede8,0x405367,0xb5bdc1,0x713938,0x263240].map(car)
  const enamel=new T.MeshLambertMaterial({vertexColors:true})
  function parked(x,z,yaw){
    const model=k.mesh(paint[Math.floor(random()*paint.length)],enamel,x,.005,z,yaw)
    model.scale.set(1/METRES,1,1/METRES)
    block(x,z,1.08,2.45,yaw)
  }
  // Parking modules run between surveyed endpoints. Leave a break for the
  // two pedestrian crossings on the longer island.
  function row(from,to,count,occupied=[],flipped=false){
    const [x,z]=sitePoint(...from),[a,b]=sitePoint(...to)
    const yaw=Math.atan2(z-b,a-x),length=Math.hypot(x-a,z-b)
    const line=(t,w,d)=>box(x+(a-x)*t,.007,z+(b-z)*t,w,.019,d,stripe,yaw)
    for(let i=0;i<=count;i++)line(i/count,.055,2.92).userData.surface={role:'inlay'}
    for(const side of [-1,1])box((x+a)/2+side*Math.sin(yaw)*1.45,.008,(z+b)/2+side*Math.cos(yaw)*1.45,length,.019,.053,stripe,yaw).userData.surface={role:'inlay'}
    for(const i of occupied){
      const t=(i+.5)/count
      parked(x+(a-x)*t,z+(b-z)*t,yaw+(flipped?Math.PI:0))
    }
  }
  // Leave clearance between the corners of the angled perimeter bays.
  row([8.6,-53.9],[25,-53.9],12,[1,9,11])
  row([2.9,-46.3],[7.05,-53.15],6,[4])
  row([1.6,-36.8],[6.28,-24.18],9,[0,3,4,7])
  row([6.39,-23.82],[10.76,-1.72],16,[3,12])
  row([11.6,-.58],[21,6.1],8)
  for(const side of [-1,1]){
    const x=15.1+side*2.17,u=26.5+side*2.17
    row([x,-45],[x,-12],23,side<0?[2,8,16,19]:[6,13],side>0)
    row([u,-45],[u,-20],17,side<0?[1,11]:[4,5,15],side>0)
    row([u,-17],[u,9],18,side<0?[3,8,13,17]:[5,14],side>0)
  }
  for(let i=0;i<7;i++){
    const [a,b]=sitePoint(26.5,-19.82+.44*i)
    box(a,.009,b,7.22,.02,.18,stripe,parkingYaw).userData.surface={role:'inlay'}
  }
  // Low planted noses and slender separators terminate both pairs of rows.
  for(const [u,from,to] of [[15.1,-45,-12],[26.5,-45,-20],[26.5,-17,9]]){
    const [x,z]=sitePoint(u,(from+to)/2)
    box(x,.05,z,1.27,.14,to-from,kerb,parkingYaw).userData.surface={role:'kerb'}
    box(x,.13,z,1.03,.065,to-from,'#748052',parkingYaw).userData.surface={role:'green'}
  }
  // The round kerb meets the straight section at its half-width.
  const offset=Math.sqrt(1.86**2-(1.27/2)**2)
  for(const [u,v] of [[15.1,-12],[26.5,9]]){
    for(const end of [-45-offset,v+offset]){
      const [a,b]=sitePoint(u,end)
      cylinder(a,.051,b,1.84,1.86,.14,kerb,18).userData.surface={role:'kerb'}
      cylinder(a,.123,b,1.65,1.66,.055,'#647c43',18).userData.surface={role:'green'}
      for(const d of [-1,0,1])plant(...sitePoint(u+d,end),1.44,0,true,true)
    }
  }
  // The small oval bed sits off the axis of the stair-to-lot connection.
  const [cx,cz]=libraryPoint(45,-25.8)
  for(const [y,r,h,col] of [[.15,4.68,.37,kerb],[.37,4.32,.13,'#587337']]){
    const ring=cylinder(cx,y,cz,r,r,h,col,32)
    ring.userData.surface={role:col===kerb?'kerb':'green'}
    ring.scale.z=.71;ring.rotation.y=-.47
  }
  block(cx,cz,7.9,5.2,-.47)
  for(let j=0;j<17;j++){
    const a=j*2.4,r=Math.sqrt(j/17)
    const shrub=cylinder(cx+3.36*r*Math.sin(a),.8,cz+2.44*r*Math.cos(a),.61,.96,.83+random()*.6,j%3?'#647a41':'#445f37',8)
    shrub.rotation.y=a
  }
  // Keep the walk and its kerb clear behind the arch.
  for(const [x,z] of [[40,-49.34],[44,-49.76],[48,-50.18],[54,-50.8],[63,-51.74],[55,-48],[47,-47],
    [56,-26],[60,-19],[63,-12],[65,-6],[65,0],[70,5],[76,8]]){
    plant(x,z,7.5+random()*3,3)
    for(let i=-1;i<=1;i++)plant(x+i*.73,z+i*1.15,1.6,0,true)
  }
  for(const [u,v] of [[-8,-32],[10,-56.95],[27,-57],[39,-46],[39,12],[48,-55],[83,-55],[95,32]])light(...sitePoint(u,v))
  // Footpaths pass inland of the wooded points. Keep the narrowest part
  // behind the tower clear and leave breaks for views across the inlet.
  for(const [x,z,w,d,n] of [[52,12,5,3,9],[61,10,3,2,4],[71,18,5,4,8],[82,33,4,3,7],
    [110,36,5,3,7],[134,42,11,3,11],[163,37,9,4,9],[-65,-13,5,4,9],[-72,-20,5,4,9],[-88,-17,7,7,13],[-97,-8,7,8,12],[-102,10,7,9,12]]){
    for(let i=0;i<n*3;i++)plant(x+(2*random()-1)*w,z+(2*random()-1)*d,i<n?8+random()*6:1.5+random()*2,i%4===0?1:0,i>=n)
  }
  for(const i of [2,4,6,8]){
    const [x,z]=shorePath[i]
    light(x+2.8,z+3.4);bench(x,z+3.1,i<5?-.4:0)
  }
  // Densest crowns are along the water. Leave the deck, crossings and the
  // view towards the reading room open between groups.
  for(const [x,z,dx,dz,n] of [[-55,-40,4.1,-2.6,6],[-70,-39,3.5,1.1,5],[-92,-8,4.1,-1.9,7],
    [-102,32,2,-3,6],[-108,64,4.1,-.91,12],[-35,78,3.6,-.35,5],[15,63,3.8,-.65,7],
    [44,45,4.3,.22,9],[85,50,3.7,.83,9],[161,-55,0,4.8,17],[176,-52,-.1,4.4,17]]){
    for(let i=0;i<n;i++){
      const a=x+dx*i,b=z+dz*i
      plant(a,b,7.4+random()*4,i%3?1:0)
      plant(a+1.6,b+.48,2.7,0,true)
    }
  }
  for(let i=10;i<lakeRoad.length-3;i++){
    const [x,z]=lakeRoad[i],[a,b]=lakeRoad[i+1]
    for(let j=0;j<a-x;j+=4.2){
      const u=x+j,v=z+(b-z)*j/(a-x)
      if([0,137,184,202].some(c=>Math.abs(u-c)<6))continue
      plant(u,v-7.8,10+random()*4,j%3?0:3)
      plant(u+1.7,v-10,2.6,0,true)
    }
  }
  for(const [x,z] of [[-49,79],[-40,79],[-36,78.5],[-29,78],[-20,77],[-13,76.5],[-5,75],[1,72.8],[7,68.8]])plant(x,z,11,1)
}
