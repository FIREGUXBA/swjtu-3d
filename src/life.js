import {walkX} from './promenade.js'
import {zhixing,westRoad,contextRoads,gateRoad} from './plan.js'
import {promenade,lakeRoad,mall,mallZ} from './library/site.js'
import {avenueZ,brickLeft,walkLeft,bedLeft} from './avenue/layout.js'
import {libraryPoint} from './library/placement.js'
import {eastPoint,eastSection} from './east-ground.js'
import {mainTrack,southTrack,sportsPoint,trackStraight} from './sports-layout.js'
import {gateSite,bellSite,bridgeSite,trainSite} from './survey.js'
import {classroomSite} from './teaching/sites.js'
import * as T from 'three'
import {canvasMap,rng,indexedGeometry} from './kit.js'
import {sunDir,wet} from './nature.js'
import {METRES,localUnits} from './scale.js'

// Models and speeds are in metres. Only road coordinates are in plan units.
const unit=1/METRES, pi=Math.PI, tau=pi*2, sides=[-1,1]
const {sin,cos,sqrt,abs,min,max,hypot}=Math
const white=0xffffff, black=0x222733, dark=0x232027, steel=0x9eabb1
const skin=0xe3ad86, shoe=0xf1eee7, glass=0x314451, amber=0xf1ad38
const cube=new T.BoxGeometry()
const sphere=new T.SphereGeometry(.5,8,6)
const rod=new T.CylinderGeometry(.5,.5,1,7)
const disk=new T.CylinderGeometry(.5,.5,1,16)
const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)

// Closed elliptical sections for lightweight, smoothly shaded heads, clothing
// and coachwork. Each section is [height, half width, half depth, centre z].
function loft(rings,n=10,shape=1) {
  const pos=[],index=[]
  const signed=t=>Math.sign(t)*abs(t)**shape
  for(const [j,[y,w,d,z=0]] of rings.entries()) {
    for(let i=0;i<n;i++){
      const a=tau*(i+.5)/n
      pos.push(w*signed(sin(a)),y,z+d*signed(cos(a)))
      if(!j)continue
      const l=(j-1)*n+i,r=(j-1)*n+(i+1)%n
      index.push(l,r,l+n,l+n,r,r+n)
    }
  }
  const end=(rings.length-1)*n
  for(let i=1;i<n-1;i++)index.push(0,i+1,i,end,end+i,end+i+1)
  const g=indexedGeometry({position:pos},index)
  g.computeVertexNormals()
  return g
}

// Bake all rigid pieces into a single coloured buffer shared by every instance.
function model() {
  const points=[],normals=[],colors=[],indices=[]
  const m=new T.Matrix4(),n=new T.Matrix3(),p=v(),q=new T.Quaternion()
  function add(g,col,x=0,y=0,z=0,w=1,h=1,d=1,rx=0,ry=0,rz=0){
    const c=new T.Color(col)
    if(rx.isQuaternion)q.copy(rx)
    else q.setFromEuler(new T.Euler(rx,ry,rz))
    m.compose(v(x,y,z),q,v(w,h,d))
    n.getNormalMatrix(m)
    const {position,normal}=g.attributes,offset=points.length/3
    for(let i=0;i<position.count;i++){
      p.fromBufferAttribute(position,i).applyMatrix4(m)
      points.push(p.x,p.y,p.z)
      p.fromBufferAttribute(normal,i).applyNormalMatrix(n)
      normals.push(p.x,p.y,p.z)
      colors.push(c.r,c.g,c.b)
    }
    for(const i of g.index.array)indices.push(i+offset)
  }
  function line(a,b,r,c){
    const dir=v(...b).sub(v(...a)),len=dir.length()
    const rot=new T.Quaternion().setFromUnitVectors(v(0,1,0),dir.normalize())
    add(rod,c,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,r,len,r,rot)
  }
  const finish=()=>indexedGeometry({position:points,normal:normals,color:colors},indices)
  return {add,line,finish,ball:(...args)=>add(sphere,...args),box:(...args)=>add(cube,...args)}
}

