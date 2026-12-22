import {residence} from './housing.js'
import {engineering} from './east.js'
import {eastOrigin,eastYaw,eastSection,eastSurface} from './east-ground.js'
import {band,soften,roundPaving} from './ground.js'
import {arcSteps} from './ground-lines.js'
import {axisTiles,warningTile} from './avenue/tiles.js'
import {lowKerb,drainGrate} from './avenue/index.js'
import { facade } from './teaching/buildings.js'
import {rng,localBox} from './kit.js'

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
  function foot(x,z,w,d,color=paving,height=.004,r=0,surface) {
    const mesh=box(x,height-.05,z,w,.1,d,color,r)
    if(surface)mesh.userData.surface=surface
    return mesh
  }
  function wing(x,z,w,d,n,type='cream',accent=stone,angle=0,rise=3.5) {
    const h=n*rise
    const panel=localBox(box,x,z,angle)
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
  return {...kit,wing,tree,row,foot,entry}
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
  const {box,cylinder,block,row}=q
  const ground=(points,color,y,surface)=>eastSurface(q,points,color,y,surface)
  const {field}=axisTiles(eastYaw),warning=warningTile(eastYaw,'东门·提示砖')
  const at=(v,side,d=0)=>{
    const {centre,half}=eastSection(v)
    return [centre+side*(half+d),v]
  }
  const stations=[-267,-252,...Array.from({length:30},(_,i)=>i-251),-200,-188,
    ...Array.from({length:57},(_,i)=>-153.4+i*.75),-65,-26]
  const line=(side,d)=>stations.map(v=>at(v,side,d))
  const centre=v=>[eastSection(v).centre,v,2*eastSection(v).half]
  const routes=[{role:'main',id:'east-avenue-north',width:12.1,points:stations.filter(v=>v>=-245&&v<=-153.4).map(centre)},
    {role:'main',id:'east-avenue-south',width:12.1,points:[centre(-111.4),centre(-65),centre(-26),[-6.65,-5.5]]}]
  for(const side of [-1,1]){
    const name=side<0?'west':'east'
    const fork=(v,d,w)=>[eastSection(v).centre+side*d,v,w]
    routes.push({role:'main',id:`east-gate-${name}`,width:3.1,points:[fork(-267,6.14,3.1),fork(-256,6.14,3.1),
      fork(-252,5,4.8),fork(-249,3.25,6),fork(-245,0,6)]})
    routes.push({role:'main',id:`east-island-${name}`,width:6,points:stations.filter(v=>v>=-153.4&&v<=-111.4).map(v=>{
      const {half}=eastSection(v)
      return fork(v,(half-6.05)*1.57,6)
    })})
  }
  const left=line(-1,0),right=line(1,0)
  ground([...left,[-12.7,-5.5],[-.6,-5.5],...right.reverse()],asphalt,-.004,{role:'main',routes})
  const stripe=(points,width,color=paint)=>ground(band(points,-width/2,width/2),color,.004,{role:'inlay'})
  for(const side of [-1,1]){
    const run=(d,a=-267,b=-26)=>[at(a,side,d),...stations.filter(v=>v>a&&v<b).map(v=>at(v,side,d)),at(b,side,d)]
    // Follow the clear opening between each pair of columns out to the existing pavement.
    const exit=side<0?[-32,-288.05]:[22,-286.73],portal=-4.39+side*18.8
    const approach=soften([exit,[portal+side*2,-279],[portal,-269],[portal,-256],at(-247,side,2.5),at(-240,side,2.5)],4.5)
    const corner=soften([at(-26,side,2.5),at(-11.5,side,2.5),side<0?[-25.35,-11.48]:[10.05,-10.63]],4.6)
    const walk=[...approach,...run(2.5,-240,-26).slice(1,-1),...corner]
    const outer=soften([[exit[0]+side*4,exit[1]],[portal+side*5,-278],[-4.39+side*30,-267],
      [-4.39+side*30,-253],at(-247,side,5),at(-241,side,5)],3)
    const throat=side<0?[-24,-288]:[16,-286.8]
    ground([throat,at(-277,side),...line(side,0),...run(5,-241,-26).reverse(),...outer.slice(0,-1).reverse()],field,-.004,
      {role:'sidewalk',width:5,points:walk.map(([x,v])=>[x,v,v<-255?5.8:v>-16?3.2:4.5]),landing:true})
    ground([...run(.5,-253.23,-250.77),...run(.84,-253.23,-250.77).reverse()],warning,-.004,{role:'inlay'})
    // Drop the kerb to grade before the zebra and leave both thresholds clear.
    for(const [a,b] of [[-267,-253.6],[-250.4,-26]])lowKerb(q,run(.065,a,b),-.012,true)
    for(const v of [-256,-247,-221,-199,-177,-155,-110,-88,-66,-44,-27])drainGrate(q,...at(v,side,-.14),pi/2)
    // Place the lamp bases in the furniture strip outside the clear path.
    for(let i=0;i<28;i++){
      const v=-31-i*7.7
      const [x]=at(v,side,5.98)
      row(x,v,0,0,1,i%3===0?2:3,8.8+i%5*.46)
    }
    row(-6.65+side*16.05,-52,0,-19,10,2,8.4)
    for(let i=0;i<9;i++){
      const v=-35-i*24
      const [u]=at(v,side,.78)
      block(u,v,.42,.42)
      cylinder(u,.16,v,.19,.24,.32,'#626562',12)
      cylinder(u,3.7,v,.075,.124,7.4,'#495157',8)
      box(u-side*.56,7.42,v,1.44,.14,.18,'#61727b')
      box(u-side*1.18,7.34,v,.75,.1,.42,'#f2ebd4')
    }
    stripe(run(-.28,-266,-254),.095)
    stripe(run(-.28,-250,-27),.095)
    for(const [lo,hi] of [[-243,-156],[-109,-27]]){
      for(let z=lo;z<hi-2.5;z+=5.4)stripe([at(z,side,-3.07),at(z+2.55,side,-3.07)],.087)
      stripe(run(0,lo,hi).map(([,v])=>[eastSection(v).centre+side*.092,v]),.084,'#dec583')
    }
  }
  for(let i=0;i<24;i++)box(-4.39+(i-11.5)*.63,.014,-252,.32,.008,2.45,paint)
  const nose=roundPaving([[-9.02,-265.7],[.24,-265.7],[.24,-258.2],[-3.79,-254.4],[-4.99,-254.4],[-9.02,-258.2]],.65)
  ground(nose,'#c4b8a7',-.004,{role:'kerb',median:true})
  lowKerb(q,nose,-.012)
  for(const side of [-1,1]){
    for(const s of [-1,1]){
      const rim=soften([[-6.65+s*.092,-132.4+side*21],[-7.35+s*3.7,-132.4+side*6],[-7.35+s*4.94,-132.4+side*2],[-7.35+s*4.94,-132.4]],1.8)
      stripe(rim,.11)
    }
    for(let i=0;i<8;i++){
      const v=-132.4+side*(6.5+1.6*i),w=2.99-i*.35,x=eastSection(v).centre
      stripe([[x-w,v],[x,v+side*w*.44],[x+w,v]],.19)
    }
  }
  // Round planted island between the two hatched approaches.
  const n=arcSteps(4.66,2*pi)
  const island=r=>Array.from({length:n},(_,i)=>[-7.35+r*Math.cos(2*pi*i/n),-132.4+r*Math.sin(2*pi*i/n)])
  ground(island(4.66),'#b9b6ad',-.004,{role:'kerb',median:true})
  ground(island(4.25),'#71874c',-.004,{role:'green',median:true})
  lowKerb(q,island(4.29),-.012)
  block(-7.4,-132.5,2.3,6.1)
  cylinder(-7.15,.16,-132.3,1.56,1.63,.34,'#877d70',48)
  cylinder(-7.15,.42,-132.3,1.39,1.39,.22,'#cabfad',48)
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
  const ground=(points,color,y,surface)=>eastSurface(q,points,color,y,surface)
  const court=(points,color,y,surface)=>eastSurface(q,points,color,y,surface,point)

  // The lake-side walk joins the west garden path and the east sidewalk.
  ground([[-59,-209.8],[-50.5,-210],[-43,-209.2],[-32,-207.1],[-22.5,-204.6],
    [-15.2,-202.73],[-14,-202.54],[-13.05,-202.6],[-12.47,-202.96],[-11.63,-204.2],[-10,-204],
    [-10.4,-195.4],[-12.45,-195.6],[-12.65,-196.52],[-13.19,-197.32],[-14.12,-197.91],
    [-16.4,-198.55],[-24,-200.3],[-33,-202.8],[-45.2,-205],[-54.6,-205.8],
    [-57.1,-205.5],[-58,-204.7],[-58.1,-203.6],[-57.9,-202],[-60.8,-202],[-61,-205],[-60.7,-207.6],[-60,-209]],asphalt,-.012,
    {role:'path',id:'admin-rear',width:4.2,points:[...soften([[-59,-202,2.9],[-59.5,-205,3],[-58.5,-207.3,3.6],
      [-54.6,-207.85,4.2]],1.2),[-50.5,-207.75],[-44,-207.15],[-32.5,-204.95],[-23,-202.55],[-15.5,-200.5],[-10.14148,-199.7,8.6]]})
  court([[-17.4,-17.1],[16.8,-17.1],[17.8,-14],[17.6,16.9],[13,18.3],
    [-17.6,18],[-18.1,14.8]],paving,-.015,{role:'apron'})
  ground([[-16.2,-199],[-11,-198],[-11.5,-193.1],[-11.5,-188.8],
    [-11.7,-185.1],[-8,-182.7],[-8,-162.5],[-14.2,-162.1],[-20.3,-163.4],
    [-17.2,-167.8],[-16.5,-179.9],[-15.8,-188.8]],paving,-.013,{role:'apron'})

  // Front paths follow both sides of the planted forecourt, then meet the
  // broad walkway at its southern edge and the crossing to the car park.
  court([[-18.6,16.1],[-11,16.5],[-14.5,21.3],[-15.1,26.8],[-13.4,29.2],
    [-5.6,30.4],[.5,31.1],[5,30.2],[5,24.4],[6.5,19.7],[9,16.4],
    [14,16.5],[12.3,20.5],[11.2,25.5],[9,28.8],[9.4,31.8],[12.1,32.9],
    [12.5,36],[-6.1,36.3],[-10.1,37],[-15.6,36.8],[-20,35.2],[-20.6,30.1],
    [-19.7,24.2],[-18.4,21]],paving,-.011,{role:'path',id:'综合楼/path/1',routes:[
      {role:'path',width:5.5,points:[[-15.2,17,7.6],[-16.6,21.3,4],[-17.6,26.8],[-17.3,32.7,7],
        [-14,33,7.6],[-6,33.3,6],[.5,33.6],[7.3,34,4.2]]},
      {role:'access',use:'link',width:4.5,points:[[10.2,17,5],[9.4,20],[8.1,25,6.1],[7,29,4],[7.3,34]]}
    ]})
  ground([[-44.1,-148],[-38.1,-147],[-39,-141.1],[-39.7,-136.6],
    [-45.3,-137.6],[-44.6,-142.9]],paving,-.009,{role:'access',use:'link',width:6,points:[
      [...point(-6,33.3),2.4],[-39.55,-148.1,2.4],[-40,-146,3],[-42.5,-137.1,5.6]]})
  q.cylinder(-41.5,.14,-148.6,1.62,1.67,.28,paving,24)
  q.cylinder(-41.5,.31,-148.6,1.47,1.49,.1,leaf,24)
  q.block(-41.5,-148.6,2.8,2.8)
  ground(soften([[-63,-140],[-56,-139.1],[-45.9,-137.8],[-35.4,-135.3],[-24.5,-132.9],
    [-19.5,-131.55],[-15.8,-130.3],[-12.3,-128.1],[-11.9,-124],[-12.8,-121.1],[-17,-121.9],[-17,-125.4],
    [-26.2,-128],[-36.8,-130.8],[-47.1,-133.2],[-56.7,-134.7],[-63,-135.3]],1.85,true),asphalt,-.012,
    {role:'internal',id:'admin-parking-drive',width:4.5,points:[[-63,-137.65,4.7],[-56.35,-136.9],[-46.5,-135.5],
      [-36.1,-133.05],[-25.35,-130.45,5],[-18.3,-128.5,5.5],[-14.7,-126.6,4.7],[-14.4,-124],[-14.9,-121.5,4.2]]})

  // The parking bays use the angle of their own aisles. The middle row has
  // two sets of bays divided by a narrow planting strip.
  const parkYaw=-.2,pc=Math.cos(parkYaw),ps=Math.sin(parkYaw)
  const parkPoint=(u,v)=>[-40+pc*u+ps*v,-111-ps*u+pc*v]
  const parkGround=(points,color,y,surface)=>eastSurface(q,points,color,y,surface,parkPoint)
  const parkFoot=(u,v,w,d,color,y,role)=>q.foot(...parkPoint(u,v),w,d,color,y,parkYaw,{role})
  parkGround(soften([[-10.4,-22.1],[-4.6,-23.6],[10,-22.9],[18.3,-21.8],[21.9,-18.5],
    [22.3,-13],[22.1,15.8],[21.9,21.7],[19.2,24],[-6.4,24.1],[-13.7,23.8],
    [-13.1,19.3],[-10.6,15]],2.7,true),asphalt,-.008,{role:'parking',routes:[
      {role:'internal',id:'admin-parking-west',width:4.7,points:[[-8,-22.61871329],[-8,20.3]]},
      {role:'internal',id:'admin-parking-centre',width:3,points:[[1.6,-22.30472549],[1.6,-19.5],[1.6,20.3]]},
      {role:'internal',id:'admin-parking-east',width:3,points:[[13.6,-19.5],[13.6,20.3]]},
      {role:'internal',width:5,points:[[1.6,-19.5],...soften([[13.6,-19.5,5],[17,-19,5.5],[20,-16.5,5]],1.25)]},
      {role:'internal',width:7.2,points:[[-12.7,20.3],[-8,20.3],[1.6,20.3],[13.6,20.3],[21.7,20.3]]}
    ]})
  parkGround([[-19.1,15.4],[-15.8,14.1],[-13,14.1],[-10.9,12.7],[-10.5,17.3],
    [-11.9,19.4],[-13.9,23.2],[-19.7,23.6]],paving,-.007,{role:'apron'})
  ground([[-61,-94],[-56,-94.3],[-55.6,-90.1],[-57.5,-90.1],[-58.25,-89.86],
    [-59,-89.35],[-59.5,-88.25],[-61,-88.4]],asphalt,-.008,{role:'junction'})
  // Meet the Teaching 9 aisle through its bend at the head of the parking row.
  parkGround([[-14.8,-21],[-10.1,-21],[-10.1,15],[-12.9,17.2],[-13,14.8],[-13.1,-14],[-14.8,-18]],paving,-.007,
    {role:'sidewalk',width:2.1,points:[[-11.15,-21],[-11.5,16.1,2.9]]})
  for(const [left,right,top,bottom,spaces] of [[-5.5,.1,-19.3,16.2,17],
    [3.1,7.6,-15.6,16.8,16],[7.6,12.1,-15.6,16.8,16],[15.1,19.5,-12.7,16.8,14]]){
    const u=(left+right)/2,w=right-left
    for(let i=0;i<=spaces;i++)parkFoot(u,top+(bottom-top)*i/spaces,w,.07,paint,.017,'inlay')
  }
  parkFoot(7.6,.6,.62,32.4,paving,.011,'kerb')
  parkGround([[-5.5,-19.3],[-5.4,-20.6],[-4.5,-21.7],[-3,-22.1],[-1.5,-21.7],
    [-.5,-20.8],[.1,-19.3]],paving,.007,{role:'kerb'})
  // The raised divider terminates the double row, clear of the through lane.
  parkGround(soften([[3.1,-15.55],[3.1,-16.5],[4.35,-17.55],[10.85,-17.55],
    [12.1,-16.5],[12.1,-15.55]],1.1,true),paving,.007,{role:'kerb'})
  for(const v of [-11,1,13])q.tree(...parkPoint(20.8,v),2,8.2)

  // The four wings leave the single open court visible in the aerial image.
  // Keep the brick colonnades, glazing, floor heights and tower service room.
  wing(-12.2,-.13,9.45,33.2,bronze)
  wing(11.66,-.13,9.49,33.2,bronze)
  wing(-.29,-11.73,14.28,9.91,stone)
  wing(-.29,13.12,14.28,6.69,stone)
  court([[-7.4,-6.8],[6.9,-6.8],[6.9,9.8],[-7.4,9.8]],paving,-.008,{role:'plaza'})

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
