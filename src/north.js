import * as T from 'three'
import {canvasMap,rng} from './kit.js'
import {facade} from './teaching.js'

// Copy the coordinates from the 2048-wide SWJTU plan, once, for the map
// and 3D scene. The apartment heights and elevations are estimates.
// https://www.swjtu.edu.cn/xxgk/xydt.htm
// https://jzxy.swjtu.edu.cn/info/1029/1596.htm
// https://ltc.swjtu.edu.cn/info/1055/12446.htm
const X=u=>(u-1090)*.64, Z=v=>(v-830)*.64, radians=Math.PI/180
const point=([u,v])=>[X(u),Z(v)]
const footprint=([u,v,w,d,angle=0,...rest])=>[X(u),Z(v),w*.64,d*.64,angle*radians,...rest]
const cream='#e4dbca', chalk='#f2eae0', brick='#9e5946', ochre='#b98c64'
const slate='#58656d', iron='#354951', glass='#466d79', curb='#b9b6ad'
const apron='#c5bfae', road='#7c807f', lane='#e9e8d9', hedge='#647d43'

// Each entry gives a center, width, depth, yaw and approximate floor count.
const estates = [
  ['蓉杏园',[
    [256,730,13,43,-22,6],[296,724,14,42,-21,6],[338,716,14,42,-21,6],
    [380,709,14,42,-21,6],[442,701,15,41,-20,6],[490,692,15,43,-20,6],
    [545,673,14,24,22,6],[537,706,15,31,-28,6],
    [232,790,14,52,-21,6],[271,786,14,51,-21,6],[319,779,14,51,-21,6],
    [358,772,14,54,-21,6],[415,770,15,70,-21,6],[462,765,15,73,-21,6],
    [241,823,65,12,7,6],[337,812,51,11,7,6],[499,770,22,34,-23,5]
  ]],
  ['兰枫园',[
    [178,908,15,72,-22,6],[234,890,15,48,-21,6],[282,899,14,66,-7,6],
    [326,880,14,45,-10,6],[312,935,14,30,-11,6],
    [149,993,15,61,-22,6],[199,956,14,74,-22,6],[237,971,15,68,-22,6],
    [266,987,14,69,-22,6],[299,1001,15,68,-22,6],
    [138,1030,42,12,-21,6],[169,1027,14,52,-22,6],[206,1040,14,49,-22,6],
    [239,1055,14,46,-22,6],[276,1068,14,46,-22,6]
  ]],
  ['棠蓉园',[
    [357,879,19,47,-10,7],[387,876,18,48,-10,7],[418,871,18,50,-9,7],
    [449,865,18,51,-8,7],[479,861,18,52,-7,7],
    [343,944,18,49,-10,7],[373,941,18,49,-8,7],[404,939,18,48,-5,7],
    [437,937,18,48,-2,7],[470,933,18,50,0,7],
    [332,1001,18,50,-13,7],[363,1005,18,49,-13,7],[391,1010,17,52,-11,7],
    [423,1008,17,51,0,7],[454,1005,18,51,4,7],[481,1000,17,51,9,7],
    [309,1074,18,62,-20,7],[337,1082,18,68,-19,7],[368,1089,18,67,-16,7],
    [399,1093,18,66,-5,7],[431,1090,18,66,4,7],[463,1086,18,64,6,7],
    [490,1082,17,66,10,7]
  ]],
  ['樟菊园',[
    [99,1092,19,51,-20,10],[151,1099,16,35,-22,10],[202,1118,18,34,-22,10],
    [79,1156,17,41,-20,10],[120,1172,16,41,-20,10],[165,1190,16,40,-21,10],
    [210,1209,17,36,-19,10],[85,1189,66,13,-21,7],[169,1221,90,13,-21,7],
    [260,1161,29,74,-1,9],[256,1234,29,46,-1,9]
  ]],
  ['季柳园',[
    [316,1214,18,133,-1,11],[348,1228,21,141,0,11],
    [403,1178,53,18,0,10],[447,1244,15,76,0,10],[411,1294,66,15,0,10]
  ]]
].map(([title,rows])=>[title,rows.map(footprint)])

export const campusBuildings=[
  [619,707,24,114,-33,4,'风洞实验室'],
  [670,626,33,45,-32,4,'科学会堂'],
  [685,702,20,42,-32,4,'材料实验楼'],
  [710,660,22,41,-32,4,'实验室'],
  [751,692,41,53,-32,4,'实验楼'],
  [473,1167,53,31,0,3,'幼儿园'],
  [476,1271,13,52,0,4,'校医院西楼'],
  [504,1280,16,39,0,4,'校医院'],
  [523,1270,11,51,0,4,'校医院东楼'],
  [500,1251,33,12,0,4,'门诊楼']
].map(footprint)