const looks=[
  // Coat, hair, backpack, trim
  [0x466b83,0x251e20,0x282933,0xc1c9c8],
  [0xa14b3b,0x3c2c23,0x343d51,0xf4ece0],
  [0xddd2b7,0x17191e,0x934c2d,0x845133],
  [0x283849,0x211f20,0x495b54,0xa6b8cf],
  [0xcf9447,0x433128,0x363538,0x684435],
  [0x668171,0x242127,0xd2ac75,0xe2e0c9],
  [0x8f96b7,0x231e22,0x373956,0xd7d8e3],
  [0xdddfe1,0x241d20,0x1d334c,0x203b56],
]
const pants=[0x26313d,0x455464,0x393437,0x665850,0x324a68]
const runners=[0,1,4,7]
function torso(i,backpack=true) {
  const [jacket,hair,pack,trim]=looks[i]
  const {add,ball,box,line,finish}=model()
  const open=i===1||i===5, long=i===2||i===3
  add(loft([[long?-.118:-.032,.18,.119],[.065,.171,.136],[.22,.153,.112],
    [.375,.188,.13,.008],[.463,.198,.105],[.508,.139,.083],[.53,.065,.06]],10),jacket)
  if(open){
    box(shoe,0,.24,.122,.10,.46,.013)
    for(const s of sides)line([s*.05,.476,.101],[s*.062,.005,.133],.027,jacket)
  } else {
    line([0,.48,.109],[0,.02,.133],.008,trim)
    box(trim,-.082,.367,.113,.041,.018,.01)
  }
  if(i===0||i===4||i===6)ball(trim,0,.482,-.067,.31,.151,.202)
  if(i===3||i===7)ball(trim,0,.511,.019,.196,.124,.193)
  add(rod,skin,0,.538,.018,.104,.141,.114)
  add(loft([[.558,.039,.044,.055],[.605,.078,.084,.031],[.685,.092,.105,.012],
    [.755,.082,.082,.008],[.78,.037,.04]],10),skin)
  add(loft([[.68,.093,.09,-.011],[.724,.103,.116,.015],[.78,.09,.101,.003],
    [.807,.057,.065,.004],[.813,.021,.032]],10),hair)
  ball(hair,0,.66,-.054,.172,.179,.108)
  if(i===1||i===6){
    ball(hair,0,.715,-.112,.121,.123,.111)
    ball(hair,0,.605,-.145,.096,.222,.081,.24)
  }else if(i===2||i===5){
    for(const s of sides)ball(hair,s*.083,.621,-.035,.064,.276,.152,.19)
  }else if(i===4||i===7){
    ball(pack,0,.768,.012,.217,.137,.244)
    ball(pack,0,.737,.116,.175,.02,.164)
  }
  for(const s of sides){
    ball(skin,s*.088,.652,.006,.031,.06,.037)
    box(dark,s*.037,.661,.112,.016,.009,.007)
    box(hair,s*.038,.683,.112,.033,.006,.008)
    if(i%3===0)box(glass,s*.037,.66,.116,.059,.032,.007)
  }
  ball(skin,0,.646,.115,.026,.044,.035)
  box(0x9c6457,0,.607,.113,.034,.005,.004)
  if(backpack&&i!==5&&i!==3) {
    add(loft([[.03,.128,.057],[.09,.154,.088],[.328,.145,.079],[.401,.105,.049]],8,.63),pack,0,0,-.174)
    box(pack,0,.153,-.249,.204,.132,.061)
    box(trim,0,.193,-.281,.157,.011,.008)
    for(const s of sides){
      line([s*.132,.21,.082],[s*.121,.49,.088],.032,pack)
      line([s*.121,.49,.088],[s*.128,.513,-.059],.032,pack)
      line([s*.128,.513,-.059],[s*.109,.302,-.169],.031,pack)
    }
  }
  return finish()
}

function bicycle() {
  const {box,line,ball,finish}=model()
  const paint=0xe4ac27, a=[0,.34,-.53],b=[0,.319,-.018],c=[0,.879,-.166],d=[0,.812,.389]
  for(const [u,t] of [[a,b],[a,c],[c,b],[b,d],[c,d],[d,[0,.34,.53]]]) line(u,t,.038,paint)
  line(d,[0,1.078,.362],.037,steel)
  line([-.25,1.078,.362],[.25,1.078,.362],.042,black)
  line(c,[0,.958,-.173],.041,black)
  ball(dark,0,.944,-.16,.188,.093,.276)
  box(black,0,.836,.595,.364,.175,.234)
  for(let i=0;i<3;i++)box(0x606d78,0,.831+.032*i,.596,.372,.012,.237)
  return finish()
}
function bikeWheel(){
  const {add,line,finish}=model()
  add(new T.TorusGeometry(.313,.025,6,24),black,0,0,0,1,1,1,0,pi/2)
  add(new T.TorusGeometry(.292,.012,4,24),steel,0,0,0,1,1,1,0,pi/2)
  for(let i=0;i<6;i++){
    const y=.288*sin(i*pi/6),z=.288*cos(i*pi/6)
    line([0,y,z],[0,-y,-z],.007,steel)
  }
  add(disk,black,0,0,0,.097,.137,.097,0,0,pi/2)
  return finish()
}

function tires(m,wheelbase,track,r) {
  for(const s of sides)for(const end of sides){
    const z=wheelbase*.5*end
    m.add(disk,0x1d2024,track*s,r,z,r*2,.196,r*2,0,0,pi/2)
    m.add(disk,steel,(track+.094)*s,r,z,r*1.41,.024,r*1.41,0,0,pi/2)
    m.add(disk,0x4b5259,(track+.111)*s,r,z,r*1.17,.023,r*1.17,0,0,pi/2)
    for(let i=0;i<4;i++)m.box(0xc3c7cc,(track+.125)*s,r,z,.014,r*1.27,.049,pi*i/4)
  }
}
export function car(col) {
  const m=model()
  const {add,box,ball}=m
  add(loft([[.195,.81,1.99],[.323,.9,2.15],[.793,.918,2.17],[.959,.854,2.01]],20,.37),col)
  add(loft([[.946,.863,1.604,-.183],[1.39,.72,1.04,-.188],[1.424,.704,.964,-.19]],16,.46),glass)
  add(loft([[1.396,.74,1.058,-.188],[1.467,.68,.92,-.188]],16,.5),col)
  for(const s of sides){
    box(0x303540,.797*s,1.148,-.151,.055,.51,.116,0,0,s*.28)
    box(col,.951*s,1.077,1.002,.222,.111,.133)
    ball(0xfbe7bf,.618*s,.727,2.041,.459,.156,.216)
    ball(0xc92322,.631*s,.731,-2.029,.475,.188,.217)
    box(steel,s*.906,.818,.11,.034,.045,.242)
    box(steel,s*.906,.818,-.939,.034,.045,.242)
  }
  box(black,0,.521,2.147,.856,.259,.064)
  for(const s of sides)box(0x356296,0,.452,s*2.196,.49,.159,.026)
  tires(m,2.783,.814,.329)
  return m.finish()
}

