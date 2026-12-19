import {residence} from './housing.js'
import {engineering} from './east.js'
import {eastOrigin,eastYaw,eastSurface} from './east-ground.js'
import {soften} from './ground.js'
import { facade } from './teaching/buildings.js'
import { rng } from './kit.js'

// The surrounding blocks follow the university's campus plan. Repeated
// wings share their facade materials with the more detailed teaching zone.
const stone='#d2c5ae', cream='#e9e2d4', bronze='#a26146', brick='#985840'
const roof='#a9a9a0', slate='#425560', glass='#416670', leaf='#637c41'
const paving='#c9c4b9', asphalt='#787b7a', paint='#ede7d7'
const pi=Math.PI

function district(world,trees,random,name,cx=0,cz=0,yaw=0) {
  const kit=world.kit(cx,cz,yaw,name)
  const {box,block,sign}=kit
  const c=Math.cos(yaw),s=Math.sin(yaw)
  function tree(x,z,type=0,h=9+random()*5) {
    trees.plant(cx+c*x+s*z,cz-s*x+c*z,h,type)
  }
  function row(x,z,dx,dz,n,type=0,h=11) {
    for(let i=0; i<n; i++) tree(x+i*dx,z+i*dz,type,h+3*random())
  }
  function foot(x,z,w,d,color=paving,height=.004,r=0) {
    box(x,height-.05,z,w,.1,d,color,r)
  }
  function road(x,z,w,d) {
    const alongZ=d>w, len=Math.max(d,w)
    foot(x,z,w+3.6,d+3.6,'#b5b3ac',-.008)
    foot(x,z,w,d,asphalt,alongZ?.003:.007)
    if(Math.min(d,w)>=7) for(let i=4;i<len;i+=7) {
      const a=i-len/2
      box(x+(alongZ?0:a),.018,z+(alongZ?a:0),alongZ?.12:2.5,.012,alongZ?2.5:.12,paint)
    }
  }

  function wing(x,z,w,d,n,type='cream',accent=stone,angle=0,rise=3.5) {
    const h=n*rise
    const ca=Math.cos(angle),sa=Math.sin(angle)
    const panel=(u,y,v,b,height,t,m)=>box(x+ca*u+sa*v,y,z-sa*u+ca*v,b,height,t,m,angle)
    facade(kit,x,h/2,z,w,h,d,n,type,angle)
    block(x,z,w,d,angle)
    panel(0,.25,0,w+.24,.5,d+.24,'#867b6a')
    panel(0,h+.05,0,w+.71,.36,d+.71,cream)
    panel(0,h+.255,0,w-.3,.09,d-.3,roof)
    // Recessed service cover and parapets give the aerial view more depth.
    if(Math.max(w,d)>19) {
      const u=w*.2*(random()-.5), v=d*.47*(random()-.5)
      panel(u,h+1.06,v,Math.min(w*.65,7),1.6,Math.min(d*.59,6.2),accent)
      panel(u,h+1.94,v,Math.min(w*.65,7)+.38,.19,Math.min(d*.59,6.2)+.38,cream)
    }
    for (const k of [-1,1]) {
      panel((w/2-.38)*k,h*.5,0,1.04,h,d+.22,accent)
      if(d>25) panel(0,h*.5,(d/2-.43)*k,w+.37,h,1.12,accent)
    }
    for(let i=1;i<n;i++) {
      const band=type==='gallery' || type==='glass' || i===n-1
      if(band)panel(0,i*rise,0,w+.6,.18,d+.6,cream)
    }
    return h
  }

  function entry(x,z,w,label,front=1) {
    box(x,1.82,z,w,3.6,.66,glass)
    box(x,3.81,z+front*.91,w+1.1,.38,3.12,cream)
    box(x,4.29,z+front*.88,w+.5,.87,2.4,bronze)
    for(let i=0;i<=6;i++)box(x+w*(i/6-.5),1.82,z+front*.38,.09,3.61,.08,slate)
    for(const k of [-1,1]) {
      const u=x+k*(w/2-.19),v=z+front*1.97
      box(u,1.82,v,.39,3.68,.39,stone)
      block(u,v,.38,.38)
    }
    if(label) sign(label,x,4.28,z+front*2.11,Math.min(w-.8,8),.72,cream,null,front<0?pi:0)
  }
  return {...kit,wing,tree,row,foot,road,entry}
}

