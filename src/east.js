import {facade} from './teaching/buildings.js'
import {localBox} from './kit.js'
import {ribbon,roundPaving,soften} from './ground.js'
import {eastYaw as angle,eastPoint as pos,eastSurface,teachingGround,laboratoriesGround,parkGround,researchGround} from './east-ground.js'

const focus=(u,y,v)=>{
  const [x,z]=pos(u,v)
  return [x,y,z]
}
const flight=(u,y,v,...target)=>[...focus(u,y,v),...focus(...target)]
const walking=(u,v,...target)=>[...pos(u,v),...focus(...target)]

export const eastLabels=[
  ['10号教学楼',-106,-44],['11号教学楼',-60,-43],
  ['K1 抗震工程实验室',-150,-21.5],['K2 机械馆外实验室',-154,-97],
  ['K3 国家轨道交通综合实验楼B栋',-106,-72],['K4 工程训练基地B栋',-105,-105],
  ['K5 工程训练基地A栋',-59,-94],['K6 深水大跨桥实验室',101,-96],
  ['K7 磁技术实验室',134,-42],['K8 综合实验楼',178,-40],
  ['川藏铁路研究中心',182,-87],['环境与生物材料交叉技术创新中心',394,-89],
  ['郫都先进制造科创园',-80,-183],['郫都先进制造科创园',99,-192]
].map(([title,u,v])=>[title,...pos(u,v)])

export const eastSpots=[
  {name:'东区 · 十号教学楼',short:'十教',pin:focus(-106,26,-44),
    view:flight(-134,27,-9,-104,9,-43),walk:walking(-113,-28,-113,5,-37),
    note:'十号教学楼的两翼围出一片小广场。沿着水池边的小路，可以从十一号教学楼的门洞走进内院。'},
  {name:'川藏铁路研究中心',short:'川藏中心',pin:focus(183,60,-86),
    view:flight(211,30,-50,177,22,-87),walk:walking(194,-74,183,12,-80),
    note:'两层裙楼和十二层塔楼由连廊相接。走到相邻的深水大跨桥实验室前，可以看到长跨屋顶。',
    source:['川藏铁路研究中心建设资料','https://jjgh.swjtu.edu.cn/info/1005/4681.htm']},
  {name:'郫都先进制造科创园',short:'科创园',pin:focus(66,25,-185),
    view:flight(15,43,-225,90,8,-173),walk:walking(40,-161,95,7,-161),
    note:'科创园分列东门两侧。这一带按校方规划图和项目效果图模拟，连廊下可以步行，楼顶有多层花园。',
    source:['科创园规划效果图','https://news.swjtu.edu.cn/info/1011/88175.htm']},
  {name:'环境与生物材料交叉技术创新中心',short:'环材中心',pin:focus(395,41,-88),
    view:flight(386,41,1,375,11,-59),walk:walking(377,-29,377,8,-72),
    note:'沿中央步道穿过庭院，尽头是环材中心的入口。建筑依据校方总图和八层、40.5 米的设计资料模拟。',
    source:['环材中心项目概况','https://bidding.swjtu.edu.cn/info/1017/43667.htm']}
]

const pale='#e8e6da', silver='#c3c8c7', bronze='#a17857', dark='#2d4654', slate='#526370'
const siding='#8c999d', blue='#5b8595', lime='#8caa56', foliage='#628441'
const white='#f4f2e9', steel='#819096', roof='#b1b7b6'
const paving='#cbc8bf', lawn='#71874c'