// Xipu's white, open-sided electric shuttle. See docs/modeling.md.
function shuttle() {
  const m=model(),{add,box,line,ball}=m
  const shell=0xf4f3eb
  box(shell,0,.362,0,1.6,.19,4.83)
  box(black,0,.235,0,1.273,.183,4.51)
  box(shell,0,.636,-2.047,1.61,.399,.792)
  add(loft([[.304,.792,.313],[.743,.809,.408],[.994,.758,.342]],16,.47),shell,0,0,2.09)
  box(0x405969,0,1.456,2.174,1.421,1.148,.047,-.365)
  add(loft([[1.977,.85,2.19],[2.042,.866,2.248],[2.108,.795,2.115]],16,.4),shell,0,0,-.193)
  for(const s of sides){
    line([.744*s,.89,2.396],[.744*s,1.988,1.959],.12,shell)
    for(const z of [-2.324,-.708,.912])line([.774*s,.373,z],[.774*s,2,z],.049,steel)
    for(const y of [1.049,1.234])line([s*.757,y,-2.32],[s*.757,y,-1.63],.048,steel)
    line([s*.695,1.17,2.078],[s*.996,1.353,2.078],.048,shell)
    ball(shell,s*.984,1.366,2.086,.172,.145,.155)
    for(const x of [.445,.632]) {
      add(disk,black,s*x,.755,2.465,.123,.049,.123,pi/2)
      add(disk,x>.5?amber:0xffedbf,s*x,.755,2.494,.104,.016,.104,pi/2)
    }
    box(0xb63831,s*.564,.632,-2.45,.213,.126,.03)
  }
  for(let row=0;row<5;row++){
    const z=1.525-row*.783
    box(0xe1e0d8,0,.58,z,1.386,.27,.509)
    box(0x586271,0,.744,z,1.379,.109,.458)
    for(let i=-1;i<=1;i++){
      const x=i*.461
      box(0x424c5a,x,1.015,z-.216,.418,.56,.086,-.064)
      if(row===0 ? i!==0 : (i+row*3)%4>0)continue
      const jacket=looks[(row+2+i)%looks.length][0]
      ball(jacket,x,1.054,z,.374,.604,.264)
      ball(skin,x,1.455,z+.026,.18,.236,.21)
      ball(dark,x,1.513,z,.20,.17,.242)
      for(const s of sides) {
        line([x+s*.142,1.195,z],[x+s*.146,.956,z+.19],.11,jacket)
        line([x+s*.096,.819,z],[x+s*.097,.823,z+.3],.136,black)
        line([x+s*.097,.823,z+.3],[x+s*.097,.464,z+.371],.107,black)
      }
    }
  }
  tires(m,3.449,.724,.317)
  return m.finish()
}

// Smooth the corners of a closed itinerary and re-sample at near-constant
// distances. Agents can then vary their speed without changing paths.
function route(points,radius) {
  const corners=points.map(([x,z])=>v(x,0,z))
  const vertices=[]
  corners.forEach((b,i)=>{
    const a=corners[(i+corners.length-1)%corners.length],c=corners[(i+1)%corners.length]
    const l=min(radius,.49*b.distanceTo(a),.49*b.distanceTo(c))
    const start=b.clone().lerp(a,l/b.distanceTo(a))
    const end=b.clone().lerp(c,l/b.distanceTo(c))
    vertices.push(...new T.QuadraticBezierCurve3(start,b,end).getPoints(12))
  })
  vertices.push(vertices[0])
  const lengths=[0]
  for(let i=1;i<vertices.length;i++)lengths.push(lengths[i-1]+vertices[i-1].distanceTo(vertices[i]))
  const length=lengths.at(-1),n=Math.ceil(length/.22)
  const samples=[]
  for(let i=0,j=0;i<n;i++){
    const s=i*length/n
    while(s>lengths[j+1])j++
    samples.push(vertices[j].clone().lerp(vertices[j+1],(s-lengths[j])/(lengths[j+1]-lengths[j])))
  }
  const coords=samples.map((p,i)=>{
    const dir=samples[(i+2)%n].clone().sub(samples[(i+n-2)%n]).normalize()
    const next=samples[(i+4)%n].clone().sub(p).normalize()
    return {x:p.x,z:p.z,u:dir.x,v:dir.z,bend:abs(dir.x*next.z-dir.z*next.x)}
  })
  coords.push(coords[0])
  return {length,coords,rate:n/length}
}

