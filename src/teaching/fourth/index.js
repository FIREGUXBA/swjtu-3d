import * as T from 'three'
import {canvasMap} from '../../kit.js'
import {METRES} from '../../scale.js'
import {universityShield,shieldWidth} from '../../identity.js'
import {registration} from '../../survey.js'
import {museumPlan} from '../sites.js'
import {thirdFinishes} from '../third/finishes.js'
import {storey,alum} from '../facade.js'
import {fourthMaterials,museumGlass} from './finishes.js'
import {buildMuseum} from './museum.js'

// The wider gap lines up with the stone apron left of the museum door (sky45).
const pitch=2.3, opening=-10.25, left=opening-2.2, right=opening+2.2
const coping='#777777', plinth='#524f4e', steel='#444c4e'

export function buildFourth(kit,roofSlab) {
  const {box,block,group}=kit
  const {brick,windows,blockGlass,roofFinish}=fourthMaterials()
  const glass=museumGlass(pitch,opening,left,right)
  function local(x,z,angle,build){kit.atSite(registration(0,0,x,z,angle),build)}
  // Size the tiled faces in metres before kit.finish() merges the geometry.
  function panel(x,y,z,w,h,d,material=brick,cols,rows,offset=0){
    const part=box(x,y,z,w,h,d,material)
    const geo=part.geometry=part.geometry.clone()
    const {uv,normal}=geo.attributes
    const period=material===blockGlass?1.76:4
    for(let i=0;i<uv.count;i++){
      const span=normal.getX(i)?d:w
      const rise=normal.getY(i)?d*METRES:h
      uv.setXY(i,offset+uv.getX(i)*(cols??span*METRES/period),uv.getY(i)*(rows??rise/period))
    }
  }
  function rail(x,y,z,len){
    for(const dy of [.33,.62,.91])box(x,y+dy,z,len,.053,.04,steel)
    const bays=Math.ceil(len/1.65)
    for(let i=0;i<=bays;i++)box(x+len*(i/bays-.5),y+.46,z,.043,.94,.044,steel)
  }
  // The outer elevations have deep fins. The garden-facing window bands sit flush.
  function wing([x,z],[u,v],w,outside){
    const d=Math.hypot(u-x,v-z),h=5*storey,count=Math.round(d/3.3),bay=d/count
    local((x+u)/2,(z+v)/2,Math.atan2(u-x,v-z),()=>{
      block(0,0,w,d)
      panel(0,h/2,0,w,h,d)
      box(0,.24,0,w+.1,.48,d+.1,plinth)
      box(0,h+.04,0,w+.39,.14,d+.16,coping)
      box(0,h+.13,0,w-.38,.08,d-.3,roofFinish)
      for(const s of [-1,1])box(s*(w/2-.04),h+.28,0,.16,.37,d,coping)
      for(const s of [-1,1]){
        const deep=s===outside,edge=w/2
        for(let i=0;i<count;i++){
          const at=-d/2+(i+.5)*bay
          panel(s*(edge+.023),h/2,at,.065,h,bay-.25,windows,1/8,2.5,(i%8)/8)
          if(deep){
            panel(s*(edge+.19),h/2,at,.39,h,.13)
            if(i)panel(s*(edge+.19),h/2,at-bay/2,.39,h,.15)
          }
        }
        for(let j=0;j<=5;j++){
          const bottom=Math.max(0,j*storey-.37),top=Math.min(h,j*storey+.87)
          panel(s*(edge+.052),(bottom+top)/2,0,.08,top-bottom,d)
          box(s*(edge+.104),top-.025,0,.09,.08,d,coping)
          if(deep)box(s*(edge+.185),bottom+.1,0,.38,.2,d,'#9d9992')
        }
        for(const end of [-1,1])panel(s*(edge+.12),h/2,end*(d/2-.14),.3,h,.28)
        for(let j=0;j<5;j++)panel(s*w*.22,storey*j+2.05,-d/2-.025,1.05,2.05,.08,windows,1/16,.5)
      }
      panel(0,h+1.14,-d*.18,w*.62,2.12,4.7)
      box(0,h+2.27,-d*.18,w*.64,.15,4.86,alum)
    })
  }
  wing([-9.5,-39],[-16.7,-17],6.85,-1)
  wing([-15.5,-17],[-34.3,37],8.25,-1)
  wing([28.85,-60.8],[26.25,44.2],8.45,1)
  const rearYaw=Math.atan2(-8.15,24)
  wing([.7,-63],[-7.45,-39],22.45,1)
  local(-7.45,-39,rearYaw,()=>{
    // Tall stair lights and narrower paired windows face the double bridge.
    for(let j=0;j<5;j++){
      const y=j*storey+2.06
      for(const x of [-8.3,-4.7,2.5,6.1,9.7])panel(x,y,.04,1.14,2.13,.12,windows,.0625,.5)
      panel(-1.18,y,.06,2.28,3.42,.16,windows,.125,.5)
      box(-1.18,y-1.76,.18,2.42,.14,.18,coping)
    }
    for(const x of [-2.48,.12])panel(x,9.75,.09,.17,19.5,.34)
  })
  block(23.3,-54.6,6.1,11.6)
  panel(23.3,9.75,-54.6,6.1,19.5,11.6)
  for(let j=0;j<5;j++){
    for(const z of [-58.3,-54.6,-50.9])panel(20.22,2.1+j*storey,z,.09,2.12,1.26,windows,.0625,.5)
    panel(21.48,2.1+j*storey,-48.76,1.36,2.12,.12,windows,.0625,.5)
  }
  roofSlab([[-10.4,-66.6],[-4.9,-64.3],[-5,-66.4],[3.7,-64.1],[10.8,-59.3],
    [3.3,-35.9],[-10.5,-39.9],[-18.4,-42.9]],storey*5+.45,.22,roofFinish)
  local(-34.75,39.2,-.31,()=>{
    block(0,0,9.1,9.3)
    panel(0,9.88,0,9.1,19.76,9.3)
    panel(-1.56,11.75,.05,6.06,23.5,9.28,blockGlass)
    box(-1.575,23.53,0,6.23,.17,9.58,steel)
    box(3.11,19.79,0,3.16,.12,9.58,coping)
    for(let j=0;j<=6;j++){
      box(-1.53,j*storey,4.73,6.12,.19,.14,steel)
      box(-4.6,j*storey,0,.11,.19,9.43,steel)
    }
    for(const x of [-4.52,-.46,1.46])box(x,11.75,4.77,.096,23.5,.11,alum)
    for(const x of [-3.75,-2.88]){
      panel(x,1.55,4.8,.84,3.1,.084,windows,1/32,.5)
      box(x-.4,1.55,4.86,.05,3.1,.11,alum)
    }
    rail(2.96,19.76,4.52,2.95)
  })
  // Two staggered walls flank the recessed stair glazing on the Teaching 5 side.
  local(24.75,42.5,.01,()=>{
    block(0,0,11.1,9.1)
    box(0,.11,0,11.38,.22,9.38,plinth)
    panel(-2.2,12.12,0,6.7,24.24,9.1)
    panel(3.35,10.46,-1.18,4.4,20.92,6.74)
    panel(-5.56,12.08,2.41,.13,24.16,4.08,blockGlass)
    for(let f=0;f<6;f++){
      panel(1.18,2.02+f*3.96,3.39,.17,3.41,2.3,windows,.125,.5)
      box(-5.64,f*4.02,2.42,.14,.17,4.1,steel)
    }
    box(-2.2,24.31,0,6.78,.14,9.14,coping)
    for(const x of [-3.7,-2.93,-2.16])box(x,25,-1,.27,1.44,.28,alum)
    const title=canvasMap(240,1200,c=>{
      c.textAlign='center';c.textBaseline='middle';c.font='bold 194px "PingFang SC",KaiTi,sans-serif'
      for(const [i,ch] of [...'4号教学楼'].entries()){
        c.fillStyle='#493b32';c.fillText(ch,126,129+240*i)
        c.fillStyle='#fffdf0';c.fillText(ch,120,120+240*i)
      }
    })
    const letters=new T.Mesh(new T.PlaneGeometry(.85,7.54),new T.MeshStandardMaterial({map:title,alphaTest:.4,emissiveMap:title,emissive:0x827565}))
    letters.position.set(-.28,17.85,4.585);group.add(letters)
    const names=canvasMap(1024,768,c=>{
      const labels=[['土木工程学院','School of Civil Engineering'],['地球科学与环境工程学院','Faculty of Geosciences and Environmental Engineering'],['校 史 馆','University History Museum']]
      for(const [j,[name,en]] of labels.entries()){
        c.font='bold 85px "PingFang SC",KaiTi,sans-serif'
        c.fillStyle='#453c37';c.fillText(name,22,119+224*j,984)
        c.fillStyle='#f5efe2';c.fillText(name,18,113+224*j,984)
        c.font='32px Arial,sans-serif';c.fillText(en,20,164+224*j,984)
      }
    })
    const plaque=new T.Mesh(new T.PlaneGeometry(3.96,5.28),new T.MeshStandardMaterial({map:names,alphaTest:.35,emissive:0x383531}))
    plaque.position.set(3.33,12.05,2.23);group.add(plaque)
  })
  local(0,42.96,-Math.atan2(1.25,56.5),()=>{
    panel(-5.85,19.62,0,50.2,1.24,1.9)
    box(-5.85,20.29,0,50.2,.11,1.96,coping)
    for(const [first,dir,count] of [[left,-1,8],[right,1,12]])for(let i=0;i<count;i++){
      const x=first+dir*i*pitch
      panel(x,9.65,0,.49,18.76,1.88)
      box(x,.23,0,.51,.46,1.93,plinth)
      block(x,0,.51,1.93)
    }
  })

  // Garden stair and open-sided link at the right end of the rear bridge.
  local(0,0,.025,()=>{
    panel(22.87,11.05,-30,2.1,22.1,4.68)
    block(22.87,-30,2.1,4.68)
    for(let j=0;j<6;j++)panel(21.8,1.86+j*3.6,-30,.09,3.1,3.69,windows,.125,.5)
    box(22.87,22.19,-30,2.28,.18,4.91,coping)
    for(let i=0;i<5;i++){
      const z=26.8+i*2.46
      panel(21.98,9.76,z,.93,19.52,.16)
      block(21.98,z,.93,.16)
      for(let j=1;j<5;j++){
        const y=j*storey+.34
        box(22.04,y,z+1.19,.53,.66,1.22,alum)
        for(let l=0;l<5;l++)box(21.76,y-.22+l*.11,z+1.19,.04,.035,1.13,steel)
      }
    }
    panel(21.66,19.34,31.72,.3,.57,10.05)
  })
  const roof=[[-26,2],[23,3.25],[23,24.28],[-32,24.28]]
  roofSlab(roof,9.82,.35,roofFinish)
  for(let i=0;i<4;i++){
    const [x,z]=roof[i],[u,v]=roof[(i+1)%4]
    box((x+u)/2,10.23,(z+v)/2,Math.hypot(x-u,z-v),.28,.2,alum,Math.atan2(z-v,u-x))
  }
  for(const x of [-13,13]){
    box(x,10.35,11,1.15,.38,13.8,alum)
    for(let j=0;j<9;j++)box(x,10.58,5+j*1.5,1.05,.1,1.24,'#7b878c')
  }
  box(0,8.72,13.76,27.2,2.37,20.7,glass)
  // Shade the two covered paths between the pavilion and the classroom wings.
  for(const side of [-1,1]){
    for(const z of [3.72,13.63,23.65]){
      const end=side<0?-18.4-.347*z:22.94-.025*z
      panel((side*13.7+end)/2,9.37,z,Math.abs(end)-13.7,.94,.38)
      const x=end-side*.65
      panel(x,4.61,z,.44,9.22,.42)
      block(x,z,.44,.42)
    }
  }
  for(const x of [-13.61,13.61]){
    box(x,4.91,13.97,.11,9.82,20.95,glass)
    for(let i=0;i<21;i++)box(x,4.91,3.63+i*1.03,.18,9.82,.044,steel)
    for(let i=1;i<7;i++)box(x,i*1.4,13.97,.18,.061,20.93,steel)
  }
  box(0,4.91,3.14,27.25,9.82,.17,glass)
  for(let i=-13;i<=13;i++)box(i*1.01,4.91,3.05,.046,9.82,.13,steel)
  for(let i=1;i<7;i++)box(0,i*1.4,3.05,27.22,.07,.12,steel)
  box(0,9.57,3.02,27.3,.55,.19,alum)
  for(const s of [-1,1]){
    const x=s*13.65
    box(x,4.91,3.32,.15,9.82,.62,steel)
    box(x,4.91,24.35,.16,9.82,.32,steel)
  }

  // Two open levels across the rear court (design photos 44 and 46).
  for(const [x,z,u,v] of [[-8,-37.7,13.8,-29.8],[13.8,-29.8,28,-30.5]]){
    const length=Math.hypot(u-x,v-z)
    local((x+u)/2,(z+v)/2,Math.atan2(z-v,u-x),()=>{
      for(const y of [5,10]){
        panel(0,y-.42,0,length+.2,.84,2.9)
        for(const s of [-1,1])rail(0,y,s*1.34,length)
      }
      for(let j=0;j<3;j++){
        const a=length*(j/3-.5)
        for(const s of [-1,1]){
          panel(a,4.95,s*1.22,.33,9.9,.42)
          block(a,s*1.22,.33,.42)
        }
      }
    })
  }
  kit.atSite(museumPlan,()=>{
    buildMuseum(kit)
    museumFront(kit,glass)
  })
}