function frame(q){
  // Object ownership is consumed before batching by the architecture exporter.
  // Blank calls end a landscape section that is only used in the viewer.
  let first=0
  let scaleU=1,scaleV=1,yaw=angle,point=pos
  // Rotate about each roof centre in the East Gate survey frame. The same
  // transform positions facade details, entrances and collision volumes.
  function fit(u,v,w,d,x,z,width,depth,tilt=0){
    scaleU=width/w;scaleV=depth/d
    yaw=angle-tilt
    const c=Math.cos(tilt),s=Math.sin(tilt)
    point=(a,b)=>{
      const du=(a-u)*scaleU,dv=(b-v)*scaleV
      return pos(x+c*du-s*dv,z+s*du+c*dv)
    }
  }
  function mark(name){
    const parts=q.group.children
    if(name)for(let i=first;i<parts.length;i++)parts[i].userData.east=name
    first=parts.length
    scaleU=scaleV=1;yaw=angle;point=pos
  }
  const box=(u,y,v,w,h,d,m,r=0)=>{
    const [x,z]=point(u,v)
    return q.box(x,y,z,w*scaleU,h,d*scaleV,m,r+yaw)
  }
  const sign=(t,u,y,v,w,h,color,bg=null,r=0)=>{
    const [x,z]=point(u,v)
    q.sign(t,x,y,z,w*scaleU,h,color,bg,yaw+r)
  }
  const wall=(u,y,v,w,h,d,n,type='glass')=>{
    const [x,z]=point(u,v)
    return facade(q,x,y,z,w*scaleU,h,d*scaleV,n,type,yaw)
  }
  const block=(u,v,w,d,r=0)=>q.block(...point(u,v),w*scaleU,d*scaleV,yaw+r)
  const wing=(u,v,w,d,n,t='cream',accent=silver,rise=4)=>q.wing(...point(u,v),w*scaleU,d*scaleV,n,t,accent,yaw,rise)
  const land=(u,v,w,d,m=paving,y=-.017,role='plaza')=>q.foot(...pos(u,v),w,d,m,y,angle,{role})
  const ground=(points,m,y,surface)=>eastSurface(q,points,m,y,surface,pos)
  const tree=(u,v,h=10,type=0)=>q.tree(...point(u,v),type,h)
  function row(u,v,du,dv,n,h=9,type=0){
    for(let j=0;j<n;j++)tree(u+j*du,v+j*dv,h+(j%4)*.7,type)
  }
  function path(u,v,x,z,w=3,m=paving,y=-.006,role='path',spans=[[u,v,x,z]]){
    // Surveyed slabs may continue under a newer building or the next approach.
    const routes=role==='inlay'?[]:spans.map(([a,b,c,d,use])=>({role,points:[pos(a,b),pos(c,d)],width:w,use}))
    const surface=routes.length>1?{role,routes}:routes[0]??{role}
    return q.foot(...pos((u+x)/2,(v+z)/2),Math.hypot(x-u,z-v)+.15,w,m,y,angle-Math.atan2(z-v,x-u),surface)
  }
  function garden(u,v,w,d,n=2,diagonal=false){
    q.foot(...point(u,v),w*scaleU,d*scaleV,paving,.071,yaw,{role:'kerb'})
    if(diagonal){
      // Round the ends of the planted beds back from the diagonal walk.
      const dx=6.85,dz=10.8,width=1.38,offset=Math.hypot(dx,dz)*width/2
      const a=w/2-.16,b=d/2-.16
      for(const k of [-1,1])ground(roundPaving([[u+k*a,v+k*b],[u+k*a,v+k*(offset-a*dz)/dx],
        [u+k*(offset-b*dx)/dz,v+k*b]],2.8),lawn,.056,{role:'green'})
      path(u-dx,v+dz,u+dx,v-dz,width,paving,.109)
    }else q.foot(...point(u,v),(w-.32)*scaleU,(d-.32)*scaleV,lawn,.106,yaw,{role:'green'})
    for(let i=0;i<n;i++)tree(u+w*((i+.5)/n-.5),v+d*(i%2?.21:-.21),7+i%4,i%2?0:2)
  }
  // Sign and glazed screen attached to the elevation. The side entrances
  // have canopies either in front of, or beside, the main pedestrian axes.
  function entry(u,v,w,label,r=0,projection=2.33){
    const ca=Math.cos(r),sa=Math.sin(r)
    const part=localBox(box,u,v,r)
    part(0,2,.12,w,4,.42,dark)
    part(0,2.15,.36,w-.34,3.5,.1,blue)
    for(let i=0;i<=8;i++)part((w-.23)*(i/8-.5),2,.44,.077,4,.1,silver)
    part(0,3.3,.44,w,.13,.12,silver)
    // The lab loading aisles have shallow cantilevered heads. Keep the
    // glazing at the wall and the fascia behind the edge of the canopy.
    part(0,4.25,(projection-.11)/2,w+.84,.42,projection+.11,pale)
    const face=Math.min(.71,projection-.06)
    part(0,4.98,(face-.02)/2,w+.16,1.13,face-.02,slate)
    if(label)sign(label,u+sa*face,4.99,v+ca*face,Math.min(w-.5,label.length*.81),.79,white,null,r)
    if(projection<1.2)return
    for(const i of [-1,1]){
      const x=(w/2-.18)*i
      part(x,2.06,2.03,.21,4.12,.21,steel)
      block(u+ca*x+sa*2.03,v-sa*x+ca*2.03,.22,.22,r)
    }
  }
  return {box,sign,wall,block,wing,land,ground,tree,row,path,garden,entry,mark,fit}
}