// Twin lit stone pylons and horizontal lintels, based on SWJTU's East
// Gate photograph at https://news.swjtu.edu.cn/info/1011/28148.htm .
function gateway(q,centre,pierLine) {
  // The two roofs follow a slight skew relative to the avenue's local grid.
  const offset=pierLine+238.6
  const box=(x,y,z,...args)=>q.box(x+centre,y,z+offset,...args)
  const block=(x,z,...args)=>q.block(x+centre,z+offset,...args)
  const sign=(text,x,y,z,...args)=>q.sign(text,x+centre,y,z+offset,...args)
  const cylinder=(x,y,z,...args)=>q.cylinder(x+centre,y,z+offset,...args)
  const granite='#ba9b7e',cap='#dac7aa',sill='#826451'
  for(const side of [-1,1]) {
    const z=-238.6+side*.49
    for(const [u,w,h] of [[10.8,4.65,11.3],[25.6,4.12,7.35]]) {
      const x=u*side
      block(x,z,w,4.9)
      box(x,h/2,z,w,h,4.68,granite)
      box(x,.43,z,w+.8,.86,5.4,sill)
      box(x,.93,z,w+.5,.21,5.2,cap)
      for(let j=0;j<3;j++)box(x,h-.23+j*.24,z,w+.56+j*.24,.22,(u<20?5.92:4.85)+j*.27,cap)
      for(const k of [-1,1]) {
        box(x+k*(w/2-.48),h*.49,z,.7,h-.46,5.01,cap)
        if(u<20) {
          box(x,4.33,z+k*2.36,2.19,6.5,.23,'#a78a71')
          const arch=cylinder(x,7.55,z+k*2.36,1.1,1.1,.2,'#a78a71',28)
          arch.rotation.x=pi/2
          for(let i=1;i<=9;i++)box(x,1+i*.644,z+k*2.483,2.21,.052,.055,cap)
          box(x,9.98,z+k*2.39,2.7,.97,.22,cap)
        }
      }
    }
    box(side*18.9,6.55,z,12,1.4,3.54,granite)
    box(side*19.1,7.5,z,13.7,.51,5.32,cap)
    box(side*18.5,5.73,z,11.9,.28,3.15,cap)
    for(const u of [15.25,22.36]) {
      const x=side*u
      box(x,2.89,z,.89,5.78,3.2,cap)
      block(x,z,.89,3.2)
    }
  }
  box(0,.34,-238.59,8.75,.68,2.25,sill)
  box(0,1.33,-238.59,8.35,1.71,1.25,granite)
  box(0,2.22,-238.59,8.65,.11,1.43,cap)
  block(0,-238.59,8.75,2.25)
  sign('西南交通大学',0,1.38,-239.235,7.12,1.17,'#fff0bc',null,pi)
  sign('竢实扬华    自强不息',0,1.38,-237.939,7.52,.89,'#fff2c6')
}

