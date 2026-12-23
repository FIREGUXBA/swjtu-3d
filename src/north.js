import * as T from 'three'
import {tileMap,rng,localBox} from './kit.js'
import {facade} from './teaching/buildings.js'
import {band,groundTools} from './ground.js'
import {arcSteps} from './ground-lines.js'
import {estates,campusBuildings,buildingWings} from './north-buildings.js'
import {northRoads,northLakeFork,lakeCrossing,labPoint,labYaw,labDrive} from './north-roads.js'
export {campusBuildings,northRoads}

const cream='#e4dbca', chalk='#f2eae0', brick='#9e5946', ochre='#b98c64'
const slate='#58656d', iron='#354951', glass='#466d79', curb='#b9b6ad'
const apron='#c5bfae', road='#7c807f', lane='#e9e8d9', hedge='#647d43'

// The published campus plan is the source for the hall and gate
// structures, whose roofs cannot be identified at their mapped positions.
const dining=[-157.5,-79,.68]
const diningRadius=22.35
const gate=[-326,-32,-Math.PI/2+.31]
const gateSolids=[-1,1].flatMap(s=>[
  [s*4.19,0,.87,2.54],[s*7.54,0,.94,1.7],[s*8.84,0,1.88,1.03],
  [s*5.67,0,.17,1.5],[s*2.3,-3.2,.15,.15],[s*2.3,3.2,.15,.15]
])
const diningSolids=[
  [0,0,diningRadius*2,1.12],
  ...Array.from({length:11},(_,i)=>{
    const v=(i+.5)*diningRadius/11
    return [0,v,2*Math.sqrt(diningRadius**2-v**2),diningRadius/11+.1]
  }),
  ...[-1,1].map(s=>[s*5.04,diningRadius+1.95,.42,.42])
]
const entranceSpan=w=>Math.min(11,w*.62)
const hasEntrance=label=>label==='门诊楼'||label==='幼儿园'
const porch=label=>label==='门诊楼'?[.48,4.2]:[0,1.28]
const entranceSolids=(w,d,label)=>{
  const [u,depth]=porch(label)
  return [-1,1].map(s=>[u+s*(entranceSpan(w)/2+.21),-d/2-depth+.33,.47,.47])
}

function apartment(style) {
  const rand=rng(814+style)
  const tile=tileMap(1536,768,c=>{
    const paint=(x,y,w,h,t)=>{c.fillStyle=t;c.fillRect(x,y,w,h)}
    const wall=['#d0b99e','#cbb290','#d7c3a9','#d3b498','#d3beb1'][style]
    const band=['#985c49','#b0744d','#a4674f','#955b45','#8e7566'][style]
    paint(0,0,1536,768,wall)
    for(let i=0;i<8;i++)for(let j=0;j<4;j++){
      c.save();c.translate(i*192,j*192)
      const balcony=i%4===1||i%4===2
      const W=balcony?176:123, X=(192-W)/2
      paint(0,0,192,3,'#f5eedb')
      paint(0,3,192,9,'#432e2237')
      paint(0,0,3,192,'#5f3b281c')
      if(balcony)paint(0,13,192,179,band)
      paint(X-6,29,W+12,111,'#58473972')
      paint(X-2,30,W+4,106,'#ebe8da')
      const glass=c.createLinearGradient(0,34,0,130)
      glass.addColorStop(0,'#23384a');glass.addColorStop(.46,'#64818e');glass.addColorStop(1,'#3f5159')
      paint(X+2,34,W-4,99,glass)
      for(let p=0;p<4;p++) {
        const u=X+p*W/4
        if(rand()<.63)paint(u,37,10+rand()*(W/4-9),94,['#c9cfbe86','#977862ac','#dadacba2','#384249a6'][Math.floor(rand()*4)])
        paint(u,34,3,100,'#dddace')
      }
      paint(X,60,W,4,'#dbd8cb')
      paint(X-6,136,W+12,5,'#eee4d6')
      paint(X-5,141,W+13,8,'#3829154c')
      if(balcony) {
        for(let k=0;k<9;k++)paint(10+k*21,118,2,53,'#3d4b4e')
        paint(0,117,192,5,'#364348')
        paint(0,168,192,19,'#dcd3c2')
        if(rand()<.66)for(let k=0;k<2;k++)paint(8+k*51,121,34,23+rand()*34,['#d5c4ae','#8da9af','#bd8a6c'][Math.floor(rand()*3)])
      } else if(rand()<.44) {
        paint(124,143,53,36,'#402c1d4f')
        paint(118,141,54,31,'#e2e0d6')
        for(let k=0;k<6;k++)paint(122,144+k*4,35,2,'#767c7a')
      }
      c.restore()
    }
  })
  return new T.MeshLambertMaterial({map:tile})
}