function panelRoof(f,u,y,v,w,d){
  const {box}=f, n=Math.max(1,Math.floor(w/3.2))
  box(u,y+.07,v,w,.18,d,steel)
  for(let j=0;j<n;j++){
    const x=u+w*((j+.5)/n-.5)
    box(x,y+.2,v,w/n-.17,.11,d-.12,'#526d85')
    box(x,y+.28,v,.044,.055,d-.12,silver)
  }
  for(let j=1;j<d/2;j++)box(u,y+.28,v-d/2+j*2,w,.045,.051,silver)
}

// Steel-frame halls. A raised clerestory, twin strips of glazing and the
// repeated transverse roof bays distinguish them from an office block.
function hall(f,u,v,w,d,h,across,shade,skylights=true){
  const {box,wall,block}=f
  box(u,h/2,v,w,h,d,shade);block(u,v,w,d)
  box(u,.55,v,w+.24,1.1,d+.24,slate)
  for(const level of [.24,.77]){
    wall(u,level*h,v,w+.11,2.78,d+.11,1)
    box(u,level*h-1.41,v,w+.28,.2,d+.28,silver)
  }
  const span=across?w:d, depth=across?d:w, count=Math.round(span/6.1)
  const ridge=(x,y,z,width,height,thick,m)=>across?
    box(u+x,y,v+z,width,height,thick,m):box(u+z,y,v+x,thick,height,width,m)
  for(const j of [-1,1]){
    for(let k=0;k<=count;k++)
      ridge((span-.24)*(k/count-.5),h*.5,j*depth/2,.39,h,.46,shade===slate?siding:silver)
    for(let k=0;k<3;k++)ridge(j*span/2,h*.5,depth*(k-1)*.35,.44,h,.74,silver)
  }
  box(u,h-.26,v,w+.52,.68,d+.52,pale)
  box(u,h+.14,v,w+.13,.19,d+.13,roof)
  if(!skylights)return
  for(let j=0;j<count;j++){
    const x=span*((j+.5)/count-.5)
    ridge(x,h+.34,0,span/count-.13,.25,depth-.11,j%2?'#cacccc':'#c2c8c9')
    ridge(x,h+.52,0,1.12,.24,depth*.8,steel)
    ridge(x,h+.69,0,.93,.15,depth*.79,'#accfd2')
    ridge(x,h+.81,0,.073,.115,depth*.79,pale)
  }
}

