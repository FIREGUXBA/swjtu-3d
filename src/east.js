import {facade} from './teaching.js'

// Coordinates are read from the 5140 px campus plan in a frame centred
// where the avenue meets Zhixing Road. See docs/modeling.md.
const angle=-Math.atan2(43,235), c=Math.cos(angle), s=Math.sin(angle)
const pos=(u,v)=>[47+c*u+s*v,-222-s*u+c*v]
const focus=(u,y,v)=>{
  const [x,z]=pos(u,v)
  return [x,y,z]
}
const flight=(u,y,v,...target)=>[...focus(u,y,v),...focus(...target)]
const walking=(u,v,...target)=>[...pos(u,v),...focus(...target)]

export const eastLabels=[
  ['10号教学楼',-97,-38],['11号教学楼',-52,-36],
  ['K1 抗震工程实验室',-139,-28],['K2 机械馆外实验室',-139,-93],
  ['K3 国家轨道交通综合实验楼B栋',-97,-64],['K4 工程训练基地B栋',-97,-99],
  ['K5 工程训练基地A栋',-51,-92],['K6 深水大跨桥实验室',108,-87],
  ['K7 磁技术实验室',139,-41],['K8 综合实验楼',183,-40],
  ['川藏铁路研究中心',182,-87],['环境与生物材料交叉技术创新中心',394,-89],
  ['郫都先进制造科创园',-80,-183],['郫都先进制造科创园',99,-192]
].map(([title,u,v])=>[title,...pos(u,v)])