function avenue(q) {
  const {box,cylinder,block,row,tree}=q
  const ground=(points,color,y)=>eastSurface(q,points,color,y)
  ground([[-14,-267],[4,-267],[4,-255],[2,-241],[1,-231],[-.4,-188],[-.2,-153],
    [.5,-144],[1.3,-136],[1.2,-128],[-.4,-115],[-.9,-65],[-1.4,-33],[-1.4,-23],
    [.5,-18],[4.5,-14],[10,-12],[10,-5.5],[-23,-5.5],[-23,-11.8],[-18,-14],
    [-14.7,-18.5],[-13.5,-24],[-13,-58],[-12.8,-111],[-14,-120],[-17.5,-126],
    [-18.5,-132],[-17.8,-138],[-15,-144],[-12.8,-150],[-12.4,-187],[-12.1,-232],
    [-12.8,-249],[-14,-255]],asphalt,.005)
  for(const side of [-1,1]){
    const edge=side<0?-12.7:-.6
    ground([[edge,-241],[edge+side*4.5,-246],[edge+side*5,-147],
      [edge+side*8,-138],[edge+side*8,-126],[edge+side*5,-116],
      [edge+side*4.8,-28],[edge+side*6.4,-20],[edge+side*10.3,-16],
      [edge+side*11,-11],[edge+side*.2,-17],[edge,-25],[edge,-116],
      [edge+side*4,-128],[edge+side*4.2,-137],[edge,-147]],paving,-.011)
    const edgeOfTrees=edge+side*4.9
    for(let i=0;i<28;i++){
      const v=-31-i*7.7
      const drift=side<0&&v>-143&&v<-120?4.8:0
      row(edgeOfTrees+side*(drift+i%4*.35),v,0,0,1,i%3===0?2:3,8.8+i%5*.46)
    }
    row(edge+side*10,-52,0,-19,10,2,8.4)
    for(let i=0;i<9;i++){
      const v=-35-i*24
      const u=edge+side*(v<-120&&v>-145?5.9:1.4)
      cylinder(u,3.7,v,.075,.124,7.4,'#495157',8)
      box(u-side*.56,7.42,v,1.44,.14,.18,'#61727b')
      box(u-side*1.18,7.34,v,.75,.1,.42,'#f2ebd4')
    }
  }
  ground([[-36,-267],[-14,-267],[-12,-253],[-24,-252],[-36,-254]],'#c4b8a7',.001)
  ground([[4,-267],[25,-267],[25,-255],[16,-252],[3,-253]],'#c4b8a7',.001)
  for(const [lo,hi] of [[-248,-150],[-115,-24]]){
    for(const s of [-1,1]){
      box(-6.7+s*5.7,.014,(lo+hi)/2,.09,.01,hi-lo,paint)
      for(let z=lo+2.5;z<hi-1;z+=5.4)box(-6.65+s*2.16,.014,z,.082,.008,2.55,paint)
    }
    box(-6.66,.014,(lo+hi)/2,.1,.008,hi-lo,'#dec583')
  }
  for(let i=0;i<22;i++)box(-12.9+i*.68,.014,-252,.34,.008,2.3,paint)
  for(const side of [-1,1])for(let i=0;i<8;i++){
    const v=-132.4+side*(6.35+1.18*i)
    box(-7.28,.025,v,5.37-i*.6,.012,.31,paint,-side*.31)
  }
  // Round planted island between the two hatched approaches.
  const island=(r,color,y)=>ground(Array.from({length:32},(_,i)=>[-7.35+r*Math.cos(i*pi/16),-132.4+r*Math.sin(i*pi/16)]),color,y)
  island(4.66,'#b9b6ad',.019)
  island(4.25,'#71874c',.045)
  block(-7.4,-132.5,2.3,6.1)
  tree(-8,-134.1,2,4.8)
  // Open steel double helix at the centre of the planted island.
  for(let j=0;j<2;j++)for(let i=0;i<39;i++) {
    const a=pi*j+i*.12
    const elbow=box(-7.15+.81*Math.sin(a),.65+i*.123,-132.3+1.05*Math.cos(a),.24,.27,.31,'#a74b35',a)
    elbow.rotation.order='YXZ'
    elbow.rotation.z=.79
  }
  gateway(q,-4.39,-260.43)
  q.finish()
}