export function population(world) {
  const rng0=rng(381),members=[]
  const unresolved=[]
  function flow(label,type,count,speed,path,radius,grouped=false){
    const course=route(path,radius)
    const margin=type==='walk'?(grouped?.34:.04):type==='bike'?.105:.45
    // Test the whole swept lane before adding a moving object. The same
    // collision index includes the tree trunks, railings and street furniture.
    const fits=({x,z,u,v},d)=>{
      const a=x+v*d,b=z-u*d
      return !world.blocked(a,b)&&(!wet(a,b)||world.height(a,b)>0)
    }
    const check=p=>fits(p,0)&&fits(p,margin)&&fits(p,-margin)
    const bad=course.coords.find(p=>!check(p))
    if(bad) {
      unresolved.push(label+' '+bad.x.toFixed(2)+','+bad.z.toFixed(2))
      return
    }
    for(let i=0;i<count;i++){
      const d=(i+.22+.5*rng0())*course.length/count
      const pair=grouped&&rng0()<.43
      for(let j=0;j<=(pair?1:0);j++) {
        const index=Math.floor(rng0()*looks.length)
        const height=.905+rng0()*.163
        members.push({
          type,course,speed,d:d+j*.19,lane:pair?(j?.245:-.245):(rng0()-.5)*.06,
          index,phase:rng0(),height:type==='bike'?.98:height,
          pants:pants[Math.floor(rng0()*pants.length)],
        })
      }
    }
  }
  const walk=(name,n,points,r=1.2,group=true)=>flow(name,'walk',n,1.23+rng0()*.27,points,r,group)
  const across=(a,b,z,r)=>[[a,z-r],[b,z-r],[b,z+r],[a,z+r]]
  const along=(x,a,b,r)=>[[x+r,a],[x+r,b],[x-r,b],[x-r,a]]
  const avenue=(a,b,r)=>{
    // Both shuttle lanes follow the red walk, between the lines of stone balls.
    const lanes=[
      [12,-.87,.87,1],[19,-3.88,9.03,-.36],[25,-3.66,9.03,-.36],
      [31,brickLeft+2.43,brickLeft+3.87,.41],[293,brickLeft+2.43,brickLeft+3.87,.41],
      [301.73,2.18,3.62,.36],[307,2.18,3.62,.54],[327,2.18,3.62,.54]
    ]
    const stations=new Set([a,b,...mall.map(([x])=>x),...lanes.map(([x])=>x)])
    const points=[...stations].filter(x=>x>=a&&x<=b).sort((u,v)=>u-v)
    const lane=s=>points.map(x=>{
      const index=lanes.findIndex(([u])=>u>=x)
      if(index<=0)return [x,mallZ(x)+s*r]
      const p=lanes[index-1],q=lanes[index],t=(x-p[0])/(q[0]-p[0])
      const shift=station=>station[s<0?1:2]+s*(r-.87)*station[3]
      const d=shift(p)*(1-t)+shift(q)*t
      return [x,x>=31&&x<=293?avenueZ(x,d):mallZ(x)+d]
    })
    return [...lane(-1),...lane(1).reverse()]
  }
  // North-south pedestrian mall, the library plaza and entrances to teaching.
  walk('银杏道',63,avenue(-24,327,3.9),4)
  walk('银杏道西段',14,avenue(-217,-124,1.5),2)
  flow('林荫道单车','bike',24,3.97,avenue(-24,327,2.12),3.3)
  flow('教学区小白龙','cart',6,4.45,avenue(-21,327,.87),2.6)
  walk('图书馆台阶',10,along(0,-47,-23.6,4.8).map(p=>libraryPoint(...p)),3.4)
  walk('图书馆广场',9,across(-17,17,-53,2).map(p=>libraryPoint(...p)),2)
  walk('二教门廊',8,along(210,-66.1,-55.77,1.73).map(p=>classroomSite.point(...p)))
  walk('机车博物园',8,across(418,481,-133.85,.61).map(p=>trainSite.point(...p)))
  for(const s of [-1,1]){
    const lane=d=>[[466,-101.22+s*8.93+d],[485,-102.55+s*8.93+d],[494,-102.76+s*6.23+d],
      ...[510,516.6].map(x=>gateSite.point(x,-113+s*8.36*unit+d)),
      gateSite.point(517.5+d,-113+s*5.9)]
    walk(s<0?'南门北侧':'南门南侧',8,[...lane(-.267),...lane(.267).reverse()],.6,false)
  }
  walk('竢实扬华碑',8,[[334,-85.9],[334,-100.96],[346,-102.14],[346,-87.18]],1.8)
  walk('钟亭',4,[[-238,-33],[-248,-33],[-248,-43],[-238,-43]].map(p=>bellSite.point(...p)),3,false)
  // Use the stone landing between the Teaching 3 lawn and the bicycle bay.
  walk('三教入口',3,along(114.8,-62.4,-57.64,1.2).map(([x,z])=>[x+.104*(z+70.46),z]))
  for(const [x,z] of [[290,-74],[352,-66],[106,-80],[199,-94],[278,-99],[-137,-27]]) {
    const from=mallZ(x)
    const lane=x===106?along(106.35,from-2,z,.94).map(([u,v])=>[u+.104*(v-from),v]):along(x,from+Math.sign(z-from)*2,z,1.2)
    walk(x+'教学楼口',3,lane)
  }
  // Teaching 7 has four long beds. Use the openings on either side of
  // the second one, turning on the pavement beyond the ends.
  walk('七教入口',3,along(354.18,-109.5,-98.3,1.65).map(([x,z])=>[x+.104*(z+106),z]))
  // The rainbow bridge has three separate decks. Keep the centre lane open.
  const rainbow=(x,a,b,r)=>along(x,a,b,r).map(p=>bridgeSite.point(...p))
  walk('虹桥步行',18,rainbow(259,10,82,1.49),1.8)
  walk('虹桥东侧',11,rainbow(268,16,77,1.51))
  flow('虹桥骑行','bike',9,3.53,rainbow(250,11,82,1.47),2)
  const lanes=(points,width)=>{
    const side=offset=>points.map(([x,z],i)=>{
      const [a,b]=points[max(0,i-1)],[c,d]=points[min(i+1,points.length-1)]
      const length=hypot(c-a,d-b)
      return [x+offset*(d-b)/length,z-offset*(c-a)/length]
    })
    return [...side(width),...side(-width).reverse()]
  }
  const secondBridge=[[174.8,31],[178.1,61],[179,69],[180.75,76]]
  walk('二号湖桥',7,lanes(secondBridge,1.12))
  walk('北湖桥',6,along(-149,53,91,1.11).map(([x,z])=>[x+(z-71)*.08,z]))
  const bankRoute=points=>[...points.map(([x,z])=>[x,z-.56]),...points.slice().reverse().map(([x,z])=>[x,z+.56])]
  walk('图书馆对岸',24,bankRoute(promenade.filter(([x])=>x>=-110&&x<=142)),3)
  walk('湖边',14,bankRoute(promenade.filter(([x])=>x>=142&&x<=312)),2)
  // Residential courtyards and cafeteria frontage.
  const diningFront=[[148,263.9],[172,264],[190,261.4],[207,264.5],[219,265.8],[232,264],[240,260.5]]
  walk('三食堂',17,lanes(diningFront,.79))
  walk('天佑斋六栋',16,[[250.5,160],[251.1,177.42],[241.8,177.42],[241.8,178.55],
    [250.25,178.55],[250.4,211.3],[251.6,211.3],[252.2,180],[251.8,160]],.45,false)
  walk('北区宿舍',12,lanes([[-348,212.9],[-335,212.75],[-308,212.7],[-280,213.35],
    [-250,213.5],[-226,214.1],[-211,214.1],[-201,213.9]],.68))
  walk('四食堂',12,lanes([[-247,250.6],[-224,251.3],[-210,252.1],[-191,254.1],[-174,254.5]],.85))
  walk('南区宿舍',17,lanes([[147,217.2],[159,213],[165,211.7],[174,211.7],[195,212.1],[213,211.8],
    [230,216.9],[234,219.04],[246,219.04],[251,219.6]],.34),.7)
  const eastWalk=[-247,-240,-232,-222,-153,-150].map(v=>{
    const {centre,half}=eastSection(v)
    return eastPoint(centre-half-2.65,v)
  })
  walk('东门',13,lanes(eastWalk,.85),1.2)
  for(const side of [-1,1]){
    const path=(z,d)=>[walkX(side,z)+side*d,z]
    walk(side<0?'旗台西侧步道':'旗台东侧步道',10,[path(-199,3.85),path(-83,3.85),path(-83,5.5),path(-199,5.5)],1)
    walk(side<0?'草坪左花径':'草坪右花径',6,[path(-197,-.49),path(-85,-.49),path(-85,.49),path(-197,.49)],.5,false)
  }
  flow('生活区单车','bike',13,4.18,lanes([[273.4,111],[274.5,138],[275.1,161],[274.2,195],[274.6,218],[274.8,263]],1.24),1.5)
  flow('食堂单车','bike',8,3.79,lanes([[276,265.9],[291,267],[309,266],[315,264.3],[322,259.4],[328,255.7],[347,256.5],[356,265.5],[379,266.5]],1.1),1.4)
  // The east walk follows the road. The parallel strip at x=121 is planted.
  flow('南区单车','bike',10,4.27,lanes([[114,130],[114.17,145],[113.94,181],[113.76,222],[113.64,260],[113.69,287]],1.05),1.2)
  // Motor traffic stays on the asphalt network, away from the mall.
  flow('南门车道','car',2,5.93,lanes(gateRoad.slice(1),-1.04),2.1)
  flow('东门车道','car',6,7.33,lanes(contextRoads[1].slice(4,10),2.1),3.8)
  flow('扬华大道','car',10,6.8,lanes(lakeRoad.slice(1,-1),1.75),4.8)
  flow('生活区摆渡车','cart',4,4.23,lanes(westRoad.filter(([x])=>x>=124&&x<=405),1.65),2.8)
  flow('东区校车','cart',6,5.27,lanes(zhixing.slice(6,-2),1.7),4)
  walk('南端湖桥',6,lanes([[326,39],[328.9,59.7],[332.8,85]],.79))
  walk('东门广场',10,across(-30,-16,-255,1.22).map(p=>eastPoint(...p)),1.2)
  walk('综合楼门廊',7,along(-11,-187,-171,1.1),2)
  walk('西门',9,across(90,115,305.7,.8),.8)
  walk('北门',10,lanes([[-353,-27.1],[-346,-27.3],[-332,-30.1],[-326,-32],[-320,-33.9],[-308,-39.9],[-294,-43.2]],.74),1.4)
  // Same local oval and rotation as the track texture in sports.js. Use
  // different lanes and pace for the two groups doing laps.
  for(const [r,count,speed,site] of [
    [26.72104,12,2.73,mainTrack],
    [29.27255,9,3.21,mainTrack],
    [27.57154,11,2.84,southTrack],
  ]) {
    const oval=[]
    const scale=localUnits(site.name)
    for(const s of [1,-1])for(let i=0;i<=24;i++){
      const a=(i/24-.5)*pi
      oval.push(sportsPoint(site,scale*s*(trackStraight+r*cos(a)),scale*s*r*sin(a)))
    }
    flow(site.name,'run',count,speed,oval,2.4)
  }
  // The two outer lanes stop before the zebra crossing and the gate posts.
  // Walkers use the narrow building-side path, clear of the shuttle lane.
  const entry=gateRoad.slice(2).filter(([x])=>x<=485)
  flow('南门骑行','bike',5,3.65,lanes([[415,-97.64],...entry,[490,-103]],-3.06),2.6)
  for(const [a,b,n] of [[70,97,2],[125,174,2],[225,264,1],[282,326,1]]){
    const aisle=[a,...mall.map(p=>p[0]).filter(x=>x>a&&x<b),b].map(x=>[x,a<270?avenueZ(x,(walkLeft+bedLeft)/2):mallZ(x)-7.02])
    walk('教学区林下步道 '+a,n,lanes(aisle,.36),.68,false)
  }
  return {members,unresolved}
}