function buildEstate(q,style,items) {
  const tile=apartment(style)
  const cap=[brick,ochre,brick,'#8d5444','#897467'][style]
  const {box,block}=q
  for(const item of items){
    const [x,z,w,d,a,n,wings]=item
    const h=n*3.13+.26
    const part=localBox(box,x,z,a)
    const body=part(0,h/2,0,w,h,d,tile)
    body.geometry=body.geometry.clone()
    const uv=body.geometry.attributes.uv
    for(let i=0;i<uv.count;i++) {
      const span=i<8?d:w
      uv.setXY(i,uv.getX(i)*Math.round(span/2.05)/8,uv.getY(i)*n/4)
    }
    block(x,z,w,d,a)
    part(0,.62,0,w+.18,1.24,d+.18,cap)
    part(0,h-.2,0,w+.42,.54,d+.42,cream)
    part(0,h+.19,0,w+.67,.29,d+.67,slate)
    part(0,h+.43,0,w-.67,.23,d-.67,'#b5b4aa')
    for(const s of [-1,1]) {
      part(s*(w*.5-.34),h*.5,0,.85,h,d+.19,cap)
      if(d>24)part(0,h*.5,s*(d*.5-.31),w+.24,h*.991,.72,cap)
    }
    for(let j=1;j<n;j+=2)part(0,j*3.13,0,w+.58,.19,d+.57,cream)
    const towers=Math.max(1,Math.round(d/20))
    for(let i=0;i<towers;i++){
      const v=d*((i+.5)/towers-.5)
      part(w*.5,h*.49,v,1.04,h*.98,1.71,cream)
      part(w*.5+.6,h*.54,v,.21,h*.84,.84,slate)
      part(w*.5+.45,1.48,v,.52,2.96,2.34,iron)
      part(w*.5+1.02,3.17,v,2.41,.28,3.3,cap)
      part(w*.26,h+1.54,v,w*.39,2.08,3.66,cream)
      part(w*.26,h+2.67,v,w*.41+.39,.22,3.97,slate)
    }
    for(const wing of buildingWings(item,wings))drawWing(q,wing,h,n,cap)
  }
}

function drawWing({box,block},[x,z,w,d,a],h,floors,color){
  const part=localBox(box,x,z,a)
  part(0,h/2,0,w,h,d,color)
  part(0,h+.15,0,w+.36,.32,d+.36,slate)
  part(0,h+.35,0,w-.54,.13,d-.54,cream)
  for(let i=1;i<floors;i++){
    const y=i*h/floors-.32
    for(const side of [-1,1]){
      part(side*w/2,y,0,.06,.9,d*.67,glass)
      part(0,y,side*d/2,w*.67,.9,.06,glass)
    }
  }
  block(x,z,w,d,a)
}