function administration(q) {
  const yaw=-.0445,c=Math.cos(yaw),s=Math.sin(yaw)
  const point=(u,v)=>[-32.84+c*u+s*v,-183.52-s*u+c*v]
  const box=(u,y,v,w,h,d,m,r=0)=>{
    const [x,z]=point(u,v)
    return q.box(x,y,z,w,h,d,m,r+yaw)
  }
  const wing=(u,v,w,d,accent)=>q.wing(...point(u,v),w,d,6,'brick',accent,yaw)
  const wall=(u,y,v,w,h,d,n,type,r=0)=>{
    const [x,z]=point(u,v)
    return facade(q,x,y,z,w,h,d,n,type,yaw+r)
  }
  const ground=(points,color,y)=>eastSurface(q,points,color,y)
  const court=(points,color,y)=>ground(points.map(p=>point(...p)),color,y)

  // The rear access bends around the lake. The sloped apron east of the
  // building ends at the adjoining campus road.
  ground([[-59,-209.8],[-50.5,-210],[-43,-209.2],[-32,-207.1],[-22.5,-204.6],
    [-15.2,-202.73],[-14,-202.54],[-13.05,-202.6],[-12.47,-202.96],[-11.63,-204.2],[-10,-204],
    [-10.4,-195.4],[-12.45,-195.6],[-12.65,-196.52],[-13.19,-197.32],[-14.12,-197.91],
    [-16.4,-198.55],[-24,-200.3],[-33,-202.8],[-45.2,-205],[-54.6,-205.8],
    [-57.1,-205.5],[-58,-204.7],[-58.1,-203.6],[-57.9,-202],[-60.8,-202],[-61,-205],[-60.7,-207.6],[-60,-209]],asphalt,-.012)
  court([[-17.4,-17.1],[16.8,-17.1],[17.8,-14],[17.6,16.9],[13,18.3],
    [-17.6,18],[-18.1,14.8]],paving,-.015)
  ground([[-16.2,-199],[-11,-198],[-11.5,-193.1],[-11.5,-188.8],
    [-11.7,-185.1],[-8,-182.7],[-8,-162.5],[-14.2,-162.1],[-20.3,-163.4],
    [-17.2,-167.8],[-16.5,-179.9],[-15.8,-188.8]],paving,-.013)

  // Front paths follow both sides of the planted forecourt, then meet the
  // broad walkway at its southern edge and the crossing to the car park.
  court([[-18.6,16.1],[-11,16.5],[-14.5,21.3],[-15.1,26.8],[-13.4,29.2],
    [-5.6,30.4],[.5,31.1],[5,30.2],[5,24.4],[6.5,19.7],[9,16.4],
    [14,16.5],[12.3,20.5],[11.2,25.5],[9,28.8],[9.4,31.8],[12.1,32.9],
    [12.5,36],[-6.1,36.3],[-10.1,37],[-15.6,36.8],[-20,35.2],[-20.6,30.1],
    [-19.7,24.2],[-18.4,21]],paving,-.011)
  ground([[-44.1,-148],[-38.1,-147],[-39,-141.1],[-39.7,-136.6],
    [-45.3,-137.6],[-44.6,-142.9]],paving,-.009)
  q.cylinder(-41.5,.14,-148.6,1.62,1.67,.28,paving,24)
  q.cylinder(-41.5,.31,-148.6,1.47,1.49,.1,leaf,24)
  q.block(-41.5,-148.6,2.8,2.8)
  ground(soften([[-63,-140],[-56,-139.1],[-45.9,-137.8],[-35.4,-135.3],[-24.5,-132.9],
    [-19.5,-131.55],[-15.8,-130.3],[-12.3,-128.1],[-11.9,-124],[-12.8,-121.1],[-17,-121.9],[-17,-125.4],
    [-26.2,-128],[-36.8,-130.8],[-47.1,-133.2],[-56.7,-134.7],[-63,-135.3]],1.85,true),asphalt,-.012)

  // The parking bays use the angle of their own aisles. The middle row has
  // two sets of bays divided by a narrow planting strip.
  const parkYaw=-.2,pc=Math.cos(parkYaw),ps=Math.sin(parkYaw)
  const parkPoint=(u,v)=>[-40+pc*u+ps*v,-111-ps*u+pc*v]
  const parkGround=(points,color,y)=>ground(points.map(p=>parkPoint(...p)),color,y)
  const parkFoot=(u,v,w,d,color,y)=>q.foot(...parkPoint(u,v),w,d,color,y,parkYaw)
  parkGround(soften([[-10.4,-22.1],[-4.6,-23.6],[10,-22.9],[18.3,-21.8],[21.9,-18.5],
    [22.3,-13],[22.1,15.8],[21.9,21.7],[19.2,24],[-6.4,24.1],[-13.7,23.8],
    [-13.1,19.3],[-10.6,15]],2.7,true),asphalt,-.008)
  parkGround([[-19.1,15.4],[-15.8,14.1],[-13,14.1],[-10.9,12.7],[-10.5,17.3],
    [-11.9,19.4],[-13.9,23.2],[-19.7,23.6]],paving,-.007)
  ground([[-61,-94],[-56,-94.3],[-55.6,-90.1],[-57.5,-90.1],[-58.25,-89.86],
    [-59,-89.35],[-59.5,-88.25],[-61,-88.4]],asphalt,-.008)
  parkGround([[-12.2,-21],[-10.1,-21],[-10.1,15],[-12.9,17.2],[-13,14.8]],paving,-.007)
  for(const [left,right,top,bottom,spaces] of [[-5.5,.1,-19.3,16.2,17],
    [3.1,7.6,-15.6,16.8,16],[7.6,12.1,-15.6,16.8,16],[15.1,19.5,-12.7,16.8,14]]){
    const u=(left+right)/2,w=right-left
    parkFoot(u,(top+bottom)/2,w,bottom-top,'#b5b3ac',-.004)
    for(let i=0;i<=spaces;i++)parkFoot(u,top+(bottom-top)*i/spaces,w,.07,paint,.017)
  }
  parkFoot(7.6,.6,.62,32.4,paving,.011)
  parkGround([[-5.5,-19.3],[-5.4,-20.6],[-4.5,-21.7],[-3,-22.1],[-1.5,-21.7],
    [-.5,-20.8],[.1,-19.3]],paving,.007)
  // The raised divider terminates the double row, clear of the through lane.
  parkGround(soften([[3.1,-15.55],[3.1,-16.5],[4.35,-17.55],[10.85,-17.55],
    [12.1,-16.5],[12.1,-15.55]],1.1,true),paving,.007)
  for(const v of [-11,1,13])q.tree(...parkPoint(20.8,v),2,8.2)

  // The four wings leave the single open court visible in the aerial image.
  // Keep the brick colonnades, glazing, floor heights and tower service room.
  wing(-12.2,-.13,9.45,33.2,bronze)
  wing(11.66,-.13,9.49,33.2,bronze)
  wing(-.29,-11.73,14.28,9.91,stone)
  wing(-.29,13.12,14.28,6.69,stone)
  court([[-7.4,-6.8],[6.9,-6.8],[6.9,9.8],[-7.4,9.8]],paving,-.008)

  const towerZ=-12.44,towerWidth=33.12,towerDepth=8.64
  const red='#9b513e',copper='#b7674d'
  wall(-.12,35.9,towerZ,towerWidth,29.8,towerDepth,8,'tower')
  for(const side of [-1,1]){
    const face=towerZ+side*towerDepth*.5
    for(let j=-16;j<=16;j++){
      box(-.12+j,36,face,.27,30.11,.38,j%5?red:copper)
      if(j%4===0)box(-.25+j,36,face+side*.18,.04,30.04,.13,stone)
    }
    for(let i=0;i<9;i++)box(-.12,21.18+i*3.71,face,towerWidth,.41,.49,copper)
    box(-.12+side*16.2,36,towerZ,.65,30.14,8.86,copper)
    for(let j=0;j<15;j++)box(-.12+side*16.54,1+j*3.4,towerZ-1.25,.055,.84,1.02,slate)
  }
  box(-.12,50.92,towerZ,33.45,.59,9.06,red)
  box(-.12,51.24,towerZ,33.22,.14,8.81,stone)
  box(-.12,52.39,towerZ-.3,18.5,2.22,4.43,red)
  box(-.12,53.62,towerZ-.3,18.85,.36,4.68,stone)
  for(let j=0;j<13;j++){
    box(-8.22+j*1.35,52.51,towerZ+1.98,1.16,1.36,.21,slate)
    box(-8.22+j*1.35,52.38,towerZ+2.14,1.17,.056,.18,cream)
  }
  for(let i=0;i<7;i++){
    const u=-14.7+i*4.9
    box(u,10.45,16.57,.44,20.83,.6,copper)
    box(u,20.99,16.68,.64,.26,.84,cream)
  }
  wall(16.67,11.62,1.8,.71,23.24,10.7,6,'glass')
  box(17.54,5.7,1.8,2.44,.39,12.4,stone)
  const [eastX,eastZ]=point(17.05,1.8)
  q.sign('综 合 楼',eastX,7.06,eastZ,6.7,1.47,cream,'#8f5741',yaw+pi/2)
  const [southX,southZ]=point(6.8,17.59)
  wall(6.8,1.82,16.55,8.6,3.6,.71,1,'glass')
  box(6.8,3.81,17.23,9.4,.38,2.44,cream)
  box(6.8,4.28,16.91,8.76,.78,1.32,bronze)
  q.sign('综 合 楼',southX,4.28,southZ,6.7,.72,cream,null,yaw)
  for(const side of [-1,1]){
    box(6.8+4.1*side,1.81,17.9,.37,3.62,.37,stone)
    q.block(...point(6.8+4.1*side,17.9),.37,.37,yaw)
  }
  for(const [u,v] of [[-2.8,25.9],[.8,26.4],[-5.9,27.4],[-10.7,26.4],[-17.5,25.5],
    [13.6,24.8],[12.6,30.4],[-22.1,7.3],[-23.1,13.9],[-23.3,20.1]])
    q.tree(...point(u,v),0,8.2)
  q.finish()
}

export function buildDistricts(world,trees) {
  const r=rng(1896)
  const zone=(name,...args)=>district(world,trees,r,name,...args)
  residence(zone('天佑斋北区'),true)
  residence(zone('天佑斋南区'),false)
  engineering(zone('东区教学与实验楼'),false)
  engineering(zone('东区科研组团'),true)
  avenue(zone('东大门与林荫大道',...eastOrigin,eastYaw))
  administration(zone('综合楼'))
}