function distantPerson() {
  const m=model()
  m.add(loft([[.843,.159,.137],[1.336,.212,.127],[1.486,.09,.09]],6),white)
  m.add(loft([[1.459,.075,.086],[1.636,.113,.11],[1.73,.071,.101]],6),0x9f7355)
  for(const s of sides){
    m.box(0x4f5164,.09*s,.437,.077*s,.139,.859,.157,.18*s)
    m.box(0xeeeeee,.201*s,1.118,.017,.096,.509,.123,-.26*s)
  }
  return m.finish()
}

// Past about 100 metres the wheels are only a few pixels across, and the
// bike, rider and pedals can share a single rigid silhouette.
function distantRider() {
  const m=model()
  const wheel=new T.TorusGeometry(.311,.031,3,12)
  for(const s of sides) {
    m.add(wheel,black,0,.34,.53*s,1,1,1,0,pi/2)
    m.box(0x313540,.11*s,.686,-.08+s*.13,.151,.69,.17,.23*s)
    m.box(0x53667a,.197*s,1.26,.226,.104,.524,.12,-.82)
  }
  m.box(0xeab739,0,.531,-.021,.065,.071,.93)
  m.box(steel,0,.709,.46,.051,.745,.054,-.237)
  m.box(black,0,.827,-.126,.058,.489,.068,-.085)
  m.add(loft([[1.016,.147,.129,-.154],[1.45,.229,.13,.018],[1.566,.093,.088,.041]],6),0x637999)
  m.add(loft([[1.539,.09,.078,.026],[1.675,.123,.112,.079],[1.81,.075,.106,.08]],6),0x926949)
  m.box(0x242427,0,1.76,.07,.189,.115,.199)
  m.box(0x3c3d41,0,.818,.589,.339,.162,.204)
  return m.finish()
}

