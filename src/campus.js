import {walkX,lawnX,walkYaw,longWalks,flagX,flagZ} from './promenade.js'
import {edges,sportsAnnex} from './edges.js'
import {buildSouth} from './south.js'
import {zhixingZ,zhixing,westRoad,stadiumRoad,southFootbridge} from './plan.js'
import {teachingSites} from './teaching-sites.js'
import {groundMaterials,groundTools,band,pavingClearance} from './ground.js'
import {streetNetwork} from './streets.js'
import {joinPaving} from './paving.js'
import {gateSite,trainSite,monumentSite,bellSite,bridgeSite} from './survey.js'
import * as T from 'three'
import {buildGate,buildTrains,buildMonument,buildBell} from './heritage.js'
import {buildLibrary} from './library.js'
import {promenade,lakeRoad,reservedGround,mallZ as axis} from './library/site.js'
import {libraryPoint,libraryYaw,libraryScale} from './library/placement.js'
import {libraryGrounds} from './library/grounds.js'
import {buildTeaching} from './teaching.js'
import {buildDistricts} from './districts.js'
import {buildSports} from './sports.js'
import {rng, surface, canvasMap} from './kit.js'
import {details,indoorDetails} from './details.js'
import {north} from './north.js'
import {waterside} from './waterside.js'
import {forest,lakeLine,wet} from './nature.js'
const PI=Math.PI
const random=rng(3056)
const A=Math.atan(.104)
export const buildings=teachingSites.map(([x,z])=>[x,z])
export const gates=[gateSite.point(514,-113),trainSite.point(445,-141),monumentSite.point(380,-100),bellSite.point(-243,-38)]
function footprint(outline){
  const bounds=new T.Box2().setFromPoints(outline.map(([x,z])=>new T.Vector2(x,z))),p=new T.Vector2()
  return (x,z)=>{
    if(!bounds.containsPoint(p.set(x,z)))return false
    let inside=false
    for(let i=0,j=outline.length-1;i<outline.length;j=i++){
      const [a,b]=outline[i],[u,v]=outline[j]
      if((b>z)!==(v>z)&&x<a+(u-a)*(z-b)/(v-b))inside=!inside
    }
    return inside
  }
}
export function campus(scene,world,tex,replaceTree){
  const materials=groundMaterials(tex)
  world.setGround(materials.district)
  const trees=forest(scene,world,tex,replaceTree)
  function plant(x,z,...args){if(!reservedGround(x,z))trees.plant(x,z,...args)}
  function model(func,x,z,r,name,n,scale=1){
    const k=world.kit(x,z,r,name,scale)
    func(k,n)
    k.finish()
  }
  const library=world.kit(...libraryPoint(0,0),libraryYaw,'图书馆',libraryScale)
  buildLibrary(library)
  library.finish()
  model(buildGate,...gates[0],PI/2+gateSite.yaw,'南门',undefined,gateSite.scale)
  model(buildTrains,...gates[1],trainSite.yaw,'机车博物园')
  model(buildMonument,...gates[2],PI/2+monumentSite.yaw,'竢实扬华碑')
  model(buildBell,...gates[3],0,'唐山钟')
  teachingSites.forEach(([x,z,yaw],n)=>model(buildTeaching,x,z,yaw,n+' 教',n))
  buildSports(world)
  sportsAnnex(world)
  buildDistricts(world,trees)
  buildSouth(world,trees)
  north(world,trees)
  bridge(world,...bridgeSite.point(259,44),26,3,true,bridgeSite.yaw)
  bridge(world,-149,71,26,1,false,.08)
  bridge(world,177,51,22,1,false,.11)
  bridge(world,328.9,59.7,13,1,false,.155,4.1)
  canalBridge(world)
  const k=world.kit(0,0,0,'道路与绿化')
  const {box,cylinder,block}=k
  const ground=groundTools(k,materials)
  const {pad,roadLine,pave,road,stone}=ground
  const lights=[],benches=[]
  function light(x,z){lights.push([x,z])}
  function bench(x,z,r=0){benches.push([x,z,r])}
  function buildLight(x,z){
    const steel='#3f4544'
    cylinder(x,2.15,z,.073,.112,4.3,steel,8)
    cylinder(x,.25,z,.175,.19,.5,steel,8)
    cylinder(x,4.91,z,.184,.184,1.29,'#fff6d6',10)
    for(const y of [4.35,5.52]) cylinder(x,y,z,.206,.206,.13,steel,10)
    block(x,z,.19,.19)
  }
  function buildBench(x,z,r){
    for(const j of [-1,1]){
      const X=x+Math.cos(r)*j*.83,Z=z-Math.sin(r)*j*.83
      box(X,.21,Z,.16,.42,.49,'#41484b',r)
    }
    for(let j=-2;j<=2;j++)
      box(x+.104*j*Math.sin(r),.465,z+.104*j*Math.cos(r),2.18,.082,.093,'#ab6942',r)
    block(x,z,2.21,.53,r)
  }
  streetNetwork(ground)
  // The central lawn is uninterrupted. Access and shade run down its two flanks.
  for(const path of longWalks){
    const {side,start,end}=path
    const point=(z,offset=0)=>[walkX(side,z)+side*offset,z]
    roadLine([point(start+12),point(end-3)],5.4,stone,-.017)
    roadLine([point(start+8,4.8),point(end-6,4.8)],3.2,pave,-.022)
    if(side>0)roadLine([[74,-152],point(-159,2.8)],4,pave,-.014)
    for(let j=0;j<12;j++){
      const z=-83-j*10.7
      if(Math.abs(z+117)<6||Math.abs(z+153)<4)continue
      light(...point(z,2.88))
      if(j%3===1)bench(...point(z+2.91,2.91),walkYaw+PI/2)
    }
  }
  roadLine([[-4,-126],[39,-117.1]],11,stone,-.011)
  pad(36,-215,30,6.2,stone,walkYaw,-.013)
  pad(lawnX(-171),-171,26.8,81,ground.lawn,walkYaw,-.027)
  // Flagstaff and pale granite platform at the end of the green.
  for(let i=0;i<4;i++)box(flagX,.105+.205*i,flagZ,5.3-i*.45,.21,3.8-i*.44,'#e5dbcb',walkYaw)
  block(flagX,flagZ,5.3,3.8,walkYaw)
  cylinder(flagX,10.25,flagZ,.064,.109,19.08,'#bcc3c4')
  cylinder(flagX,19.85,flagZ,.096,.11,.19,'#c0a366')
  // A clear point between the handrails can still be on a stair tread.
  libraryGrounds(k,{road,stone,pave,light,bench,plant(x,z,...args){
    if(world.height(x,z)<=0)trees.plant(x,z,...args)
  }})
  for(let s of [-1,1]){
    for(let i=0;i<7;i++){
      const x=408+i*13.5,z=-97.5-(x-411)*.072
      light(x,z+s*7.86)
      plant(x+4,z+s*(i===6?8.84:6.25),9+random()*2,i%2?0:3)
    }
    for(let i=0;i<12;i++){
      const x=496+random()*7
      plant(x,-104+s*(14+random()*36),10+random()*5,i%3?0:2)
      plant(x-1,-104+s*(14+random()*34),2.7,0,true)
    }
    for(let i=0;i<13;i++){
      if(i===6)continue
      const z=-205+i*9.82
      const h=10+random()*3,type=i%3?2:3
      if(s===-1&&z> -152||Math.abs(z+153)<5)continue
      plant(walkX(s,z)+s*8.1,z,h,type)
    }
  }
  // Tree alignment follows the campus pedestrian mall. Clear the approaches to the entrances.
  for(let x=-215;x<375;x+=8.6){
    if(Math.abs(x)<62 || Math.abs(x-85)<12 || Math.abs(x-154.5)<6 || Math.abs(x-250)<16 || Math.abs(x-340)<14 || Math.abs(x+137)<10 || buildings.some(([u])=>Math.abs(u-x)<12))continue
    for(const s of [-1,1]){
      const z=axis(x)+s*8.9
      if([-66,138,370].some(u=>Math.abs(x-u)<4))continue
      if(world.blocked(x,z))continue
      box(x,.052,z,3.4,.14,3.4,'#bcb8a7',A)
      box(x,.13,z,3,.035,3,'#5b762b',A)
      trees.plant(x,z,10+random()*4,random()<.64?2:0)
      if(random()<.47)light(x+3,axis(x+3)+s*9)
      else bench(x+3.8,z-.34,A)
    }
  }
  for(const x of [-27,27])for(const z of [-40,-29])light(...libraryPoint(x,z))
  // Promenade and the crossings between teaching and residential districts.
  const walk=promenade
  roadLine([[431,303],[451,306],[472,309],[491,314],[510,318],[549,320],[565,318],[578,312]],3.4,pave,-.016)
  roadLine([[432,269],[451,269],[461,275],[485,290],[507,305],[518,319]],3.8,pave,-.015)
  // Use the visible deck outline for navigation even on oblique crossings.
  const decks=[]
  const onDeck=(x,z)=>decks.some(inside=>inside(x,z))
  function deck(path,overhang=1.7){
    const outline=band(path,w=>w/2+overhang,w=>-w/2-overhang)
    const shape=new T.Shape(outline.map(([x,z])=>new T.Vector2(x,-z)))
    const body=new T.ExtrudeGeometry(shape,{depth:.56,bevelEnabled:false}).rotateX(-PI/2)
    const mesh=new T.Mesh(body,k.mat('#999389'))
    mesh.position.y=-.595;k.group.add(mesh)
    const inside=footprint(outline)
    decks.push(inside)
    k.floor((x,z)=>inside(x,z)&&wet(x,z)?.01:null)
  }
  deck([[-143.3,-127.6,8.2],[-137.8,-138,8.2],[-132.7,-150,8.2],[-129.1,-160,8.1]],2.1)
  deck(zhixing.filter(([x])=>x>=-48&&x<=14.9),3.5)
  deck(lakeRoad.filter(([x])=>x>=-202&&x<=-177))
  deck(lakeRoad.filter(([x])=>x>=333))
  deck(westRoad.slice(-3))
  deck(stadiumRoad.filter(([,z])=>z>=138&&z<=172))
  deck(stadiumRoad.filter(([,z])=>z>=191&&z<=214))
  for(const [x,z,width,depth] of [[368.9,144,3.5,25],[425.4,154.9,2.6,13.4],[416.2,313.8,19.8,2.3],[517.6,74,13.2,2.3]]){
    const side=width>depth
    const path=[-1,1].map(s=>[x+(side?s*width/2:0),z+(side?0:s*depth/2),Math.min(width,depth)])
    deck(path,.24)
    roadLine(path,Math.min(width,depth),stone,.01)
    for(const s of [-1,1]){
      const a=x+(side?0:width*s/2),b=z+(side?depth*s/2:0)
      box(a,.63,b,side?width:.1,.085,side?.1:depth,'#7f817e')
      block(a,b,side?width:.1,side?.1:depth)
      for(let j=0;j<=12;j++)box(a+(side?width:0)*(j/12-.5),.31,b+(side?0:depth)*(j/12-.5),.08,.63,.08,'#83827d')
    }
  }
  for(let j=0;j<49;j++){
    const x=417+j*3
    if(x<470 || x>540)plant(x,317,10+j%4,3)
    if(x<563)plant(x,x>469?145+(x-477)*.043:153,8+j%3,j%5?0:2)
  }
  for(let j=0;j<30;j++){
    const x=590+j%2*4
    plant(x,110+j*7,11+j%5,3)
    plant(420,129+j*6,8+j%4,0)
  }
  for(let j=0;j<walk.length-1;j++){
    const [x,z]=walk[j],[X,Z]=walk[j+1]
    for(let i=0;i<X-x;i+=8){
      const u=i/(X-x), px=x+i,pz=z+(Z-z)*u
      if([259,177,-149,120,332].some(a=>Math.abs(px-a)<(a===259?17:6)))continue
      if(i%24===0){bench(px,pz-2.1,-Math.atan2(Z-z,X-x));light(px+1.9,pz-2.1)}
      plant(px,pz+4.5,9+random()*5,random()<.27?2:0)
      if(Math.abs(px)>20 && random()<.6){
        const h=8+random()*3
        if(Math.abs(px+2-259)>17)plant(px+2,pz-5.5,h,1)
      }
      for(let m=0;m<3;m++) plant(px+m*2.3,pz+3.4,1.1+random()*.85,0,true)
    }
  }
  for(let i=0;i<lakeLine.length;i+=2){
    const p=lakeLine[i],x=p.x,z=p.z
    if((x>-79&&x<61&&z<29)||Math.abs(x)<15||Math.abs(x-259)<17||Math.abs(x-177)<6||Math.abs(x+149)<6||Math.abs(x-329)<5)continue
    const dir=lakeLine[(i+1)%lakeLine.length].clone().sub(p).normalize()
    const dx=dir.z,dz=-dir.x
    if(i%4===0 && random()<.68)plant(x+dx*4,z+dz*4,7.7+random()*4,i%8?0:1)
    for(let j=0;j<3;j++) {
      const side=1.2+random()*1.2
      if(random()<.67)plant(x+dx*side+dir.x*j*1.6,z+dz*side+dir.z*j*1.6,1.25+random()*1.8,0,true)
    }
    if(random()<.52){
      const radius=.3+random()*.55,h=.59+random()*.34,rz=random()*.48,rx=random()*.29
      if(onDeck(x,z))continue
      const rock=cylinder(x,-.27,z,radius,.9,h,'#8a826d',6)
      rock.rotation.z=rz;rock.rotation.x=rx
    }
  }
  for(let x=-137;x<371;x+=6){
    if((x>13&&x<68)||Math.abs(x-259)<16||Math.abs(x-137)<7||Math.abs(x-184)<5||Math.abs(x-334)<5)continue
    plant(x,zhixingZ(x)+8+random()*2,11+random()*6,random()>.85?2:3)
  }
  for(const [x,z] of [[-240,-155],[490,-64],[451,-32],[-318,-73],[-376,156],[515,-172],[-222,11],[-87,-18],[79,-43],[31,-105],[325,-9],[154,-78],[416,-167],[-161,-130]]){
    for(let j=0;j<70;j++){
      const px=x+(random()-.5)*64,pz=z+(random()-.5)*63
      if([490,451,515,416].includes(x)||px>310&&pz> -25||(px< -220&&pz> -53&&pz< -24)||Math.abs(axis(px)-pz)<11 || (px>-70&&px<70&&pz>-78&&pz<42)||Math.abs(px-412)<7||Math.abs(pz-zhixingZ(px))<7||Math.abs(pz-106)<7||Math.abs(px-445)<41&&Math.abs(pz+141)<13)continue
      const h=6+random()*10,type=[0,0,3,0,2][Math.floor(random()*5)]
      if(pz< -73&&pz> -215&&Math.abs(px-lawnX(pz))<25)continue
      if(px< -320&&Math.abs(pz-154)<4)continue
      plant(px,pz,h,type)
    }
  }
  // Frame the bell with the ginkgo grove seen in the campus autumn walk.
  for(let i=0;i<6;i++){
    for(let j=0;j<13;j++){
      const x=-298+j*6+random()*3,z=-81+i*6+random()*3
      plant(x,z,10+random()*8,(i+j)%4===0?2:0)
    }
  }
  for(let i=0;i<6;i++){
    plant(-258,-43+i*5,13+i%3,i%2?2:3)
    plant(-254,-43+i*4,2.3,0,true)
    plant(-236-i*3,-50,2.5,0,true)
  }
  for(let i=0;i<30;i++){
    const a=i*PI/15
    if(Math.abs(Math.sin(2*a))<.42)continue
    plant(-249+Math.cos(a)*10,-25+Math.sin(a)*10,1.47,0,true)
  }
  for(let i=0;i<18;i++){
    plant(-89+random()*17,random()*6+9,9+random()*6,i%4?0:2)
  }
  for(let i=0;i<350;i++){
    const x=random()*1010-440,z=random()*810-495
    if(z< -246 && x< -146 || z< -275 && x>506 || z> -213 && x< -277 && z< -98 || x>412&&z>90&&z<141){
      for(let j=0;j<7;j++)plant(x+random()*25,z+random()*22,7+random()*12,j>4?3:0)
    }
  }
  for(let i=0;i<160;i++){
    const x=random()*230-117,z=random()*156+132
    if(x>64&&z>147&&z<205||x>45&&x<60||z>177&&z<190||Math.abs(x)<7||x< -90&&z>224||x>55&&z>202||
       x> -102&&x<42&&z>168&&z<277||x> -35&&x<1&&z<243||x>23&&x<39&&z<155)continue
    plant(x,z,6+random()*6,i%6?0:2)
  }
  for(let i=0;i<310;i++){
    const x=300+random()*195,z=-18+random()*123
    if(x<466||z>89)continue
    plant(x,z,8+random()*11,i%3?0:3)
  }
  for(const [x,z] of [[-106,25],[-88,34],[-74,20],[-73,19]]){
    for(let j=0;j<6;j++){
      const u=x+random()*7-3,v=z+random()*5,h=1.7+random()*2
      plant(u,v,h,0,true)
    }
  }
  for(let i=0;i<130;i++){
    const x=-348+i*6
    if(Math.abs(x-112)<10)continue
    plant(x,336,9+random()*5,i%4?3:0)
    plant(x,-495,10+random()*6,i%2?0:2)
  }
  // An edge of trees along the south side of the spine, away from door axes.
  for(let i=0;i<55;i++){
    const x=51+i*6
    if([97,125,195,210,259,293,351,380].some(u=>Math.abs(x-u)<12))continue
    const z=axis(x)
    for(let s of [-1,1])plant(x,z+14*s,7+random()*5,i%4?0:2)
  }
  waterside(world,trees,onDeck)
  edges(world,{plant},{roadLine,stone,pave,light,bench})
  const onPaving=pavingClearance(scene,k.group)
  for(const [x,z] of lights)if(!onPaving(x,z))buildLight(x,z)
  for(const [x,z,r] of benches){
    if(![-1,0,1].some(t=>onPaving(x+t*Math.cos(r),z-t*Math.sin(r))))buildBench(x,z,r)
  }
  k.finish()
  joinPaving(scene,k.group)
  details(world)
  indoorDetails(world)
  skyline(world)
  return trees.finish(onPaving)
}