function campusWest(f){
  const {box,sign,wall,wing,block,land,row,path,garden,entry,mark,fit}=f
  teachingGround(f)
  // K1–K5 on the engineering training block.
  mark()
  fit(-139.5,-28.5,18.2,63,-150.03,-36.11,17.94,63.72,.026)
  hall(f,-139.5,-28.5,18.2,63,18.9,false,slate)
  wing(-148.25,-29,1.25,29,4,'glass',silver,4.37)
  entry(-139.5,3,8.4,'K1  抗震工程实验室',0,.58)
  mark('K1 抗震工程实验室')
  fit(-139,-93,20.4,45.5,-154,-98.65,19.2,43.44,.025)
  hall(f,-144,-93,10,45.5,14.8,false,siding)
  wing(-133.85,-93,10.26,45.5,4,'cream',bronze,3.9)
  entry(-139,-70.27,9.6,'K2  机械馆外实验室',0,.52)
  mark('K2 机械馆外实验室')
  fit(-97.2,-64.6,44.3,20,-106.27,-71.7,44.91,19.59,.029)
  hall(f,-97.2,-64.6,44.3,20,17.45,true,'#887f70')
  entry(-97,-54.6,14.1,'K3  国家轨道交通综合实验楼B栋',0,.56)
  mark('K3 国家轨道交通综合实验楼B栋')
  fit(-97,-99.15,45.3,29.3,-105.25,-104.55,45.15,29.3,.024)
  hall(f,-97,-99.15,45.3,29.3,15.6,true,siding)
  entry(-97,-84.48,12.7,'K4  工程训练基地B栋',0,.53)
  mark('K4 工程训练基地B栋')
  fit(-50,-107.3,18.3,10.8,-56.8,-113,17,11,.025)
  wing(-50,-107.3,18.3,10.8,4,'glass',pale)
  fit(-51.8,-83.3,12.5,29.1,-58.6,-89.4,12.5,26.9,.032)
  wing(-51.8,-83.3,12.5,29.1,5,'cream',slate)
  box(-53.05,5.7,-100.35,3.85,2.3,5.45,pale)
  entry(-49.25,-68.75,6.1,'K5  工程训练基地A栋')
  mark('K5 工程训练基地A栋')
  for(const [x,v,w,d] of [[-165,-36,2.8,58],[-166,-99,2.5,37],[-40,-90,2.1,34]]){
    land(x,v,w,d,lawn,.048,'green')
    row(x,v-d*.43,0,8.2,Math.floor(d/8),9.2,2)
  }
  garden(-123,-25,10,12,2)
  garden(-87,-24,3.5,7,2)

  // Number 10 is L-shaped. Alternating recessed windows and white fins
  // follow the teaching wing shown with the seismic laboratory.
  mark()
  fit(-100.7,-37.7,40.4,11.3,-109.25,-44.03,39.8,10.58,.021)
  wing(-100.7,-37.7,40.4,11.3,6,'glass',slate)
  wing(-86.1,-22.21,11.2,19.65,6,'glass',bronze)
  for(let i=0;i<=24;i++){
    const x=-120.2+i*1.63
    box(x,12.8,-43.55,.187,22.61,.38,pale)
    if(x< -92.1)box(x,12.8,-31.82,.187,22.61,.38,pale)
  }
  for(let j=0;j<12;j++)for(const i of [-1,1])
    box(-86.1+i*5.79,12.3,-31.1+j*1.54,.42,23.7,.195,pale)
  for(let j=1;j<=6;j++){
    box(-100.7,j*4-.32,-31.76,40.47,.71,.42,silver)
    box(-91.98,j*4-.32,-22.21,.4,.71,19.72,silver)
  }
  entry(-104,-32,8.8,'10 号教学楼',0,.76)
  sign('10',-85.9,18.1,-12.19,3.1,3.2,white,slate)
  mark('10号教学楼')
  land(-113,-30,18,10,paving,.001)
  // An actual opening beneath No. 11 leads into the light court.
  mark()
  fit(-52,-40.3,22.08,32,-60.45,-47.7,22.45,33.35,.024)
  wing(-60.86,-40.3,4.36,32,6,'cream',slate)
  wing(-44,-40.3,6.08,32,6,'cream',slate)
  wing(-52.8,-54.9,11.78,3.7,6,'glass',slate)
  const court=-34.7
  wall(-52.8,14.53,court,11.78,19.34,20.57,5,'glass')
  for(let j=0;j<=5;j++)box(-52.8,4.75+j*3.89,court,11.91,.38,20.88,pale)
  for(const i of [-1,1]){
    wing(-52+i*4.84,court,3.66,17.61,1,'glass',steel,4.56)
    box(-52+i*3.12,2.37,-24,.4,4.74,.68,slate)
    block(-52+i*3.12,-24,.41,.69)
    garden(-52+i*4.25,-46.79,3.64,6.54,1)
  }
  box(-52,4.91,-24.43,8.39,.39,1.17,pale)
  sign('11 号教学楼',-52,6.32,-24.22,6.88,1.09,white,slate)
  mark('11号教学楼')
  land(-57.5,-46,1,11,paving,-.005,'apron')
  path(-60.2,-55,-60.2,-15,5.3,paving,.005,'access',[[-60.2,-55,-60.2,-17]])
    .userData.surface.ends=['十一教门洞通入内院，步道在两侧花池之间收口',null]
  // The pond in front of No. 11 is part of the inlet in nature.js.
  garden(-68.6,-16,2.32,5,1)
  row(-124,-15,6.5,0,3,9,3)
  row(-47,-23,0,5.1,2,8,2)
}