function drawRoads(q) {
  const {roadLine,area,pad}=groundTools(q)
  for(const [i,[path,width,role='courtyard',level,surface,ends]] of northRoads.entries()) {
    const id=`northRoads[${i}]`,asphalt=!['path','courtyard','apron'].includes(role)&&surface!=='concrete'
    const height=level??(asphalt?.014:.001)
    // Keep the original planting stations. The hospital turn branches from
    // the existing walk at x=-415, which already runs to the street.
    const route=surface==='labDrive'?[...path.slice(0,4),...labDrive,...path.slice(12)]:
      surface==='hospitalTurn'?path.slice(1):path
    function strip(points,extra,material,y,meta){
      const edge=side=>(w=width)=>side*(w/2+extra)
      const mesh=area(band(points,edge(1),edge(-1)),q.mat(material),y)
      mesh.userData.walkway=true
      mesh.userData.surface=meta
    }
    // Only the estate perimeter and hospital through walks have their own kerbs.
    if(role==='courtyard'||role==='apron'){
      strip(route,.22,apron,height,{role,id})
      continue
    }
    // The concrete service aisle and the bays are cast in the same slab.
    if(surface==='concrete'){
      strip(route,.22,curb,height,{role,id,points:route,width,ends})
      continue
    }
    strip(route,asphalt?.41:.22,curb,height-.004,{role:'kerb',id:id+'.kerb'})
    if(surface==='courtTurn'){
      const aisle=route.slice(0,2),turn=route.slice(1)
      strip(aisle,0,road,height,{role,id,points:aisle,width,ends:['实验室墙前的服务车道以半圆形路面收尾',null]})
      // The final tangent sets the kerb direction and shares the concrete walk.
      strip(turn,0,curb,height,{role,id:id+'.turn',points:turn.slice(0,-1),width})
    }else if(role==='parking'||role==='junction')strip(route,0,road,height,{role,id})
    else strip(route,0,asphalt?road:apron,height,{role,id,
      points:surface==='outerWalk'?route.slice(0,2):route,width,ends,use:surface==='outerWalk'?'link':undefined})
  }
  // The lake-side branch leaves the broad junction east of the estate road.
  roadLine([northLakeFork,[-342,-23],[-351,-17],[-358,-11],[-365,-2],[-370,8],[-373,18],[...lakeCrossing,6.3]],5.4,q.mat(road),-.012,0,{role:'branch',id:'north.lake'})
  // The parked row beside the kindergarten opens onto the estate road.
  area([[-395,176.8],[-383,175.2],[-376.4,172.6],[-373,178],[-372,184.5],[-378,184],[-386,182],[-394,182.8]],
    q.mat(curb),-.012).userData.surface={role:'parking',id:'north/kindergarten-parking'}
  // The striped splitter opens into a single paved throat.
  area([[-366.5,-45],[-365,-44],[-364,-40],[-361,-36],[-354,-32],[-347,-32],
    [-345,-27],[-352,-22],[-359,-23],[-367,-26],[-374,-28]],q.mat(road),.012).userData.surface={role:'junction'}
  // Wind tunnel service yard. Its parking bays and pale approach are on
  // the laboratory grid, at an angle to the street leading to the gate.
  const lab=(points,role,material=curb)=>{
    area(points.map(p=>labPoint(...p)),q.mat(material),-.023).userData.surface={role}
  }
  // Take the full vehicle apron up to the wind tunnel wall along the skewed rear lane.
  lab([[-12.7,62],[-10.9,14],[-9.8,14],[-10.2,62]],'parking')
  lab([[0,-1.1],[1.25,-1.1],[.8,22],[0,22]],'apron',apron)
  // The service aisle ends at the lab wall. Round its closed end on the
  // same centre and radii as the two parallel edges of the aisle.
  for(const [radius,material,y] of [[3.91,curb,-.016],[3.5,road,-.012]]){
    const steps=arcSteps(radius,Math.PI)
    const cap=area(Array.from({length:steps+1},(_,i)=>{
      const t=i*Math.PI/steps
      return labPoint(-3.4+radius*Math.cos(t),-32-radius*Math.sin(t))
    }),q.mat(material),y)
    cap.userData.walkway=true
    cap.userData.surface={role:material===road?'junction':'kerb'}
  }
  lab([[-9.25,36],[-8,31],[-6,27],[-2,25],[12,25],[12,28],[0,28],[-3,30],
    [-3.6,34],[-3.6,56],[-4,57.5],[-5.3,59],[-7,59.5],[-9.25,59.5]],'parking')
  lab([[19,-35],[24,-42],[28.8,-42],[28.2,-3.7],[26,0],[19,0]],'plaza')
  lab([[24,-44],[46,-49],[53,-50],[56.7,-48],[56.7,-40.9],[28,-41.4]],'apron',apron)
  lab([[19,0],[27,-4.45],[57,-3.9],[61,-3],[65,0],[61,3.6],[27,3.6],[23,4.5],[19,4.5]],'plaza')
  for(let j=0;j<=11;j++)pad(...labPoint(-5.25,36+j*1.81),3.14,.067,q.mat('#ede7d7'),labYaw,.002)
  // Ease the end of the Zhixing sidewalk into the narrower gate verge.
  area([[-238,-51.5],[-234,-53.6],[-230.5,-55.8],[-227.2,-57.94],[-224,-59.9],[-223,-54],[-235,-50]],q.mat(apron),-.03).userData.surface={role:'apron'}
  // Flare the walk across the width of the dining hall doors.
  const [x,z,a]=dining,c=Math.cos(a),s=Math.sin(a)
  area([[-5.7,22.5],[5.7,22.5],[5.7,25.5],[4.8,26.6],[3,27.8],[1.7,30],
    [-1.7,30],[-3,27.8],[-4.8,26.6],[-5.7,25.5]].map(([u,v])=>[x+c*u+s*v,z-s*u+c*v]),q.mat(apron),-.013).userData.surface={role:'apron'}
  for(const [x,z] of [[-246,-47.1],[-232.4,-49.8]]){
    for(let j=-5;j<=5;j++)pad(x+j*.104,z+j*.535,2.28,.27,q.mat('#ede7d7'),.192,.025)
  }
}