function canalBridge(world){
  const k=world.kit(273,320,0,'湖桥'),steel='#909491'
  const path=southFootbridge.map(([x,z])=>[x-273,z-320]),edge=band(path,1.04,-1.04)
  const profile=new T.Shape(edge.map(([x,z])=>new T.Vector2(x,-z)))
  const geo=new T.ExtrudeGeometry(profile,{depth:.34,bevelEnabled:false}).rotateX(-PI/2)
  const slab=new T.Mesh(geo,k.mat('#c4bdb1'));slab.position.y=-.29;k.group.add(slab)
  for(const side of [edge.slice(0,path.length),edge.slice(path.length)])for(let i=1;i<side.length;i++){
    const [x,z]=side[i-1],[a,b]=side[i],len=Math.hypot(a-x,b-z),yaw=Math.atan2(z-b,a-x)
    for(const y of [.18,.7,1.04])k.box((x+a)/2,y,(z+b)/2,len+.036,.063,.077,steel,yaw)
    k.block((x+a)/2,(z+b)/2,len,.095,yaw)
    const n=Math.ceil(len/.96)
    for(let j=0;j<=n;j++)k.box(x+(a-x)*j/n,.56,z+(b-z)*j/n,.052,1.02,.052,steel)
  }
  const inside=footprint(edge)
  k.floor((x,z)=>inside(x,z)?.05:null)
  k.finish()
}