function campusEast(f){
  const {box,wall,wing,block,land,row,garden,entry,mark,fit}=f
  laboratoriesGround(f)
  row(39,-101,0,9,7,11,2)
  // K6 has a dogleg plan and two distinct roof spans.
  mark()
  fit(106,-86,72,36,100.65,-95.45,73.55,37.05)
  hall(f,106,-86,72,36,19.8,true,'#778591')
  entry(126,-68,11.7,'深水大跨桥实验室',0,.7)
  fit(85.3,-44,30.3,47.8,77.05,-53.5,26.9,46.9)
  hall(f,85.3,-44,30.3,47.8,17.8,false,siding)
  entry(85,-20.15,13.8,'K6  深水大跨桥实验室',0,.53)
  mark('K6 深水大跨桥实验室')
  garden(145.5,-92,3.4,24,1)
  row(146,-101.2,0,8,3,8.1,0)
  // K7 high bay and its lower twin, with a continuous ridge line.
  mark()
  fit(139.15,-39.75,46.4,41.1,133.69,-46.99,47,43.21)
  hall(f,127.5,-39.75,23.1,41.1,16.7,false,slate,false)
  hall(f,150.8,-39.75,23.1,41.1,20.1,false,siding,false)
  for(const [u,h] of [[127.5,16.7],[150.8,20.1]]){
    box(u,h+.41,-39.75,16,.3,35.5,'#d3d3ce')
    for(let j=0;j<6;j++){
      box(u-6.3+j*2.52,h+.7,-39.75,.42,.16,35.7,steel)
      box(u-6.3+j*2.52,h+.81,-39.75,.29,.095,35.61,'#b7d5d6')
    }
  }
  entry(139,-19.1,13.8,'K7  磁技术实验室',0,.53)
  mark('K7 磁技术实验室')
  fit(182,-38.5,21.1,43.5,177.8,-46.9,21.1,41.9)
  wing(182,-50.1,21.1,20.1,6,'cream',steel)
  wing(182,-28,21.1,22.35,6,'glass',pale)
  wall(182,12,-39.61,9,24,.94,6)
  block(182,-39.61,9,.94)
  entry(182,-16.7,12,'K8  综合实验楼')
  for(let j=0;j<9;j++)
    box(192.74,12.25,-36.82+j*2.23,.46,23.81,.21,pale)
  mark('K8 综合实验楼')
  // The university specifies 17.65 m for the two-storey podium and 58.65 m
  // for the twelve-storey tower. Glazing and sunshade details are inferred.
  const height=58.65,x=183.5,v=-85.9
  hall(f,160.54,-87.8,15.72,20,17.34,false,siding,false)
  wall(x,height/2,v,17.4,height,25.3,12)
  block(x,v,17.4,25.3)
  box(x,58.34,v,18.17,.62,26.08,pale)
  box(x,58.68,v,16.94,.13,24.81,steel)
  box(x-1.4,59.76,v-6.95,8.2,2.01,6.86,silver)
  box(x-1.4,60.84,v-6.95,8.51,.26,7.14,pale)
  panelRoof(f,x,58.8,v+3.7,13.9,10.65)
  for(let j=1;j<12;j++){
    const y=j*height/12
    box(x,y,v,17.72,.51,25.64,j%3===0?pale:silver)
    box(x,y-.31,v,17.62,.28,25.54,slate)
  }
  for(const side of [-1,1]){
    box(x+side*8.5,29,v,.87,58,25.85,pale)
    wall(x+side*8.96,29.3,v,.28,55.76,19.9,12)
    for(let j=0;j<12;j++)
      box(x+side*9.15,29.4,v-9.55+1.74*j,.53,56.2,.159,j%4?steel:pale)
    for(let j=0;j<=9;j++)
      box(x-7.62+j*1.69,31.6,v+side*12.82,.21,51.96,.46,j%3?pale:bronze)
    box(x+side*7.73,29.3,v+12.78,.52,58.6,.64,pale)
  }
  wall(171.5,11.64,-87.6,6.25,10.77,11.9,2)
  for(const h of [6.2,11.6,17.1])box(171.5,h,-87.6,6.4,.57,12.26,silver)
  entry(x,-73.18,11.42,'川藏铁路研究中心')
  mark('川藏铁路研究中心')
  land(x,-72,17.4,2.8,paving,.007,'apron')
  for(let i=0;i<4;i++)garden(154.3+5.08*i,-102.5,4.15,5.48,1)
  garden(160,-76.9,12.32,1.82,2)
  for(const [u,w] of [[77,25],[133,34],[178,15]]){
    for(const side of [-1,1])garden(u+side*(2+w*.25),-17,w*.5-4,2.56,Math.max(1,Math.floor(w/12)))
  }
}