// Keep a margin at the south edge of the fan-shaped roof over the sixth
// dining hall, where the rendered pedestrian mall is wider than on the plan.
const dining=[-157.5,-79,47,23.5,.68]
const gate=[-326,-32,17,2.9,-Math.PI/2+.163]
export const northFootprints=[
  ...estates.flatMap(([,blocks])=>blocks.map(row=>row.slice(0,5))),
  ...campusBuildings.map(row=>row.slice(0,5)),
  [dining[0]+6,dining[1]+7,40,18,dining[4]],gate
]
export const northRoads=[
  // The public approach intersects the north gate near the head of the lake.
  [[[178,857],[271,843],[404,829],[519,809],[546,786],[581,780],[661,768],[722,762],[771,744]],7.1],
  [[[181,855],[95,1045],[36,1208],[276,1298],[333,1316],[542,1316]],6.8],
  [[[101,1045],[184,1076],[273,1111],[366,1142],[428,1146],[523,1135]],6.4],
  [[[276,1298],[288,1114],[288,1096],[309,1040],[323,978],[330,927],[348,908]],4.3],
  [[[272,843],[249,919],[204,912],[169,999]],3.9],
  [[[247,922],[275,940],[308,961]],3.2],
  [[[178,857],[246,699],[566,649],[588,703],[539,808]],4.6],
  [[[268,752],[418,727],[508,721],[557,739]],3.5],
  [[[294,841],[300,767],[310,743]],3.4],
  [[[389,827],[404,750],[418,722]],3.6],
  [[[469,818],[489,739],[508,721]],3.4],
  [[[519,809],[509,864],[500,929],[511,1030],[537,1139],[542,1210],[542,1316]],7.6],
  [[[329,913],[408,905],[502,897]],3.4],
  [[[326,972],[411,971],[500,969]],3.3],
  [[[297,1034],[340,1036],[419,1046],[516,1036]],3.6],
  [[[91,1120],[203,1162],[235,1175]],3.6],
  [[[368,1205],[541,1205]],3.7],
  [[[374,1147],[369,1205],[369,1316]],3.5],
  [[[430,1145],[433,1205],[462,1202],[462,1316]],3.8],
  [[[472,1226],[538,1226]],3.4],
  [[[556,784],[551,771],[588,711],[623,656],[651,608],[680,582]],4.4],
  [[[619,773],[670,680],[697,627],[760,660],[798,682],[795,726],[759,750]],4],
  [[[771,744],[828,700],[878,650],[895,591],[916,523],[928,483]],8.2],
  [[[714,811],[747,804],[753,759],[772,744]],4.1],
  [[[534,811],[566,825],[612,808],[696,796],[715,811]],3.6],
  [[[596,778],[600,803],[613,807]],4.3]
].map(([points,width])=>[points.map(point),width])