function bridge(world,x,z,len,lanes,red=true,yaw=0,width=7.84){
  const k=world.kit(x,z,yaw,red?'虹桥':'湖桥')
  const {box,block,cylinder}=k
  const steel='#9ca7a9',paint='#af292b',curb='#afa794'
  for(let m=0;m<lanes;m++){
    const dx=(m-(lanes-1)/2)*9
    box(dx,-.235,0,width,.53,len,'#c4c0b6')
    for(let j=1;j<len;j++)box(dx,.034,j-len/2,width-.2,.009,.022,'#847f73')
    for(const s of [-1,1]){
      const xx=dx+s*(width/2-.18)
      box(xx,.102,0,.32,.16,len,curb)
      block(xx,0,.34,len)
      for(const y of [.44,.94,1.12])box(xx,y,0,.096,.09,len,steel)
      for(let j=0;j<=len;j+=1) cylinder(xx,.58,j-len/2,.036,.043,1.04,steel,7)
      if(!red)continue
      let prev
      for(let j=0;j<=42;j++){
        const t=j/42,dz=len*(t-.5),h=4*t*(1-t)
        const p=new T.Vector3(xx+s*(.69-h*1.15),.23+h*4.65,dz)
        if(prev){
          const d=p.clone().sub(prev)
          const a=p.clone().lerp(prev,.5)
          box(a.x,a.y,a.z,.54,.62,d.length()+.04,paint).quaternion.setFromUnitVectors(new T.Vector3(0,0,1),d.normalize())
        }
        if(j%4===1&&j!==1&&j<41){
          const d=new T.Vector3(xx-p.x,.23-p.y,0)
          cylinder(p.x+d.x*.5,p.y+d.y*.5,p.z,.034,.034,d.length(),steel,8).quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize())
        }
        prev=p
      }
    }
  }
  k.floor((X,Z)=>Math.abs(Z)<len/2+.3 && Math.abs(X-Math.round(X/9)*9)<width/2-.09 && Math.abs(X)<lanes*4.5?.04:null)
  k.finish()
}

