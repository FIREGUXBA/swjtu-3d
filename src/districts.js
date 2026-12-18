import {residence} from './housing.js'
import {engineering} from './east.js'
import { facade } from './teaching.js'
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
function gateway(q) {
  const {box,block,sign,foot,cylinder,tree}=q
  const granite='#ba9b7e',cap='#dac7aa',sill='#826451'
  foot(0,-231.8,60,19,'#c4b8a7',.014)
  for(const side of [-1,1]) {
    for(const [u,w,h] of [[10.8,4.65,11.3],[25.6,4.12,7.35]]) {
      const x=u*side, z=-238.6
      block(x,z,w,4.9)
      box(x,h/2,z,w,h,4.68,granite)
      box(x,.43,z,w+.8,.86,5.4,sill)
      box(x,.93,z,w+.5,.21,5.2,cap)
      for(let j=0;j<3;j++)box(x,h-.23+j*.24,z,w+.56+j*.24,.22,5.2+j*.27,cap)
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
    box(side*18.9,6.55,-238.6,12,1.4,3.54,granite)
    box(side*19.1,7.5,-238.6,13.7,.51,4.18,cap)
    box(side*18.5,5.73,-238.6,11.9,.28,3.15,cap)
    for(const u of [15.25,22.36]) {
      const x=side*u
      box(x,2.89,-238.6,.89,5.78,3.2,cap)
      block(x,-238.6,.89,3.2)
    }
    for(let i=0;i<6;i++) tree(side*(30+i*3.4),-224+i*2.2,0,9+i%3)
  }
  box(0,.34,-238.59,8.75,.68,2.25,sill)
  box(0,1.33,-238.59,8.35,1.71,1.25,granite)
  box(0,2.22,-238.59,8.65,.11,1.43,cap)
  block(0,-238.59,8.75,2.25)
  sign('西南交通大学',0,1.38,-239.235,7.12,1.17,'#fff0bc',null,pi)
  sign('竢实扬华    自强不息',0,1.38,-237.939,7.52,.89,'#fff2c6')
}

function avenue(q) {
  const {foot,box,cylinder,block,row,tree}=q
  foot(0,-120.5,12,237,asphalt,.002)
  foot(0,-117,84,7.4,asphalt,.005)
  for(let i=0;i<32;i++){
    const z=-5-i*7
    if(Math.abs(z+117)>19)box(0,.015,z,.12,.015,3.1,'#dec583')
  }
  for (const k of [-1,1]) {
    for(const [z,length] of [[-54,85],[-173,73]]) {
      foot(k*13,z,4.65,length,paving,.008)
      box(k*6.05,.06,z,.28,.15,length,stone)
      box(k*5.77,.016,z,.11,.016,length,paint)
      box(k*8.25,.24,z,2,.51,length-3,leaf)
      const start=z+length/2-4
      row(k*9.37,start,0,-8,Math.floor(length/8),3,13.4)
      row(k*16.29,start,0,-8,Math.floor(length/8),2,11.5)
      for(let j=0;j<4;j++){
        const v=start-18*j
        cylinder(k*6.68,3.7,v,.075,.124,7.4,'#495157',8)
        box(k*6.1,7.42,v,1.44,.14,.18,'#61727b')
        box(k*5.54,7.34,v,.75,.1,.42,'#f2ebd4')
      }
    }
    for(let i=0;i<26;i++) {
      const z=-12-i*8
      if(Math.abs(z+117)>9)tree(k*(21+i%4*1.7),z,0,10+(i%5))
    }
    for(let j=0;j<12;j++) {
      const angle=(j+.5)/12*pi
      const x=18*Math.sin(angle)*k,z=-117+18*Math.cos(angle)
      if(Math.abs(z+117)>5 && Math.abs(x)>6)tree(x,z,2,11)
    }
    foot(k*10,-216,13,21,paving,.009, k*.47)
  }
  for(const [r,y,height,color] of [[17,.002,.023,paving],[14.8,.011,.026,asphalt],[8,.1,.24,stone],[7.7,.222,.167,leaf],[2.95,.525,.74,'#9b8069']]) {
    cylinder(0,y,-117,r,r,height,color,48)
  }
  block(0,-117,11.5,11.5)
  for(let i=0;i<20;i++) {
    const a=i*pi/10
    tree(6.4*Math.cos(a),-117+6.4*Math.sin(a),0,2.2)
  }
  // Open steel double helix abstracting a pair of rails on the roundabout.
  for(let j=0;j<2;j++)for(let i=0;i<39;i++) {
    const a=pi*j+i*.12
    const elbow=box(1.43*Math.sin(a),1.07+i*.173,-117+1.43*Math.cos(a),.31,.32,.46,'#a74b35',a)
    elbow.rotation.order='YXZ'
    elbow.rotation.z=.79
  }
  gateway(q)
  q.finish()
}

function administration(q) {
  const {wing,foot,entry,row,box,tree}=q
  foot(-45,-157,58,64,paving,-.009)
  for(const s of [-1,1]){
    wing(-45+s*13.5,-159,10,54,6,'brick',bronze)
    wing(-45,-159+s*21.62,17.03,10.81,6,'brick',stone)
  }
  // The slab rises above a lower, hollow brick courtyard. Continuous window piers,
  // light stone lintels and a recessed plant room follow the aerial reference.
  wing(-45,-159,17.08,8,5,'glass')
  const red='#9b513e',copper='#b7674d'
  facade(q,-45,35.9,-180.35,36.68,29.8,10.97,8,'tower')
  for(const side of [-1,1]){
    const f=-180.35+side*5.48
    for(let j=-16;j<=16;j++){
      box(-45+j*1.112,36,f,.27,30.11,.38,j%5?red:copper)
      if(j%4===0)box(-45+j*1.112-.13,36,f+side*.18,.04,30.04,.13,stone)
    }
    for(let i=0;i<9;i++)box(-45,21.18+i*3.71,f,36.69,.41,.49,copper)
    box(-45+side*18.19,36,-180.35,.65,30.14,11.33,copper)
    for(let j=0;j<15;j++) box(-45+side*18.54,1+j*3.4,-182,.055,.84,1.02,slate)
  }
  box(-45,50.92,-180.35,37.04,.59,11.54,red)
  box(-45,51.24,-180.35,36.82,.14,11.22,stone)
  box(-45,52.39,-180.65,20.6,2.22,5.51,red)
  box(-45,53.62,-180.65,21,.36,5.82,stone)
  for(let j=0;j<13;j++){
    box(-54+j*1.5,52.51,-177.78,1.23,1.36,.21,slate)
    box(-54+j*1.5,52.38,-177.6,1.24,.056,.18,cream)
  }
  for(let i=0;i<7;i++){
    const u=-60.52+i*5.16
    box(u,10.45,-131.93,.44,20.83,.6,copper)
    box(u,20.99,-131.83,.64,.26,.84,cream)
  }
  facade(q,-26,11.86,-157,1.21,23.72,13,6,'glass')
  box(-24.19,5.7,-157,4.25,.39,15.17,stone)
  q.sign('综 合 楼',-25.276,7.06,-157,6.7,1.47,cream,'#8f5741',pi/2)
  entry(-45,-131.88,11,'综 合 楼')
  for(const z of [-172,-146]){
    foot(-45,z,12,8,leaf,.002)
    tree(-45,z,0,11)
  }
  row(-70,-184,0,9,7,0)
  row(-19,-186,0,8,3,2)
  row(-19,-145,0,8,3,2)
  q.finish()
}

export function buildDistricts(world,trees) {
  const r=rng(1896)
  const zone=(name,...args)=>district(world,trees,r,name,...args)
  residence(zone('天佑斋北区'),true)
  residence(zone('天佑斋南区'),false)
  engineering(zone('东区教学与实验楼'),false)
  engineering(zone('东区科研组团'),true)
  avenue(zone('东大门与林荫大道',47,-222,-Math.atan2(43,235)))
  administration(zone('综合楼'))
}