function distantShuttle(){
  const m=model()
  m.box(white,0,.417,0,1.62,.366,4.802)
  m.box(white,0,.74,2.082,1.618,.432,.706)
  m.box(glass,0,1.469,2.173,1.54,1.176,.066,-.365)
  m.box(white,0,2.04,-.193,1.714,.132,4.456)
  const tire=new T.CylinderGeometry(.32,.32,.198,8)
  for(const s of sides) {
    for(const z of [-2.33,-.708,.91])m.box(steel,.774*s,1.203,z,.071,1.589,.07)
    for(const z of [-1.724,1.724])m.add(tire,black,.724*s,.319,z,1,1,1,0,0,pi/2)
    m.box(black,s*.55,.741,2.439,.291,.104,.022)
  }
  for(let i=0;i<5;i++) {
    m.box(0x586271,0,.875,1.329-.783*i,1.384,.713,.12)
    if(i!==2) m.box(0x48474c,(i%3-1)*.39,1.2,1.533-.783*i,.312,.82,.22)
  }
  return m.finish()
}

function sneaker() {
  const m=model()
  m.add(loft([[-.063,.057,.129,.053],[-.011,.059,.137,.047],[.046,.05,.083,.011]],8),shoe)
  m.add(loft([[-.077,.06,.139,.054],[-.057,.061,.139,.054]],8),0x757a80)
  m.box(0x535665,0,.016,.091,.069,.012,.046,.28)
  return m.finish()
}