// The large unnumbered laboratory spans and the environmental materials
// centre share a planted forecourt in the far corner of the plan.
function materials(f){
  const {box,wall,block,row,path,garden,entry,mark,fit}=f
  researchGround(f)
  row(212,-102.63,9.86,0,5,9.5,3)
  row(318,-100.93,10.56,0,12,9.5,3)
  row(457,-106,0,7.8,12,11.7,0)
  mark()
  // Two parallel spans with staggered ends. The narrow shed across the
  // alley has its own axis and does not extend the larger roof.
  for(const [u,v,w,d,h,tilt] of [
    [438.29,-105.23,4.93,21.06,4.8,.083],
    [442.53,-103.46,3.39,17.34,4.72,.083],
    [447.75,-92.65,3,10.35,4.2,.045]
  ]){
    fit(u,v,w,d,u,v,w,d,tilt)
    box(u,h*.5,v,w,h,d,siding)
    box(u,h+.08,v,w+.22,.21,d+.22,roof)
    block(u,v,w,d)
  }
  mark('科研园区 · 场地附属用房')
  hall(f,246,-73,60.4,51.3,22.46,true,steel)
  hall(f,292,-73,13.24,51.21,18.39,false,slate)
  for(const dz of [-52,-95]){
    wall(280.75,10.75,dz,9.27,5.78,5.54,1)
    box(280.75,13.83,dz,9.32,.49,5.72,silver)
  }
  entry(246,-47.46,10.2)
  mark('科研园区 · 大跨度实验楼')
  hall(f,256,-26.89,81.1,22.86,17.8,true,siding,false)
  for(let j=0;j<3;j++)entry(230+25.5*j,-15.43,8)
  mark('科研园区 · 临路实验楼')
  row(217,-9.7,7.7,0,11,9,3)
  // 3-storey podium and floors 4–8, 40.5 m total as in the university brief.
  function mass(u,v,w,d,tall=true){
    const h=tall?40.5:16.5
    block(u,v,w,d);wall(u,8.15,v,w,16.3,d,3,'cream')
    box(u,16.07,v,w+.49,.65,d+.49,pale)
    if(tall){
      wall(u,28.42,v,w-.11,24.19,d-.11,5)
      for(let j=1;j<5;j++)box(u,16.2+4.8*j,v,w+.32,.51,d+.32,silver)
      const long=w>d, L=long?w:d,n=Math.ceil(L/2.04)
      for(let j=0;j<=n;j++)for(const side of [-1,1]){
        const at=(L-.42)*(j/n-.5)
        box(u+(long?at:side*w/2),28.12,v+(long?side*d/2:at),
          long?.21:.54,24.12,long?.54:.21,j%4?pale:bronze)
      }
    }
    box(u,h-.3,v,w+.64,.61,d+.64,pale)
    box(u,h+.037,v,w-.27,.087,d-.27,roof)
    if(tall&&Math.max(w,d)>28)panelRoof(f,u,h+.13,v,w*.64,d*.67)
  }
  mass(322.8,-79.68,16.47,37.16)
  mass(309.98,-68.44,7.51,20.14,false)
  mass(328.04,-55.35,26.95,11.56,false)
  mass(345.45,-60.78,7.2,39.29,false)
  mass(334,-32.2,15.6,34.74)
  mass(358,-89.26,32.93,17.5)
  mark('科研园区 · 庭院西翼')
  // Set back just the shared corner of the planned north wing. Its link
  // to the east wing remains continuous below the twin service roofs.
  mass(409.3,-89.15,50.17,17.62)
  mass(436.78,-87.12,4.78,13.56)
  mass(429,-47.88,19.95,64.6)
  for(const z of [-71.3,-50,-28.7]){
    mass(411.51,z,14.73,13.58,false)
    for(let j=-1;j<=1;j++)
      box(407+j*3.63,17.33,z,2.81,1.35,3.7,steel)
  }
  mark('环境与生物材料交叉技术创新中心')
  for(const [u,v,w,d] of [[336.3,-89,9.9,12.4],[379.5,-88.3,10.2,13.4],[389.8,-72.9,27.77,6.5]]){
    wall(u,11.92,v,w,8.7,d,2)
    for(const y of [7.6,11.83,16.24])box(u,y,v,w+.2,.53,d+.38,silver)
  }
  entry(373.85,-80.3,17.4,'环境与生物材料交叉技术创新中心')
  mark('环材中心 · 入口与连廊')
  path(375,-79.4,375,-9,8,paving,.007,'access')
    .userData.surface.ends=['环材中心中央步道通至入口雨棚下，门面中心在 (373.85, −80.3)',
      '中央步道越过临路步道后止于临街树列的设计线（v=−9.2）']
  path(347,-42,411,-42,4.7,paving,.009,'path',[[349.4,-42,411,-42]])
    .userData.surface.ends=['环材中心庭院横道止于西翼裙房外墙（u=349.05）',
      '横道另一端抵达东翼中部裙房，末端铺面与 v=−43.21 的墙面相接']
  for(const x of [363,392])for(const z of [-57.5,-28.75]){
    garden(x,z,14,22.2,2,true)
    row(x-5,z-8,0,8.6,3,6.5,2)
  }
  row(365,-9.2,9.7,0,8,9,3)
}