function northGate(q) {
  const {box,block,sign}=q
  const [x,z,a]=gate,ca=Math.cos(a),sa=Math.sin(a)
  const piece=localBox(box,x,z,a)
  for(const footprint of buildingWings([x,z,0,0,a],gateSolids))block(...footprint)
  piece(0,-.036,0,19.8,.099,9.6,curb).userData.surface={role:'apron'}
  piece(0,-.011,0,7.25,.06,10,road).userData.surface={role:'junction'}
  for(const side of [-1,1]){
    const p=side*4.19
    piece(p,2.87,0,.87,5.74,2.54,stone)
    piece(p,.44,0,1.02,.88,2.73,slate)
    for(let j=0;j<6;j++)piece(p,1+j*.76,0,.9,.043,2.57,iron)
    piece(side*7.54,2.15,0,.94,4.3,1.7,stone)
    piece(side*6.1,4.34,0,4.13,.44,3.14,stone)
    piece(side*6.1,4.64,0,4.29,.17,3.44,slate)
    piece(side*8.84,1.01,0,1.88,2.02,1.03,stone)
    piece(side*9,2.13,0,2.18,.23,1.22,slate)
    piece(side*5.67,.67,0,.17,1.34,1.5,steel)
    for(const v of [-3.2,3.2]) {
      piece(2.3*side,.24,v,.58,.48,1.63,curb)
      piece(2.3*side,.94,v,.15,1.6,.15,iron)
      piece(2.3*side,1.6,v,.19,.19,.19,'#f8d081')
    }
    // Copper-colored rail fence along the edge of the landscaped approach.
    for(let i=0;i<7;i++)piece((10+i*.53)*side,.74,0,.078,1.48,.083,iron)
    piece(side*11.49,1.41,0,3.42,.078,.081,iron)
    for(let i=0;i<3;i++)piece(side*(.63+i*.93),.032,5.71,.57,.011,1.47,lane)
  }
  piece(0,5.77,0,10.15,1.06,2.84,'#865d49')
  piece(0,6.41,0,10.51,.23,3.21,stone)
  piece(0,6.61,0,10.83,.18,3.47,slate)
  piece(0,5.19,0,10.31,.17,3.11,stone)
  for(const [v,label,r] of [[1.434,'西南交通大学   北门',0],[-1.434,'北 门',Math.PI]]) {
    sign(label,x+sa*v,5.8,z+ca*v,r?2.4:7.42,.78,'#fff3cb',null,a+r)
  }
  // Two clear cycle aisles to either side of the central passage.
  for(let u=-2;u<=2;u++)piece(u,5.088,0,.12,.066,2.36,chalk)
}