export const eastSpots=[
  {name:'东区 · 十号教学楼',short:'十教',pin:focus(-97,26,-38),
    view:flight(-130,27,-4,-94,9,-42),walk:walking(-104,-20,-104,5,-33),
    note:'十号教学楼的两翼围出一片小广场。沿着水池边的小路，可以从十一号教学楼的门洞走进内院。'},
  {name:'川藏铁路研究中心',short:'川藏中心',pin:focus(183,60,-86),
    view:flight(211,30,-50,177,22,-87),walk:walking(183,-66,183,12,-80),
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
const siding='#8c999d', blue='#5b8595', lime='#8caa56', foliage='#628441', paving='#cbc8bf'
const white='#f4f2e9', steel='#819096', roof='#b1b7b6', road='#777e80'

function frame(q){
  // Object ownership is consumed before batching by the architecture exporter.
  // Blank calls end a landscape section that is only used in the viewer.
  let first=0
  function mark(name){
    const parts=q.group.children
    if(name)for(let i=first;i<parts.length;i++)parts[i].userData.east=name
    first=parts.length
  }
  const box=(u,y,v,w,h,d,m,r=0)=>{
    const [x,z]=pos(u,v)
    return q.box(x,y,z,w,h,d,m,r+angle)
  }
  const sign=(t,u,y,v,w,h,color,bg=null,r=0)=>{
    const [x,z]=pos(u,v)
    q.sign(t,x,y,z,w,h,color,bg,angle+r)
  }
  const wall=(u,y,v,w,h,d,n,type='glass')=>{
    const [x,z]=pos(u,v)
    return facade(q,x,y,z,w,h,d,n,type,angle)
  }
  const block=(u,v,w,d,r=0)=>q.block(...pos(u,v),w,d,angle+r)
  const wing=(u,v,w,d,n,t='cream',accent=silver,rise=4)=>q.wing(...pos(u,v),w,d,n,t,accent,angle,rise)
  const land=(u,v,w,d,m=paving,y=-.017,r=0)=>q.foot(...pos(u,v),w,d,m,y,angle+r)
  const tree=(u,v,h=10,type=0)=>q.tree(...pos(u,v),type,h)
  function row(u,v,du,dv,n,h=9,type=0){
    for(let j=0;j<n;j++)tree(u+j*du,v+j*dv,h+(j%4)*.7,type)
  }
  function path(u,v,x,z,w=3,m=paving,y=-.006){
    land((u+x)/2,(v+z)/2,Math.hypot(x-u,z-v)+.15,w,m,y,-Math.atan2(z-v,x-u))
  }
  function lane(u,v,x,z,w=5){
    const a=-Math.atan2(z-v,x-u), l=Math.hypot(x-u,z-v)
    path(u,v,x,z,w+2.6,'#b3b5af',-.018)
    path(u,v,x,z,w,road,Math.abs(a)<.1?-.006:-.009)
    for(let j=4;j<l-1;j+=6)
      box(u+j*Math.cos(a),.004,v-j*Math.sin(a),2.2,.013,.091,pale,a)
  }
  function garden(u,v,w,d,n=2){
    land(u,v,w,d,silver,.071);land(u,v,w-.32,d-.32,foliage,.106)
    for(let i=0;i<n;i++)tree(u+w*((i+.5)/n-.5),v+d*(i%2?.21:-.21),7+i%4,i%2?0:2)
  }
  // Sign and glazed screen attached to the elevation. The side entrances
  // have canopies either in front of, or beside, the main pedestrian axes.
  function entry(u,v,w,label,r=0){
    const ca=Math.cos(r),sa=Math.sin(r)
    const part=(x,y,z,width,h,d,m)=>box(u+ca*x+sa*z,y,v-sa*x+ca*z,width,h,d,m,r)
    part(0,2,.12,w,4,.42,dark)
    part(0,2.15,.36,w-.34,3.5,.1,blue)
    for(let i=0;i<=8;i++)part((w-.23)*(i/8-.5),2,.44,.077,4,.1,silver)
    part(0,3.3,.44,w,.13,.12,silver)
    part(0,4.25,1.11,w+.84,.42,2.44,pale)
    part(0,4.98,.35,w+.16,1.13,.69,slate)
    if(label)sign(label,u+sa*.71,4.99,v+ca*.71,Math.min(w-.5,label.length*.81),.79,white,null,r)
    for(const i of [-1,1]){
      const x=(w/2-.18)*i
      part(x,2.06,2.03,.21,4.12,.21,steel)
      block(u+ca*x+sa*2.03,v-sa*x+ca*2.03,.22,.22,r)
    }
  }
  return {box,sign,wall,block,wing,land,tree,row,path,lane,garden,entry,mark}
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

function campusWest(f,q){
  const {box,sign,wall,wing,block,land,row,path,lane,garden,entry,mark}=f
  land(-91,-61,125,112,'#bfbeb8',-.025)
  lane(-158.5,-123,-158.5,12,4.5)
  lane(-158.5,-123,-37,-123,6)
  lane(-37,-123,-28,-117,6)
  lane(-37,-123,-37,-3,4.8)
  lane(-125,-119,-125,0,4)
  lane(-70,-121,-70,-18,4)
  for(const v of [-64,-49,-80]){
    const x=v===-64?-158.5:-125, end=v===-80?-70:-37
    path(x,v,end,v,3.1,pale,-.003)
  }
  for(const x of [-158.5,-125,-37]){
    const z=-.183*x
    path(x,x===-158.5?11:-4,x,z,4)
  }
  path(-158.5,10,-117,8,4);path(-118,8,-14,1,4)
  path(-155,-4,-31,-4,3)
  // K1–K5 on the engineering training block.
  mark()
  hall(f,-139.5,-28.5,18.2,63,18.9,false,slate)
  wing(-149.65,-29,2,31,4,'glass',silver,4.37)
  entry(-139.5,3,8.4,'K1  抗震工程实验室')
  mark('K1 抗震工程实验室')
  hall(f,-144,-93,10,45.5,14.8,false,siding)
  wing(-133.85,-93,10.26,45.5,4,'cream',bronze,3.9)
  entry(-139,-70.27,9.6,'K2  机械馆外实验室')
  mark('K2 机械馆外实验室')
  hall(f,-97.2,-64.6,44.3,20,17.45,true,'#887f70')
  entry(-97,-54.6,14.1,'K3  国家轨道交通综合实验楼B栋')
  mark('K3 国家轨道交通综合实验楼B栋')
  hall(f,-97,-99.15,45.3,29.3,15.6,true,siding)
  entry(-97,-84.48,12.7,'K4  工程训练基地B栋')
  mark('K4 工程训练基地B栋')
  wing(-50,-107.3,18.3,10.8,4,'glass',pale)
  wing(-51.8,-83.3,12.5,29.1,5,'cream',slate)
  box(-51,5.7,-100,5.1,2.3,4.22,pale)
  entry(-51.8,-68.75,10.8,'K5  工程训练基地A栋')
  mark('K5 工程训练基地A栋')
  for(const [x,v,w,d] of [[-153.6,-29,3.2,60],[-153.6,-93,3.2,43],[-63,-88,4.35,40],[-53,-117.8,19,2.5]]){
    land(x,v,w,d,foliage,.048)
    if(w<d)row(x,v-d*.43,0,8.2,Math.floor(d/8),9.2,2)
    else row(x-w*.3,v,6,0,3,8,0)
  }
  for(let j=0;j<3;j++){
    garden(-115+j*17,-118,11,2.26,2)
    if(j<2)garden(-115+j*17,-14,8,12,2)
  }

  // Number 10 is L-shaped. Alternating recessed windows and white fins
  // follow the teaching wing shown with the seismic laboratory.
  mark()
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
  entry(-104,-32,8.8,'10 号教学楼')
  sign('10',-85.9,18.1,-12.19,3.1,3.2,white,slate)
  mark('10号教学楼')
  land(-104,-26,20.5,11,pale,.001)
  // An actual opening beneath No. 11 leads into the light court.
  mark()
  for(const i of [-1,1])wing(-52+i*8.86,-40.3,4.36,32,6,'cream',slate)
  wing(-52,-54,13.38,4.57,6,'glass',slate)
  const court=-33.2
  wall(-52,14.53,court,13.38,19.34,17.63,5,'glass')
  for(let j=0;j<=5;j++)box(-52,4.75+j*3.89,court,13.51,.38,17.94,pale)
  for(const i of [-1,1]){
    wing(-52+i*4.84,court,3.66,17.61,1,'glass',steel,4.56)
    box(-52+i*3.12,2.37,-24,.4,4.74,.68,slate)
    block(-52+i*3.12,-24,.41,.69)
    garden(-52+i*4.25,-46.79,3.64,6.54,1)
  }
  box(-52,4.91,-23.4,8.39,.39,2.78,pale)
  sign('11 号教学楼',-52,6.32,-24.22,6.88,1.09,white,slate)
  mark('11号教学楼')
  path(-52,-51,-52,-2,5.3,'#ddd6c7',.005)
  // Small pond to the side of the forecourt, kept off the gate centreline.
  const [x,z]=pos(-67.3,-9.75)
  for(const [rad,h,y,m] of [[6.2,.46,.18,silver],[5.72,.18,.41,'#57939d']]){
    const p=q.cylinder(x,y,z,rad,rad,h,m,32)
    p.scale.z=.61;p.rotation.y=angle
  }
  block(-67.3,-9.75,11.7,6.95)
  garden(-60,-13.1,2.32,9,2)
  path(-80,-20,-37,-20,3.4,paving,.002)
  row(-96,-7,6.5,0,4,9,3)
  row(-43,-16,0,5.1,3,8,2)
}

function campusEast(f){
  const {box,wall,wing,block,land,row,path,lane,garden,entry,mark}=f
  land(139,-62,141,96,'#c3c1b8',-.026)
  lane(28,-117,182,-117,6)
  lane(181.8,-117,181.8,-107.3,4.5)
  lane(181.8,-107.3,200,-107.3,4.2)
  lane(65,-115,65,0,5.5)
  lane(200,-107.3,200,-3,5.5)
  path(110,-68,110,-1,4)
  path(107,-64,202,-64,4.4)
  path(66,-12,199,-12,3)
  path(166.8,-62,166.8,-13.5,3.85)
  path(38,-101,38,-21,2.9)
  path(38,-65,64,-41,2.7)
  path(38,-21,64,-41,2.8)
  row(51,-97,0,8,6,11,2)
  row(58,-33,0,7.35,4,10,3)
  // K6 has a dogleg plan and two distinct roof spans.
  mark()
  hall(f,106,-86,72,36,19.8,true,'#778591')
  hall(f,85.3,-44,30.3,47.8,17.8,false,siding)
  entry(85,-20.15,13.8,'K6  深水大跨桥实验室')
  entry(126,-68,11.7,'深水大跨桥实验室')
  mark('K6 深水大跨桥实验室')
  garden(145.9,-86,2.8,32.2,1)
  row(146,-100.1,0,8,4,8.1,0)
  // K7 high bay and its lower twin, with a continuous ridge line.
  mark()
  hall(f,127.5,-39.75,23.1,41.1,16.7,false,slate,false)
  hall(f,150.8,-39.75,23.1,41.1,20.1,false,siding,false)
  for(const [u,h] of [[127.5,16.7],[150.8,20.1]]){
    box(u,h+.41,-39.75,16,.3,35.5,'#d3d3ce')
    for(let j=0;j<6;j++){
      box(u-6.3+j*2.52,h+.7,-39.75,.42,.16,35.7,steel)
      box(u-6.3+j*2.52,h+.81,-39.75,.29,.095,35.61,'#b7d5d6')
    }
  }
  entry(139,-19.1,13.8,'K7  磁技术实验室')
  mark('K7 磁技术实验室')
  wing(182.5,-50.1,20.15,20.1,6,'cream',steel)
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
  land(x,-69,20,8.52,pale,.007)
  for(let i=0;i<4;i++)garden(154.3+5.08*i,-102.5,4.15,5.48,1)
  garden(160,-72.58,12.32,6.89,2)
  for(let j=0;j<4;j++)garden(79+30*j,-108.3,24,2.69,4)
  for(const [u,w] of [[85,32],[138,43],[182,19]]){
    for(const side of [-1,1]){
      const width=(w-7.3)*.5
      garden(u+side*(3.65+width*.5),-8.2,width,2.56,Math.floor(width/5))
    }
    path(u,-15.35,u,-1.1,4)
  }
}

// The large unnumbered laboratory spans and the environmental materials
// centre share a planted forecourt in the far corner of the plan.
function materials(f){
  const {box,wall,block,land,row,path,lane,garden,entry,mark}=f
  land(323,-58,233,91,paving,-.023)
  lane(303,-104,445,-104,4.6)
  lane(445,-104,445,-14,5.3)
  lane(303,-104,303,-10,4.7)
  lane(200,-43.1,303,-43.1,4.3)
  path(299,-11.7,440,-11.7,3.25)
  row(212,-102.63,9.86,0,5,9.5,3)
  row(318,-100.93,10.56,0,12,9.5,3)
  row(452,-106,0,7.8,12,11.7,0)
  mark()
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
  mass(411.7,-89.15,54.97,17.62)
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
  path(375,-79.4,375,-9,8,pale,.007)
  path(347,-42,411,-42,4.7,silver,.009)
  for(const x of [363,392])for(const z of [-57.5,-28.75]){
    garden(x,z,14,22.2,2)
    row(x-5,z-8,0,8.6,3,6.5,2)
    path(x-6.85,z+10.8,x+6.85,z-10.8,1.38,paving,.122)
  }
  row(365,-9.2,9.7,0,8,9,3)
}

// The university's 2025 design views show pale portal frames, dark curtain
// walls, bridges over public passages and roof gardens on different levels.
function park(f,q,east){
  const {box,wall,block,land,row,path,lane,entry,sign,mark}=f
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
    land(u,v,w,d,foliage,.032)
    for(const i of [-1,1]){
      path(u-w*.5,v+i*d*.39,u+w*.5,v+i*d*.39,1.72,pale,.058)
      row(u-w*.43,v+i*d*.27,w*.123,0,8,7.4,2)
      for(let j=-2;j<=2;j++)box(u+j*w*.158,.47,v+i*d*.15,w*.13,.77,.64,lime)
    }
    path(u-w*.53,v,u+w*.53,v,4,pale,.071)
    path(u,v-d*.53,u,v+d*.53,3.2,silver,.074)
  }
  if(!east){
    land(-88.5,-174,118,96,paving,-.026)
    lane(-29,-123,-29,-215,4.5)
    lane(-30,-126,-153,-126,4.5)
    lane(-153,-126,-153,-203,4.5)
    lane(-153,-203,-105,-224,4.5)
    lane(-106,-224,-30,-224,4.5)
    path(-149,-140,-81,-140,3.1)
    path(-117,-216,-117,-128,3.1)
    path(-93,-152,-31,-152,2.73)
    path(-91,-183,-91,-125,3.41)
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
    land(87,-173,111,95,paving,-.026)
    land(161,-194,59,50,paving,-.025)
    lane(34,-121,34,-215,5.2)
    lane(34,-222,182,-222,4.8)
    lane(34,-215,34,-222,5.2)
    lane(181.8,-222,181.8,-117,3.5)
    path(97,-223,97,-118,3.7)
    path(35,-196.93,141,-196.93,3.11)
    path(130,-172,182,-172,3.7)
    path(137,-169,137,-120,3.2)
    path(138,-132,181,-172,2.88)
    path(34,-125,137,-125,3.15)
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
    court(66,-161,46,25.55)
    path(37,-161,45,-161,4,pale,.069)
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
  } else campusWest(f,q)
  park(f,q,east)
  q.finish()
}