// One instance stream per rigid shape. Only the visible prefix of each
// attribute is sent to the GPU each frame.
function library(group,n) {
  const opaque=new T.MeshStandardMaterial({vertexColors:true,roughness:.81})
  const smooth=new T.MeshStandardMaterial({roughness:.78})
  const shadow=new T.MeshBasicMaterial({
    map:canvasMap(64,64,c=>{
      const g=c.createRadialGradient(32,32,0,32,32,31)
      g.addColorStop(0,'#120d09eb')
      g.addColorStop(.58,'#180e0999')
      g.addColorStop(1,'#130e0700')
      c.fillStyle=g
      c.fillRect(0,0,64,64)
    }),
    transparent:true,depthWrite:false,opacity:.66,toneMapped:false,
  })
  const sign=new T.MeshBasicMaterial({map:canvasMap(512,64,c=>{
    c.fillStyle='#282b2e'
    c.fillRect(0,0,512,64)
    c.font='bold 52px "Microsoft YaHei", sans-serif'
    c.textBaseline='middle'
    c.textAlign='center'
    c.fillStyle='#ff614d'
    c.fillText('校园交通 招手即停',256,34,502)
  })})
  const bins=[]
  function batch(name,geometry,capacity=n,material=opaque) {
    const m=new T.InstancedMesh(geometry,material,capacity)
    m.instanceMatrix.setUsage(T.DynamicDrawUsage)
    m.count=0
    m.name=name
    m.frustumCulled=false // The streaming pass already tests individual agents.
    m.receiveShadow=!material.isMeshBasicMaterial
    group.add(m)
    bins.push(m)
    return m
  }
  const limb=loft([[-.578,.123,.11],[-.481,.464,.44],[-.05,.506,.489],[.414,.454,.449],[.528,.281,.291]],8)
  const parts={
    torsos:looks.map((_,i)=>batch('学生 '+(i+1),torso(i))),
    runner:runners.map(i=>batch('跑步 '+(i+1),torso(i,false),32)),
    far:batch('远景行人',distantPerson()),
    farRider:batch('远景单车',distantRider(),100),
    shoe:batch('运动鞋',sneaker(),n*2),
    limb:batch('衣袖与裤腿',limb,n*8,smooth),
    hand:batch('手',sphere,n*2,smooth),
    bike:batch('单车',bicycle(),100),
    wheel:batch('车轮',bikeWheel(),200),
    crank:batch('脚踏曲柄',cube,200,smooth),
    cars:[0xe5e6e7,0x43627a,0x767a7f,0x9c3f36].map((c,i)=>batch('汽车 '+(i+1),car(c),30)),
    cart:batch('小白龙',shuttle(),32),
    farCart:batch('远景小白龙',distantShuttle(),32),
    display:batch('小白龙车头',new T.PlaneGeometry(1.32,.153),32,sign),
    shade:batch('接地投影',new T.PlaneGeometry(1,1).rotateX(-pi/2),n*2,shadow),
  }
  function begin(){
    for(const m of bins)m.count=0
  }
  function end(){
    for(const m of bins) {
      m.visible=m.count>0
      if(!m.visible)continue
      for(const a of [m.instanceMatrix,m.instanceColor]) if(a){
        a.clearUpdateRanges()
        a.addUpdateRange(0,m.count*a.itemSize)
        a.needsUpdate=true
      }
    }
  }
  return {parts,begin,end}
}

export {torso,looks,pants,skin,sneaker,loft,model}