const stone='#c8ae90',steel='#9ca8a9'
function diningHall(q) {
  const {box,block,cylinder,sign}=q
  const [x,z,a]=dining,r=diningRadius,h=13.35
  const ca=Math.cos(a),sa=Math.sin(a)
  const arc=localBox(box,x,z,a)
  for(const footprint of buildingWings([x,z,0,0,a],diningSolids))block(...footprint)
  const pane=(radius,y,phi,w,hh,d,m)=>{
    const X=x+radius*Math.sin(phi), Z=z+radius*Math.cos(phi)
    box(X,y,Z,w,hh,d,m,phi)
  }
  const length=Math.PI*r/21
  for(let i=0;i<21;i++){
    const phi=a+Math.PI*((i+.5)/21-.5)
    pane(r,h*.5,phi,length+.07,h,.31,glass)
    pane(r-.7,1.3,phi,length*.99,2.6,1.24,brick)
    for(const y of [.3,4.58,8.86,13.17])pane(r+.19,y,phi,length+.35,.62,1.17,cream)
    for(const f of [-.5,0])pane(r+.14,h*.5,phi+f*Math.PI/21,.11,h,.24,iron)
    if(i%2===0)pane(r+.61,h*.5,phi,.49,h,.67,brick)
    pane(r+.74,h+.37,phi,length+.61,.39,.32,slate)
  }
  for(const [y,height,radius,material] of [[.07,.15,r+.54,apron],[h+.12,.44,r+.95,cream],[h+.39,.16,r-.63,'#b8b9ad']]){
    const o=new T.Mesh(new T.CylinderGeometry(radius,radius,height,40,1,false,-Math.PI/2,Math.PI),q.mat(material))
    o.position.set(x,y,z);o.rotation.y=a;q.group.add(o)
  }
  facade(q,x,h/2,z,r*2.02,h,1.1,3,'brick',a)
  arc(0,h+.19,0,r*2+1.8,.6,1.33,slate)
  arc(0,h+1.08,6,19,1.5,6,iron)
  arc(0,h+1.96,6,19.4,.31,6.24,'#97b1b6')
  for(let i=-4;i<=4;i++)arc(i*2.08,h+2.19,6,.11,.17,6.26,slate)
  arc(0,4.4,r+1.12,11.1,.57,3.34,chalk)
  arc(0,5.21,r+1.12,10.4,1.21,2.73,brick)
  arc(0,2.21,r+.36,9.53,4.42,.42,glass)
  for(let i=-4;i<=4;i++)arc(i*1.09,2.06,r+.602,.079,4.12,.12,iron)
  sign('第 六 食 堂',x+sa*(r+2.51),5.19,z+ca*(r+2.51),8.2,.94,chalk,null,a)
  for(const s of [-1,1]){
    const u=s*5.04,v=r+1.95
    cylinder(x+ca*u+sa*v,2.16,z-sa*u+ca*v,.21,.23,4.32,steel)
  }
}