// Courtyard elevation at the May 2026 reopening (dag.swjtu.edu.cn/info/1221/6841.htm).
function museumFront({box,group,mat,sign,cylinder,block},glass){
  const {granite}=thirdFinishes()
  const unit=METRES*museumPlan.scale, frame='#233039', bronze='#80553b'
  const bay=2.335/2
  box(0,9.77,43.27,37,1.05,.3,'#bfc7cb')
  box(0,9.23,43.31,37,.09,.17,frame)
  box(0,6.6,43.22,4.67,5.24,.12,glass)
  for(const s of [-1,1]){
    box(s*10.41,4.61,43.23,16.15,9.22,.1,glass)
    for(let j=2;j<=15;j++)box(s*j*bay,4.61,43.29,.038,9.22,.065,frame)
    box(s*2.37,3.68,43.75,.16,.56,1.6,bronze)
    for(let j=1;j<=6;j++)box(s*10.41,j*1.317,43.285,16.15,.05,.05,frame)
  }
  for(let j=-1;j<=1;j++)box(j*bay,6.6,43.29,.038,5.24,.065,frame)
  for(let j=4;j<=6;j++)box(0,j*1.317,43.285,4.67,.04,.05,frame)
  for(let j=0;j<15;j++)box(7*bay,6.64+j*.086,43.315,bay*6,.05,.085,'#96a0a3')
  for(let j=-18;j<=18;j++)box(j,9.77,43.43,.027,1.04,.026,'#828c94')
  for(const y of [10.43,10.59])box(0,y,43.21,37,.047,.053,alum)
  for(let i=-12;i<=12;i++)box(i*1.51,10.41,43.21,.04,.46,.04,steel)
  // Projecting stone return, inset ground-floor glazing and flush side doors.
  const stone=box(15.09,5.9,43.87,6.83,6.66,1.25,granite)
  block(15.09,43.76,6.83,1.52)
  for(let i=1;i<=7;i++)box(11.675+i*.854,5.9,44.5,.021,6.66,.023,'#767779')
  for(let i=1;i<=5;i++)box(15.09,2.57+i*1.11,44.5,6.83,.03,.023,'#767779')
  stone.geometry=stone.geometry.clone()
  const {uv,normal}=stone.geometry.attributes
  for(let i=0;i<uv.count;i++){
    uv.setX(i,uv.getX(i)*(normal.getX(i) ? .125 : 2))
    uv.setY(i,uv.getY(i)*(normal.getY(i)?.375:1.5))
  }
  box(15.09,1.285,44.14,6.83,2.57,.63,glass)
  for(let j=0;j<6;j++)box(14.25+j*.846,1.285,44.47,.05,2.57,.08,frame)
  box(12.96,1.285,44.42,2.57,2.57,.16,'#a7a9a6')
  for(const s of [-1,1]){
    box(12.96+s*.625,1.235,44.51,1.23,2.47,.05,'#c5c5c1')
    box(12.96+s*.083,1.04,44.556,.033,.25,.054,frame)
  }

  // Draw the concentric reveals in metres. atSite scales X and Z but leaves Y alone.
  const spring=3.03, radius=3.26, head=3.96
  for(const s of [-1,1]){
    block(s*2.84,43.76,.65,1.31)
    box(s*2.38,1.68,43.17,.16,3.36,.08,frame)
  }
  box(0,3.67,43.58,4.86,.62,.12,frame)
  function arch(shape,front,color){
    const geometry=new T.ExtrudeGeometry(shape,{depth:front-43.04,bevelEnabled:false,curveSegments:24})
    const mesh=new T.Mesh(geometry,mat(color))
    mesh.scale.x=1/unit
    mesh.position.z=43.04
    group.add(mesh)
  }
  for(const [outer,inner,z,tint] of [[4.12,3.91,44.39,'#f6efe6'],[3.91,3.67,44.2,'#e9ded2'],
    [3.67,3.44,44.01,'#f4eadd'],[3.44,radius,43.85,bronze]]){
    const ring=new T.Shape()
    ring.moveTo(outer,0);ring.lineTo(outer,spring)
    ring.absarc(0,spring,outer,0,Math.PI)
    ring.lineTo(-outer,0);ring.lineTo(-inner,0)
    ring.absarc(0,spring,inner,Math.PI,0,true)
    ring.lineTo(inner,0)
    arch(ring,z,tint)
  }
  const panel=new T.Shape(), start=Math.asin((head-spring)/radius)
  panel.absarc(0,spring,radius,start,Math.PI-start)
  arch(panel,43.69,'#f3e9df')
  const badge=new T.Mesh(new T.PlaneGeometry(shieldWidth(.86)/museumPlan.scale,.86),universityShield())
  badge.position.set(0,5.71,43.705)
  group.add(badge)
  sign('校史博物馆',0,4.85,43.705,4.14,.97,'#714329').scale.x/=unit
  box(0,4.04,44.27,5.26,.13,1.38,bronze)
  box(0,4.06,44.99,5.27,.064,.07,'#d6b787')
  for(const x of [-1.8,-.6,.6,1.8])cylinder(x,3.97,44.68,.083,.083,.018,'#fff9dc',12)
}