function apartment(style) {
  const rand=rng(814+style)
  const tile=canvasMap(1536,768,c=>{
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
  tile.wrapS=tile.wrapT=T.RepeatWrapping
  return new T.MeshLambertMaterial({map:tile})
}

function buildEstate(q,style,items) {
  const tile=apartment(style)
  const cap=[brick,ochre,brick,'#8d5444','#897467'][style]
  const {box,block}=q
  for(const [x,z,w,d,a,n] of items){
    const ca=Math.cos(a),sa=Math.sin(a)
    const h=n*3.13+.26
    const part=(u,y,v,ww,hh,dd,m)=>box(x+u*ca+v*sa,y,z-u*sa+v*ca,ww,hh,dd,m,a)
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
  }
}

function drawRoads(q) {
  const {box}=q
  for(const [route,width] of northRoads) {
    for(let j=1;j<route.length;j++){
      const [x,z]=route[j-1],[X,Z]=route[j]
      const l=Math.hypot(X-x,Z-z),a=Math.atan2(z-Z,X-x)
      const h=(width>=6?.002:-.011)+j%2*.003
      box((x+X)/2,h-.089,(z+Z)/2,l+1.9,.15,width+1.93,curb,a)
      box((x+X)/2,h-.046,(z+Z)/2,l+1.51,.092,width,width>=6?road:apron,a)
      if(width>=6)for(let u=3;u<l-1;u+=6) {
        box(x+Math.cos(a)*u,.014,z-Math.sin(a)*u,2.2,.008,.105,lane,a)
      }
    }
  }
}

function northGate(q) {
  const {box,block,sign}=q
  const [x,z,,,a]=gate,ca=Math.cos(a),sa=Math.sin(a)
  const U=(u,v)=>x+ca*u+sa*v,V=(u,v)=>z-sa*u+ca*v
  const piece=(u,y,v,w,h,d,color,solid=false)=>{
    box(U(u,v),y,V(u,v),w,h,d,color,a)
    if(solid)block(U(u,v),V(u,v),w,d,a)
  }
  piece(0,-.036,0,19.8,.099,9.6,'#afa99f')
  piece(0,-.011,0,7.25,.06,10,road)
  for(const side of [-1,1]){
    const p=side*4.19
    piece(p,2.87,0,.87,5.74,2.54,stone,true)
    piece(p,.44,0,1.02,.88,2.73,slate)
    for(let j=0;j<6;j++)piece(p,1+j*.76,0,.9,.043,2.57,iron)
    piece(side*7.54,2.15,0,.94,4.3,1.7,stone,true)
    piece(side*6.1,4.34,0,4.13,.44,3.14,stone)
    piece(side*6.1,4.64,0,4.29,.17,3.44,slate)
    piece(side*8.84,1.01,0,1.88,2.02,1.03,stone,true)
    piece(side*9,2.13,0,2.18,.23,1.22,slate)
    piece(side*5.67,.67,0,.17,1.34,1.5,steel,true)
    for(const v of [-3.2,3.2]) {
      piece(2.3*side,.24,v,.58,.48,1.63,curb)
      piece(2.3*side,.94,v,.15,1.6,.15,iron,true)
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
    sign(label,U(0,v),5.8,V(0,v),r?2.4:7.42,.78,'#fff3cb',null,a+r)
  }
  // Two clear cycle aisles to either side of the central passage.
  for(let j=0;j<5;j++) {
    const u=-2+j
    piece(u,5.088,0,.12,.066,2.36,chalk)
  }
}

const stone='#c8ae90',steel='#9ca8a9'
function diningHall(q) {
  const {box,block,cylinder,sign}=q
  const [x,z,,,a]=dining, r=22.35,h=13.35
  const ca=Math.cos(a),sa=Math.sin(a)
  const arc=(u,y,v,w,hh,d,m)=>box(x+ca*u+sa*v,y,z-sa*u+ca*v,w,hh,d,m,a)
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
  for(let i=0;i<11;i++){
    const v=(i+.5)*r/11
    const w=2*Math.sqrt(r*r-v*v)
    block(x+sa*v,z+ca*v,w,r/11+.1,a)
  }
  for(const [y,height,radius,material] of [[.07,.15,r+.54,apron],[h+.12,.44,r+.95,cream],[h+.39,.16,r-.63,'#b8b9ad']]){
    const o=new T.Mesh(new T.CylinderGeometry(radius,radius,height,40,1,false,-Math.PI/2,Math.PI),q.mat(material))
    o.position.set(x,y,z);o.rotation.y=a;q.group.add(o)
  }
  facade(q,x,h/2,z,r*2.02,h,1.1,3,'brick',a)
  block(x,z,r*2,1.12,a)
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
    block(x+ca*u+sa*v,z-sa*u+ca*v,.42,.42)
  }
}

function otherBuildings(q) {
  const {box,block,sign}=q
  for(const [x,z,w,d,a,n,label] of campusBuildings){
    const hall=x< -180&&z< -40,clinic=z>248
    const h=n*(clinic?3.6:4.07)
    facade(q,x,h/2,z,w,h,d,n,clinic?'cream':hall?'brick':'ochre',a)
    block(x,z,w,d,a)
    box(x,h+.05,z,w+.88,.51,d+.88,chalk,a)
    box(x,h+.36,z,w-.52,.14,d-.55,'#aaa9a2',a)
    for(let j=0;j<n;j++)box(x,j*h/n+.22,z,w+.68,.39,d+.68,clinic?cream:slate,a)
    if(hall) {
      for(let i=-1;i<=1;i++){
        const v=i*d*.287
        box(x+v*Math.sin(a),h+.59,z+v*Math.cos(a),w*.74,.49,1.1,'#80959c',a)
      }
    }
    if(label==='门诊楼'||label==='幼儿园'){
      const v=z-d/2
      box(x,2.2,v-.27,11,4.4,.66,glass)
      box(x,4.6,v-1.54,13,.43,4.37,cream)
      box(x,5.42,v-1.34,12.32,1.48,3.53,clinic?'#42788a':'#c5845d')
      sign(clinic?'西南交通大学医院':'幼 儿 园',x,5.4,v-3.131,9,.97,chalk,null,Math.PI)
      for(let i=-3;i<=3;i++)box(x+i*1.53,2.2,v-.643,.093,4.4,.09,steel)
      for(const i of [-1,1]){
        box(x+i*5.71,2.32,v-2.96,.47,4.64,.47,slate)
        block(x+i*5.71,v-2.96,.47,.47)
      }
      box(x,-.066,v-4,17,.157,8,apron)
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
      const [a,b]=path[j-1],[c,d]=path[j]
      const u=c-a,v=d-b
      const t=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v)))
      if((x-a-t*u)**2+(z-b-t*v)**2<(width/2+.73)**2)return true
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