function otherBuildings(q) {
  const {box,block,sign}=q
  for(const item of campusBuildings){
    const [x,z,w,d,a,n,label,wings]=item
    const hall=z<0,clinic=z>248
    const h=n*(clinic?3.6:4.07)
    facade(q,x,h/2,z,w,h,d,n,clinic?'cream':hall?'brick':'ochre',a)
    block(x,z,w,d,a)
    box(x,h+.05,z,w+.88,.51,d+.88,chalk,a)
    box(x,h+.36,z,w-.52,.14,d-.55,'#aaa9a2',a)
    for(let j=0;j<n;j++)box(x,j*h/n+.22,z,w+.68,.39,d+.68,clinic?cream:slate,a)
    // The darker L-shaped roof wraps the taller materials laboratory.
    const wingFloors=label==='材料实验楼'?2:n
    for(const wing of buildingWings(item,wings))drawWing(q,wing,h*wingFloors/n,wingFloors,brick)
    if(hall) {
      for(let i=-1;i<=1;i++){
        const v=i*d*.287
        box(x+v*Math.sin(a),h+.59,z+v*Math.cos(a),w*.74,.49,1.1,'#80959c',a)
      }
    }
    if(hasEntrance(label)){
      const v=-d/2,ca=Math.cos(a),sa=Math.sin(a)
      const part=localBox(box,x,z,a)
      const span=entranceSpan(w),step=span/7.2
      part(0,2.2,v-.27,span,4.4,.66,glass)
      const [canopyX,depth]=porch(label)
      part(canopyX,4.6,v-depth/2,span+(clinic?1.18:1.4),.43,depth,cream)
      part(canopyX,5.42,v-depth/2,span+1.1,1.48,depth-.13,clinic?'#42788a':'#c5845d')
      const signOffset=v-depth+.04
      sign(clinic?'西南交通大学医院':'幼 儿 园',x+ca*canopyX+sa*signOffset,5.4,z-sa*canopyX+ca*signOffset,span*.8,.97,chalk,null,a+Math.PI)
      for(let i=-3;i<=3;i++)part(i*step,2.2,v-.643,.093,4.4,.09,steel)
      for(const [u,v,width,depth,yaw] of buildingWings(item,entranceSolids(w,d,label))){
        box(u,2.32,v,width,4.64,depth,slate,yaw)
        block(u,v,width,depth,yaw)
      }
      part(0,-.066,v-4,span+6,.157,8,apron).userData.surface={role:'apron'}
    }
  }
}

export function north(world,trees) {
  const r=rng(2912)
  for(const [style,[name,blocks]] of estates.entries()) {
    const q=world.kit(0,0,0,name)
    buildEstate(q,style,blocks)
    q.finish()
  }
  const q=world.kit(0,0,0,'北门、六食堂与校医院')
  drawRoads(q)
  northGate(q)
  diningHall(q)
  otherBuildings(q)
  // Reserve both pavement and sight lines before filling the streets.
  const occupied=(x,z)=>northRoads.some(([path,width])=>{
    for(let j=1;j<path.length;j++){
      const [a,b,start=width]=path[j-1],[c,d,end=width]=path[j]
      const u=c-a,v=d-b
      const t=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v)))
      if((x-a-t*u)**2+(z-b-t*v)**2<((start+t*(end-start))/2+.73)**2)return true
    }
    return false
  })
  for(const [path,width] of northRoads) {
    for(let j=1;j<path.length;j++){
      const [x,z]=path[j-1],[X,Z]=path[j],len=Math.hypot(X-x,Z-z)
      const dx=(X-x)/len,dz=(Z-z)/len
      for(let l=4;l<len;l+=9.3)for(const s of [-1,1]){
        const offset=s*(width*.5+2.15+r()*1.35)
        const u=x+dx*l-dz*offset,v=z+dz*l+dx*offset
        if(r()<.29||occupied(u,v)||world.blocked(u,v)||u< -686||v>327)continue
        if(u> -253 && u<0 && Math.abs(v+62+u*.1)<5.35)continue
        if(Math.abs(u+326)<27&&Math.abs(v+30)<12)continue
        if(u> -126&&v< -121)continue
        trees.plant(u,v,7+r()*5,r()>.6?2:0)
      }
    }
  }
  for(const [,blocks] of estates)for(const [x,z,w,d,a] of blocks){
    for(const s of [-1,1]){
      const offset=s*(w/2+4)
      const along=(r()-.5)*d*.85
      const u=x+offset*Math.cos(a)+along*Math.sin(a),v=z-offset*Math.sin(a)+along*Math.cos(a)
      if(!occupied(u,v)&&!world.blocked(u,v))trees.plant(u,v,8+r()*4,r()>.6?0:3)
    }
  }
  for(const i of [-1,1]){
    q.box(-326.1,.38,-32+i*13.5,3.14,.83,5.4,hedge)
    for(let j=0;j<4;j++)trees.plant(-328+j*2.9,-32+i*15,6+r()*5,2)
  }
  q.finish()
}