// The university's 2025 design views show pale portal frames, dark curtain
// walls, bridges over public passages and roof gardens on different levels.
function park(f,q,east){
  const {box,wall,block,land,row,path,entry,sign,mark}=f
  let serial=0
  const officeName=n=>'郫都先进制造科创园 · 楼体 '+String(n).padStart(2,'0')
  function office(u,v,w,d,floors,garden=true){
    mark()
    const h=floors*4.2
    block(u,v,w,d)
    wall(u,h*.5,v,w,h,d,floors)
    box(u,.36,v,w+.09,.72,d+.09,slate)
    for(let j=1;j<floors;j++){
      const band=j===2||j===floors-2
      box(u,j*4.2,v,w+.37,band?.6:.22,d+.37,band?pale:steel)
    }
    for(const side of [-1,1]){
      box(u+side*(w*.5-.5),h/2,v,1.15,h,d+.59,pale)
      box(u,h*.5,v+side*(d*.5-.47),w+.42,h,.97,pale)
      wall(u,h*.5,v+side*(d*.5+.04),w-2.04,h-1.04,.24,floors)
      for(let i=1;i<floors;i++)box(u,i*4.2,v+side*(d*.5+.26),w-1.5,.22,.52,silver)
      const n=Math.max(2,Math.ceil((w-2.3)/2.85))
      for(let i=0;i<=n;i++){
        const x=u+(w-2.3)*(i/n-.5)
        box(x,h*.5,v+side*(d*.5+.28),.16,h-.42,.62,i%4===0?pale:steel)
      }
    }
    box(u,h,v,w+.54,.77,d+.74,white)
    box(u,h+.44,v,w-.44,.16,d-.44,silver)
    if(garden){
      box(u,h+.58,v,w-3.44,.18,d-3.6,foliage)
      box(u,h+.73,v,1.2,.17,d-3.51,'#cfc09e')
      const n=Math.max(2,Math.floor(w/4))
      for(let i=0;i<n;i++){
        const x=u+(w-5)*(i/(n-1)-.5)
        box(x,h+.96,v+((i%2)*2-1)*(d/2-2.9),1.84,.84,1.6,i%3?lime:foliage)
      }
    }else panelRoof(f,u,h+.53,v,w-4.5,d-5.14)
    const x=u-w*.5+2.4,z=v-d*.5+2.47
    box(x,h+1.57,z,3.45,2.15,3.93,pale)
    box(x,h+2.72,z,3.73,.17,4.14,white)
    box(x,h+1.56,z+2,2.71,.85,.09,slate)
    mark(officeName(++serial))
  }
  function link(u,v,w,d,y=8.4){
    wall(u,y+1.81,v,w,3.68,d,1)
    for(const h of [y-.12,y+3.78])box(u,h,v,w+.16,.51,d+.22,pale)
    mark('郫都先进制造科创园 · 连廊')
  }
  function court(u,v,w,d){
    const cross=4,spine=3.2,sideWalk=1.72,span=(w-spine)/2,offset=d*.39
    for(const i of [-1,1]){
      for(const [lo,hi] of [[cross/2,offset-sideWalk/2],[offset+sideWalk/2,d/2]]){
        for(const side of [-1,1])land(u+side*(span+spine)/2,v+i*(lo+hi)/2,span,hi-lo,lawn,.032,'green')
      }
      path(u-w*.5,v+i*offset,u+w*.5,v+i*offset,sideWalk,paving,.058)
      row(u-w*.43,v+i*d*.27,w*.123,0,8,7.4,2)
      for(let j=-2;j<=2;j++)box(u+j*w*.158,.47,v+i*d*.15,w*.13,.77,.64,lime)
    }
    const transverse=path(u-w*.53,v,u+w*.53,v,cross,paving,.071)
    if(east)transverse.userData.surface.ends=['科创园东侧庭院横道止于广场西缘（u=54），与门厅标牌之间隔着保留水池',null]
    path(u,v-d*.53,u,v+d*.53,spine,paving,.074)
  }
  parkGround(f,east)
  if(!east){
    land(-88.5,-174,118,96,paving,-.026)
    path(-153,-140,-81,-140,3.1,paving,-.008)
    path(-117,-216,-117,-125,3.1,paving,-.007)
    path(-93,-152,-29,-152,2.73,paving,-.008,'path',[[-85.3,-152,-29,-152]])
      .userData.surface.ends=['科创园西侧组团庭院边的横道被 05 号楼截断，外墙在 u=−85.62',null]
    path(-91,-183,-91,-125,3.41,paving,-.006,'path',[[-91,-183,-91,-155.5,'paving'],[-91,-141.5,-91,-125]])
    office(-128.8,-182.3,14.4,42.12,8)
    office(-131.5,-150.56,18.5,10.8,5)
    office(-104.54,-209.48,16.2,16.5,8)
    office(-104.62,-166.19,16.09,46.83,6)
    office(-90.98,-148.51,10.72,13.41,5,false)
    link(-104.5,-195.47,8.11,11.72)
    link(-94.06,-208.62,5.17,8.25)
    for(const [u,v,w,d,n] of [
      [-82,-210,13.12,14.22,7],[-82,-188.6,13.1,14.13,6],[-61,-199,13.2,36.2,9],
      [-44,-187.5,12.2,14,5],[-68,-140.54,21.3,15.5,5],[-46,-140.55,13,15.67,6]
    ])office(u,v,w,d,n)
    link(-82,-199.1,5.81,7.89);link(-71.5,-207,8.29,7.6)
    link(-71.5,-187.5,8.42,7.8);link(-52,-187,4.96,7.17)
    link(-55,-140.5,6.12,10.32)
    entry(-46,-132.65,9.61,'郫都先进制造科创园')
    mark(officeName(11))
    court(-58.2,-164,48.2,22.7)
    row(-144,-194,0,8,5,9,0)
    row(-144,-132,8,0,6,10,2)
    row(-110,-231,8,0,9,10,3)
    row(-157.5,-204,0,6.8,11,12,0)
  }else{
    land(98,-173,88,95,paving,-.026)
    land(161,-194,59,50,paving,-.025)
    path(97,-222,97,-118,3.7,paving,-.007,'path',[
      [97,-222,97,-216,'paving'],[97,-200,97,-193.6,'paving'],[97,-177.85,97,-118]
    ])
    path(34,-196.93,141,-196.93,3.11)
    path(130,-172,182,-172,3.7,paving,-.008,'path',[[131.6,-172,182,-172]])
      .userData.surface.use='paving'
    path(137,-172,137,-118,3.2,paving,-.007)
    // Land the diagonal at the same junction as the cross path and the perimeter walk.
    const diagonal=soften([[137,-132],[177.5,-169],[182,-172]],1.2)
    f.ground(ribbon(diagonal,2.88),paving,-.011,{role:'path',width:2.88,points:diagonal})
    path(34,-125,137,-125,3.15,paving,-.008)
    for(const [u,v,w,d,n] of [
      [61,-208.5,15.3,15.2,8],[81.3,-208.46,15,15.13,7],[101,-208,15.11,15.52,5],
      [128.7,-207.5,25.76,15.2,7],[41.9,-186.4,11.1,15.17,6],[60.5,-186.25,15.11,15.14,7],
      [92.7,-185.7,20.31,15.14,6],[164,-198.73,30.43,30.4,9],
      [123.75,-179.15,15,24.31,6],[118.3,-155.3,24.9,14.86,5],
      [122.7,-135.7,15.15,14.58,8],[45.5,-137.52,15.2,14.98,7],[74,-137.45,37.9,14.92,6]
    ])office(u,v,w,d,n)
    for(const [u,v,w,d] of [
      [71,-208,5.3,8],[91,-208,5.4,9],[145,-207,7.7,9],
      [50.1,-185,6.21,8],[75,-186,15.1,8.2],[140,-187,19,7.6],
      [123.6,-165,6.51,5],[123.4,-145.5,6.8,5.17],[54,-137.5,3.39,8.3],
      [60,-197.4,7.32,8],[95,-197,7.24,9.2]
    ])link(u,v,w,d)
    court(72,-161,34,25.55)
    // Meet the north–south walk at u=34 and keep the pond-side limit fixed.
    path(34,-161,43,-161,3.5,paving,.069,'access')
      .userData.surface.use='apron'
    mark()
    box(40,.83,-168.2,1.11,1.66,10.4,steel)
    box(40,1.71,-168.2,1.27,.12,10.54,silver)
    sign('郫都先进制造科创园',39.41,1.04,-168.2,8.36,.78,white,null,-Math.PI/2)
    block(40,-168.2,1.15,10.4)
    mark('郫都先进制造科创园 · 门厅')
    entry(74,-130,12.8,'郫都先进制造科创园')
    mark(officeName(13))
    entry(118,-147.82,8.52)
    mark(officeName(10))
    row(141,-167,8.34,0,5,12,0)
    row(161,-135,8,0,3,11,2)
    row(144,-128,0,-8,3,9,3)
    row(177,-128,0,-7.4,5,11,0)
    row(56,-230,7,0,17,11,0)
    row(177,-220,0,7,1,10,2)
    // The street-facing end of the gallery bends towards the avenue.
    for(const [u,v] of [[44.5,-207.1],[43.1,-149.85]]){
      const [x,z]=pos(u,v)
      q.cylinder(x,2.26,z,4.5,4.5,4.53,dark,18)
      q.cylinder(x,4.65,z,5.28,5.28,.62,pale,18)
      block(u,v,8.43,8.43)
    }
    mark('郫都先进制造科创园 · 门厅')
    sign('郫都先进制造科创园',115.47,22,-207,9.81,1.44,white,slate,-Math.PI/2)
    mark(officeName(4))
  }
}

export function engineering(q,east){
  const f=frame(q)
  if(east){
    campusEast(f)
    materials(f)
  } else campusWest(f)
  park(f,q,east)
  q.finish()
}