function skyline(world){
  const windows=canvasMap(128,128,c=>{
    c.fillStyle='#c5bdb2';c.fillRect(0,0,128,128)
    for(let i=0;i<4;i++)for(let j=0;j<4;j++){
      c.fillStyle=random()>.4?'#536372':'#78848a';c.fillRect(32*i+7,32*j+9,19,16)
    }
  })
  windows.wrapS=windows.wrapT=T.RepeatWrapping
  const material=surface('#ecf0f1',windows)
  const r=rng(234)
  for(const [x,z,a,cols,rows] of [[-695,403,.27,4,2],[-371,455,0,6,3],[186,453,0,4,2],[628,478,-.3,4,2],
    [708,-222,1.36,5,2],[-725,-39,-1.21,5,2],[-258,-637,.13,5,2],[390,-569,-.26,5,2]]){
    const k=world.kit(x,z,a,'远景')
    for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
      const u=(i-cols/2)*56+5*r(),v=j*48+6*r(),w=22+r()*17,h=15+r()**2*44
      const b=k.box(u,h/2,v,w,h,11,material)
      b.geometry=b.geometry.clone()
      const uv=b.geometry.attributes.uv
      for(let q=0;q<uv.count;q++)uv.setXY(q,Math.round(w/12)*uv.getX(q),Math.round(h/14)*uv.getY(q))
      k.box(u,h,v,w+.8,.51,11.6,'#939596')
      k.box(u,h+1,v,8,2.1,7,'#959594')
      k.box(u,-.038,v,w+8,.052,19,'#bdbab2')
      k.box(u,-.04,v+14,62,.041,5,'#969891')
    }
    k.finish()
  }
}
