import {walkX,lawnX,walkYaw,longWalks} from './promenade.js'
import {edges,sportsAnnex} from './edges.js'
import {buildSouth} from './south.js'
import {zhixingZ,mainRoad,contextRoads} from './plan.js'
import * as T from 'three'
import {buildGate,buildTrains,buildMonument,buildBell} from './heritage.js'
import {buildLibrary} from './library.js'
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
const axis=x=>-62-.10*x, A=Math.atan(.10)
export const buildings=[
 [352,-39],[293,-23],[210,-18],[125,-13],[97,-147],[195,-148],[278,-144],[351,-145],[-145,17],[-83,-86]
]
export const gates=[[514,-113],[445,-141],[380,-100],[-243,-38]]
export function campus(scene,world,tex,replaceTree){
  const trees=forest(scene,world,tex,replaceTree),plant=trees.plant
  function model(func,x,z,r,name,n){
    const k=world.kit(x,z,r,name)
    func(k,n)
    k.finish()
  }
  model(buildLibrary,0,0,0,'图书馆')
  model(buildGate,...gates[0],PI/2,'南门')
  model(buildTrains,...gates[1],0,'机车博物园')
  model(buildMonument,...gates[2],PI/2,'竢实扬华碑')
  model(buildBell,...gates[3],0,'唐山钟')
  buildings.forEach(([x,z],n)=>model(buildTeaching,x,z,n<=3||n===8?PI:0,n+' 教',n))
  buildSports(world)
  sportsAnnex(world)
  buildDistricts(world,trees)
  buildSouth(world,trees)
  north(world,trees)
  bridge(world,259,44,44,3)
  bridge(world,-206,71.5,27,1,false)
  bridge(world,184,49,36,1,false)
  bridge(world,334,62,43,1,false)
  bridge(world,259,337,19,1,false)
  const pave=surface(new T.Color(1.65,1.99,2.27),tex.pave)
  const road=surface(new T.Color(1.24,1.28,1.34),tex.road)
  const tiles=canvasMap(1024,1024,c=>{
    for(let i=0;i<8;i++)for(let j=0;j<8;j++){
      const v=167+Math.floor(random()*22)
      c.fillStyle='rgb('+[v+3,v,v-6].join(',')+')'
      c.fillRect(i*128,j*128,128,128)
      c.strokeStyle='#87847c'
      c.strokeRect(i*128,j*128,127,127)
    }
    const id=c.getImageData(0,0,1024,1024)
    for(let i=0;i<id.data.length;i+=4){
      const noise=random()*21-10
      for(let j=0;j<3;j++)id.data[i+j]+=noise
    }
    c.putImageData(id,0,0)
  })
  tiles.wrapS=tiles.wrapT=T.RepeatWrapping
  tiles.anisotropy=8
  const stone=surface(0xffffff,tiles)
  const k=world.kit(0,0,0,'道路与绿化')
  const {box,cylinder,block}=k
  function pad(x,z,w,d,m=pave,r=0,y=-.013){
    const g=new T.PlaneGeometry(w,d)
    const a=g.attributes.uv
    for(let i=0;i<a.count;i++) a.setXY(i,a.getX(i)*w/6,a.getY(i)*d/6)
    g.rotateX(-PI/2)
    const o=new T.Mesh(g,m)
    o.position.set(x,y,z);o.rotation.y=r
    k.group.add(o)
  }
  function roadLine(points,width,m=pave,y=-.013){
    for(let i=1;i<points.length;i++){
      const [x,z]=points[i-1],[X,Z]=points[i],len=Math.hypot(X-x,Z-z)
      pad((x+X)/2,(z+Z)/2,len+Math.min(1,width*.15),width,m,Math.atan2(z-Z,X-x),y+.004*(i%2))
    }
  }
  function light(x,z){
    const steel='#3f4544'
    cylinder(x,2.15,z,.073,.112,4.3,steel,8)
    cylinder(x,.25,z,.175,.19,.5,steel,8)
    cylinder(x,4.91,z,.184,.184,1.29,'#fff6d6',10)
    for(const y of [4.35,5.52]) cylinder(x,y,z,.206,.206,.13,steel,10)
    block(x,z,.19,.19)
  }
  function bench(x,z,r=0){
    for(const j of [-1,1]){
      const X=x+Math.cos(r)*j*.83,Z=z-Math.sin(r)*j*.83
      box(X,.21,Z,.16,.42,.49,'#41484b',r)
    }
    for(let j=-2;j<=2;j++)
      box(x+.104*j*Math.sin(r),.465,z+.104*j*Math.cos(r),2.18,.082,.093,'#ab6942',r)
    block(x,z,2.21,.53,r)
  }
  // The two campus axes meet at the broad flight of library stairs.
  roadLine([[-251,axis(-251)],[385,axis(385)]],21,stone,-.022)
  roadLine([[385,axis(385)],[514,-113],[554,-113]],15,road,-.018)
  roadLine(mainRoad,9,road,-.022)
  // The central lawn is uninterrupted. Access and shade run down its two flanks.
  for(const path of longWalks){
    const {side,start,end}=path
    const point=(z,offset=0)=>[walkX(side,z)+side*offset,z]
    roadLine([point(start+4),point(end-3)],6.9,stone,-.017)
    roadLine([point(start+3,4.8),point(end-9,4.8)],4.1,pave,-.022)
    roadLine([[side<0?-15:73,-153],point(-153,2.8)],4,pave,-.014)
    for(let j=0;j<12;j++){
      const z=-83-j*10.7
      if(Math.abs(z+117)<6||Math.abs(z+153)<4)continue
      light(...point(z,2.88))
      if(j%3===1)bench(...point(z+2.91,2.91),walkYaw+PI/2)
    }
  }
  roadLine([[3,-124],[47,-116]],4.2,stone,-.011)
  pad(42,-210,45,11,stone,walkYaw,-.013)
  // Flagstaff and pale granite platform at the end of the green.
  for(let i=0;i<4;i++)box(40.64,.105+.205*i,-199.11,7.3-i*.45,.21,4.8-i*.44,'#e5dbcb',walkYaw)
  block(40.64,-199.11,7.3,4.8,walkYaw)
  cylinder(40.64,10.25,-199.11,.064,.109,19.08,'#bcc3c4')
  cylinder(40.64,19.85,-199.11,.096,.11,.19,'#c0a366')
  for(let j=-4;j<=4;j++){
    const x=40.64+j*1.32,z=-212.9+j*.26
    pad(x,z,.83,4.7,stone,walkYaw,-.003)
  }
  roadLine([[-10,-222],[-10,-108],[-21,-63]],7,road,-.021)
  // Batch just the two entrance pads separately from the rest of the mall.
  const plazaStone=stone.clone()
  plazaStone.name='馆前广场铺装'
  roadLine([[0,-54],[0,-8]],52,plazaStone,-.014)
  pad(0,-58,96,43,plazaStone,0,-.008)
  for(const x of [-32,32]){
    for(let j=0;j<5;j++){
      const z=-38-j*6
      if(Math.abs(axis(x)-z)<8)continue
      box(x,.105,z,6.7,.26,5.62,'#888776')
      box(x,.273,z,6.35,.12,5.28,'#547342')
      for(const t of [-1,1])for(let i=-2;i<=2;i++){
        plant(x+i*1.28,z+t*1.91,1.54,0,true)
        const cap=cylinder(x+i*1.29,.47,z+t*2.19,.54,.48,.58,i%2?'#698037':'#b36f47',6)
        cap.rotation.y=i
      }
    }
  }
  pad(0,-12,132,26,pave,0,-.019)
  for(let i=-3;i<=3;i++){
    box(i*6,-.005,-61,.18,.017,38,'#918b78')
    box(0,-.005,-59+i*5,40,.017,.14,'#918b78')
  }
  pad(442,-126,90,9,pave,0,-.007)
  pad(445,-141,49,13.2,pave,0,-.006)
  pad(445,-132,16,7,stone,0,-.005)
  for(const x of [417,473]) for(const z of [-137,-142,-147]){
    plant(x,z,8,3)
    plant(x,z+2,1.2,0,true)
  }
  pad(515,-113,40,28,road,0,-.004)
  pad(380,-100,30,41,stone,0,-.006)
  pad(-243,-38,23,23,stone,0,-.009)
  for(let s of [-1,1]){
    box(459,-.004,-107.6+s*.12,106,.018,.088,'#e8b05d',.1)
    for(let i=0;i<5;i++){
      box(516.6+i*.88,.014,-113+s*4,.54,.019,4.7,'#e6e1c9')
    }
    for(let i=0;i<7;i++){
      const x=408+i*15
      light(x,axis(x)+s*7.86)
      if(s===1)plant(x+4,axis(x)+s*12.5,9+random()*2,i%2?0:3)
    }
    for(let i=0;i<12;i++){
      const x=510+random()*7
      plant(x,-113+s*(14+random()*36),10+random()*5,i%3?0:2)
      plant(x-1,-113+s*(14+random()*34),2.7,0,true)
    }
    for(let i=0;i<13;i++){
      if(i===6)continue
      const z=-205+i*9.82
      const h=10+random()*3,type=i%3?2:3
      if(s===-1&&z> -152||Math.abs(z+153)<5)continue
      plant(walkX(s,z)+s*8.1,z,h,type)
    }
  }
  for(const x of [70,158,170,251,330,-117,-195]){
    const end=x< -120?54:Math.abs(x)<80?-8:26
    roadLine([[x,x<0?-119:zhixingZ(x)],[x,end]],6,pave,-.027)
  }
  for(const [n,[x,z]] of buildings.entries()){
    const dir=n<=3||n===8?-1:1
    const end=axis(x)
    const face=z+dir*[20,43,43,38,48,40,27,20,29,36][n]
    roadLine([[x,end],[x,face-dir*3]],18,stone,-.016)
    pad(x,face+dir*2,42,10,pave,0,-.007)
    for(const s of [-1,1]){
      light(x+s*8,face+dir*4)
      plant(x+s*16,face+dir*4,10,3)
      bench(x+s*12,face+dir*5)
    }
  }
  // Tree alignment follows the campus pedestrian mall. Clear the approaches to the entrances.
  for(let x=-227;x<375;x+=8.6){
    if(Math.abs(x)<39 || buildings.some(([u])=>Math.abs(u-x)<8))continue
    for(const s of [-1,1]){
      const z=axis(x)+s*7
      if(x< -220)continue
      if(world.blocked(x,z))continue
      box(x,.052,z,3.4,.14,3.4,'#bcb8a7',A)
      box(x,.13,z,3,.035,3,'#5b762b',A)
      plant(x,z,10+random()*4,random()<.64?2:0)
      if(random()<.47)light(x+3,axis(x+3)+s*6.5)
      else bench(x+3.8,z-.34,A)
    }
  }
  for(const x of [-24,24])for(const z of [-49,-40,-29]){
    // Local cherry trees use their own geometry in spring.js.
    light(x+Math.sign(x)*3,z)
  }
  // Promenade and the crossings between teaching and residential districts.
  const walk=[[-363,88],[-342,104],[-291,111],[-231,91],[-184,89],[-110,90],[-37,91],[5,84],[39,73],[86,65],[142,70],[201,69],[269,66],[312,72],[353,95]]
  roadLine(walk,4.5,pave,-.019)
  roadLine([[350,21],[350,30],[334,37],[334,41]],5,stone,-.008)
  roadLine([[334,83],[334,104]],6,stone,-.008)
  roadLine([[259,317],[259,352]],7,pave,-.012)
  roadLine([[409,195],[430,214],[463,214]],6,stone,-.012)
  roadLine([[384,134],[371,147],[390,162]],5,pave,-.016)
  for(const [x,z,w,d] of [[431,214,58,8],[379,148,33,28],[444,149,32,16],[516,146,38,13],[430,175,8,33]]){
    k.floor((u,v)=>Math.abs(x-u)<w/2&&Math.abs(z-v)<d/2&&wet(u,v)?.02:null)
  }
  roadLine([[-375,116],[-141,108],[140,106],[369,102]],10,road,-.026)
  for(const x of [259,202,184,-220,-206,0,137]){
    roadLine([[x,x===259?65:x===184?66:x===-206?85:96],[x,124]],x===259?27:7,stone,-.013)
  }
  for(const x of [259,184,-206]){
    roadLine([[x,x===259?24:x===184?32:59],[x,x===-206?-37:axis(x)]],x===259?25:7,stone,-.01)
  }
  roadLine([[137,102],[137,333]],10,road,-.024)
  roadLine([[-140,110],[-140,322]],8,road,-.024)
  roadLine([[-370,325],[420,325],[566,324]],11,road,-.022)
  roadLine([[407,325],[412,260],[416,203],[405,145],[355,101]],7,road,-.024)
  roadLine([[411,178],[444,149],[568,145],[575,201],[568,314]],7,road,-.022)
  roadLine([[427,203],[430,163],[565,164],[566,287],[524,313],[426,253],[427,203]],4,pave,-.014)
  roadLine([[-692,352],[552,352]],15,road,-.026)
  roadLine([[137,304],[128,315],[114,318],[111,354]],11,road,-.019)
  roadLine([[80,341],[151,341]],6,road,-.027)
  for(let j=0;j<49;j++){
    const x=417+j*3
    if(x<470 || x>540)plant(x,317,10+j%4,3)
    if(x<563)plant(x,153,8+j%3,j%5?0:2)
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
      if([259,184,-206,137].some(a=>Math.abs(px-a)<(a===259?14:5)||Math.abs(px-334)<6))continue
      if(i%24===0){bench(px,pz-2.1,-Math.atan2(Z-z,X-x));light(px+1.9,pz-2.1)}
      plant(px,pz+4.5,9+random()*5,random()<.27?2:0)
      if(Math.abs(px)>20 && random()<.6) plant(px+2,pz-5.5,8+random()*3,1)
      for(let m=0;m<3;m++) plant(px+m*2.3,pz+3.4,1.1+random()*.85,0,true)
    }
  }
  for(let i=0;i<lakeLine.length;i+=2){
    const p=lakeLine[i],x=p.x,z=p.z
    if((Math.abs(x)<68&&z<28)||Math.abs(x)<15||Math.abs(x-259)<16||Math.abs(x-184)<6||Math.abs(x+206)<5||Math.abs(x-334)<5)continue
    const dir=lakeLine[(i+1)%lakeLine.length].clone().sub(p).normalize()
    const dx=dir.z,dz=-dir.x
    if(i%4===0 && random()<.68)plant(x+dx*4,z+dz*4,7.7+random()*4,i%8?0:1)
    for(let j=0;j<3;j++) {
      const side=1.2+random()*1.2
      if(random()<.67)plant(x+dx*side+dir.x*j*1.6,z+dz*side+dir.z*j*1.6,1.25+random()*1.8,0,true)
    }
    if(random()<.52){
      const rock=cylinder(x,-.27,z,.3+random()*.55,.9,.59+random()*.34,'#8a826d',6)
      rock.rotation.z=random()*.48;rock.rotation.x=random()*.29
    }
  }
  for(let x=-335;x<480;x+=6){
    for(const z of [zhixingZ(x)+8,115]){
      if(x>370&&z<0||x< -138&&z<0)continue
      if(Math.abs(x-47)<14||Math.abs(x-259)<16||Math.abs(x-137)<7||Math.abs(x+140)<6||Math.abs(x-184)<5||Math.abs(x+206)<5||Math.abs(x-334)<5)continue
      const v=z+random()*2,h=11+random()*6,type=random()>.85?2:3
      if(z<0&&x>13&&x<68)continue
      plant(x,v,h,type)
    }
  }
  for(const [x,z] of [[-240,-155],[490,-64],[451,-32],[-318,-73],[-376,156],[515,-172],[-222,11],[-87,-18],[79,-43],[31,-105],[325,-9],[154,-78],[416,-167],[-161,-130]]){
    for(let j=0;j<70;j++){
      const px=x+(random()-.5)*64,pz=z+(random()-.5)*63
      if([490,451,515,416].includes(x)||px>310&&pz> -25||(px< -220&&pz> -53&&pz< -24)||Math.abs(axis(px)-pz)<11 || (px>-70&&px<70&&pz>-78&&pz<42)||Math.abs(px-412)<7||Math.abs(pz-zhixingZ(px))<7||Math.abs(pz-106)<7||Math.abs(px-445)<41&&Math.abs(pz+141)<13)continue
      const h=6+random()*10,type=[0,0,3,0,2][Math.floor(random()*5)]
      if(pz< -73&&pz> -215&&Math.abs(px-lawnX(pz))<25)continue
      plant(px,pz,h,type)
    }
  }
  for(let i=0;i<4;i++) {
    const x=i<2?70:-70
    plant(x+(i%2)*3,15,12+i,0)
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
    plant(-243+Math.cos(a)*10,-38+Math.sin(a)*10,1.47,0,true)
  }
  for(let i=0;i<18;i++){
    plant(-89+random()*17,random()*6+9,9+random()*6,i%4?0:2)
    plant(77+random()*12,random()*9+8,8+random()*6,i%2?3:0)
  }
  // Secondary paths connect the lawns and bring the roadway up to both gates.
  roadLine([[554,-113],[558,-60],[556,-210]],12,road,-.024)
  roadLine([[524,-113],[560,-113]],15,road,-.022)
  roadLine([[46,-487],[86,-479],[387,-425]],15,road,-.026)
  roadLine([[90,-452],[95,-478]],36,stone,-.019)
  roadLine([[-244,-38],[-285,-34],[-346,-44],[-394,-64]],6,pave,-.024)
  roadLine([[-187,-222],[-135,-223],[-119,-197],[-129,-126]],6,pave,-.028)
  roadLine([[-119,-197],[-121,-167],[-131,-127],[-169,-93],[-207,-48]],7,road,-.023)
  roadLine([[-119,-199],[-99,-219],[-70,-220],[-9,-220]],7,road,-.024)
  roadLine([[-110,-123],[-89,-127],[-42,-126],[-19,-110]],4,pave,-.025)
  roadLine([[-137,-84],[-121,-63],[-122,-29]],4,pave,-.024)
  for(const line of contextRoads)roadLine(line,9,road,-.025)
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
  for(const [x,z] of [[-106,25],[-88,34],[88,30],[124,29],[130,25],[-74,20],[71,17],[76,19],[-73,19]]){
    for(let j=0;j<6;j++)plant(x+random()*7-3,z+random()*5,1.7+random()*2,0,true)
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
  waterside(world,trees)
  edges(world,trees,{roadLine,stone,pave,light,bench})
  k.finish()
  details(world)
  indoorDetails(world)
  skyline(world)
  return trees.finish()
}

function bridge(world,x,z,len,lanes,red=true){
  const k=world.kit(x,z,0,red?'虹桥':'湖桥')
  const {box,block,cylinder}=k
  const steel='#9ca7a9',paint='#af292b',curb='#afa794'
  for(let m=0;m<lanes;m++){
    const dx=(m-(lanes-1)/2)*9
    box(dx,-.235,0,7.84,.53,len,'#c4c0b6')
    for(let j=1;j<len;j++)box(dx,.034,j-len/2,7.64,.009,.022,'#847f73')
    for(const s of [-1,1]){
      const xx=dx+s*3.74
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
  k.floor((X,Z)=>Math.abs(Z)<len/2+.3 && Math.abs(X-Math.round(X/9)*9)<3.83 && Math.abs(X)<lanes*4.5?.04:null)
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