export function addLife(scene,world) {
  const group=new T.Group()
  group.name='校园生活'
  const {members,unresolved}=population(world)
  group.userData.population=members.reduce((a,b)=>(a[b.type]=(a[b.type]||0)+1,a),{})
  group.userData.closedRoutes=unresolved
  const {parts,begin,end}=library(group,members.length)
  const root=new T.Matrix4(),local=new T.Matrix4(),clip=new T.Matrix4()
  const scale=v(),position=v(),rotation=new T.Quaternion(),angles=new T.Euler()
  const dir=v(),up=v(0,1,0),center=v(),frustum=new T.Frustum()
  const colors=new Map(),facing=new T.Quaternion()
  const bounds=new T.Sphere(center,1.95)
  scene.add(group)
  function put(mesh,color) {
    const i=mesh.count++
    local.premultiply(root)
    mesh.setMatrixAt(i,local)
    if(color!==undefined){
      if(!colors.has(color))colors.set(color,new T.Color(color))
      mesh.setColorAt(i,colors.get(color))
    }
  }
  function part(mesh,x,y,z,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0,color) {
    rotation.setFromEuler(angles.set(rx,ry,rz,'YXZ'))
    local.compose(position.set(x,y,z),rotation,scale.set(sx,sy,sz))
    put(mesh,color)
  }
  function link(x,y,z,X,Y,Z,r,col,m=parts.limb) {
    dir.set(X-x,Y-y,Z-z)
    const len=dir.length()
    rotation.setFromUnitVectors(up,dir.normalize())
    position.set((x+X)/2,(y+Y)/2,(z+Z)/2)
    local.compose(position,rotation,scale.set(r,len,r))
    put(m,col)
  }
  function human(a,ride) {
    const phase=(a.phase%1+1)%1
    const run=a.type==='run'
    const hipY=ride?1.042:run?.915+.058*cos((phase+.075)*2*tau):.905-.019*cos(phase*2*tau)
    const hipZ=ride?-.156:0
    const lean=ride?.345:run?.182:.045
    const turn=ride?0:.085*sin(phase*tau)
    const index=run?runners[a.index%4]:a.index
    const coat=looks[index][0]
    part(run?parts.runner[a.index%4]:parts.torsos[index],0,hipY,hipZ,1,1,1,lean,turn)
    for(const s of sides) {
      const f=(phase+(s>0?.5:0))%1
      // Keep the planted foot moving backwards exactly one stride during
      // stance. During swing, lift the toe and solve the knee position.
      const stance=run?.355:.57
      const t=max(0,(f-stance)/(1-stance)),lift=sin(t*pi)
      let ay=.077+.128*lift,az=f<.57?.377-1.324*f:-.377+.754*t*t*(3-2*t)
      if(run){
        ay=.077+(.33+.118*cos(pi*t))*lift
        az=f<stance?.369-2.08*f:-.369+.738*t*t*(3-2*t)-.221*sin(t*tau)
      }else if(ride) {
        const py=.319+.166*cos(f*tau),pz=-.018+.166*sin(f*tau)
        link(.101*s,.319,-.018,.101*s,py,pz,.031,steel,parts.crank)
        ay=py+.079
        az=pz-.06
      }
      const dy=ay-hipY,dz=az-hipZ,d=hypot(dy,dz)
      const knee=sqrt(max(0,.452**2-.25*d*d))/d
      const ky=hipY+dy*.5+knee*dz,kz=hipZ+dz*.5-knee*dy
      const x=s*(ride?.139:.095)
      link(x,hipY,hipZ,x,ky,kz,.166,a.pants)
      link(x,ky,kz,x,ay,az,.125,a.pants)
      part(parts.shoe,x,ay,az,1,1,1,.255*lift)
      // Opposing arm swing, with bent elbows and hands on the handlebars.
      const reach=ride?0:run?-.52-.661*cos((f+.095)*tau):-.423*cos((f+.018)*tau)
      const sy=hipY+.436*cos(lean),sz=hipZ+.436*sin(lean)-s*.194*turn
      const ey=sy-(ride?.236:.3*cos(reach)),ez=sz+(ride?.155:.30*sin(reach))
      const forearm=reach+(run?1.86:.27)
      const wy=ride?1.078:ey-.25*cos(forearm),wz=ride?.361:ez+.25*sin(forearm)
      link(.175*s,sy,sz,.213*s,ey,ez,.135,coat)
      link(.213*s,ey,ez,.212*s,wy,wz,.102,coat)
      part(parts.hand,.212*s,wy-(ride?0:.044),wz,.076,.124,.087,0,0,0,skin)
    }
    if(ride) {
      part(parts.bike,0,0,0)
      for(const s of sides)part(parts.wheel,0,.34,.53*s,1,1,1,a.travel/.336)
    }
  }
  // Dynamic contact shadows plus a soft projection along the actual sun
  // direction. No moving objects are baked into the cached static shadow map.
  function groundShadow(yaw,kind) {
    const foot=kind==='walk'||kind==='run',cycle=kind==='bike',motor=!foot&&!cycle
    const u=sin(yaw),w=cos(yaw)
    const sx=-(sunDir.x*w-sunDir.z*u),sz=-(sunDir.x*u+sunDir.z*w)
    const len=hypot(sx,sz)/max(.38,sunDir.y)*(motor?1.12:1.43)
    const a=Math.atan2(sx,sz)
    const width=motor?2.34:.82,depth=motor?5.52:cycle?2.28:1.05
    part(parts.shade,0,.027,0,width,1,depth)
    part(parts.shade,sin(a)*len*.38,.023,cos(a)*len*.38,
      motor?2.5:1.07,1,motor?depth:len+.92,0,motor?0:a)
  }
  function update(dt,camera,enclosed=false,visible) {
    if(!group.visible&&!enclosed)return
    dt=Number.isFinite(dt)?min(.2,max(0,dt)):0
    clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    frustum.setFromProjectionMatrix(clip)
    begin()
    for(const a of members) {
      const {course,type}=a
      const car=type==='car',cart=type==='cart',bike=type==='bike',motor=car||cart
      const {bend}=course.coords[Math.floor(a.d*course.rate)]
      const step=dt*a.speed*max(motor?.32:.68,1-bend*(motor?3.6:1.35))
      a.d=(a.d+step*unit)%course.length
      a.travel=(a.travel??0)+step
      a.phase+=step/(bike?3.53:(type==='run'?2.08:1.324)*a.height)
      if(enclosed)continue
      const progress=a.d*course.rate,i=Math.floor(progress),f=progress-i
      const p=course.coords[i],q=course.coords[i+1]
      const u=p.u+f*(q.u-p.u),w=p.v+f*(q.v-p.v)
      const x=p.x+f*(q.x-p.x)+w*a.lane,z=p.z+f*(q.z-p.z)-u*a.lane
      center.set(x,.52,z)
      const d=center.distanceToSquared(camera.position)
      if(d>(motor?340:240)**2)continue
      // Reject off-screen traffic before querying every walkable surface.
      bounds.radius=12
      if(!frustum.intersectsSphere(bounds))continue
      center.y=(world.height(x,z)+(type==='run'?.035:0))*unit
      bounds.radius=motor?2.4:1.25
      if(!frustum.intersectsSphere(bounds))continue
      if(visible&&!visible(bounds,2))continue
      const yaw=Math.atan2(u,w)
      facing.setFromAxisAngle(up,yaw)
      const size=(motor?1:a.height)*unit
      root.compose(center,facing,scale.setScalar(size))
      if(cart&&d>91**2)part(parts.farCart,0,0,0)
      else if(cart){
        part(parts.cart,0,0,0)
        part(parts.display,0,1.839,2.06,1,1,1,-.365)
      }else if(car)part(parts.cars[a.index%4],0,0,0)
      else if(bike&&d>57**2)part(parts.farRider,0,0,0)
      else if(d>57**2 && type!=='run'){
        part(parts.far,0,.018*sin(a.phase*tau*2),0,1,1,1,0,0,0,looks[a.index][0])
      }else if(d>95**2 && type==='run'){
        part(parts.far,0,.052*sin(a.phase*tau*2),0,1,1,1,.09,0,0,looks[runners[a.index%4]][0])
      }else human(a,bike)
      groundShadow(yaw,type)
    }
    end()
  }
  return {group,update}
}
