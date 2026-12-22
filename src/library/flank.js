import {towerPoint,towerScale,towerTurn,podiumEdge,podiumFoot,podiumEnd,floorHeight,sideCurve} from './layout.js'
import {canvasMap,rng} from '../kit.js'
import {MeshStandardMaterial} from 'three'

// Left when facing the main entrance. Only this wing has the long dark
// podium and the external stair visible from the parking area.
const stone='#cdd1d1',joint='#929b9e',steel='#bcc8ce',shade='#465660'
const basalt='#555559',sill='#888f94',coping='#696c70'
const point=(x,z)=>towerPoint(1,x,z)

// The shared atlas depicts four bays. A narrow sash uses just one light,
// excluding the painted mullions where there is already a physical frame.
function singlePane(mesh,column=3){
  const geometry=mesh.geometry=mesh.geometry.clone()
  const uv=geometry.attributes.uv
  for(let i=0;i<uv.count;i++)uv.setXY(i,column*.25+.019+uv.getX(i)*.222,.28+uv.getY(i)*.235)
  return mesh
}

// One continuous window map keeps the 14 large panes independent of the
// upper wing's four-pane atlas. Physical mullions supply the fine divisions.
function lowerGlass(){
  const map=canvasMap(896,384,c=>{
    const random=rng(7185)
    const sky=c.createLinearGradient(0,0,0,384)
    sky.addColorStop(0,'#8c9aa3');sky.addColorStop(.29,'#657582')
    sky.addColorStop(.61,'#4c5c60');sky.addColorStop(1,'#344447')
    c.fillStyle=sky;c.fillRect(0,0,896,384)
    for(let j=0;j<12;j++)for(let i=0;i<14;i++){
      const x=i*64,y=j*32
      c.fillStyle=(i+j)%7===0?'#dce8f223':'#1a25291d'
      c.fillRect(x,y,64,32)
      if(j%4===0){
        c.fillStyle='#24303360';c.fillRect(x,y,64,12)
        c.fillStyle='#f5ecdf55';c.fillRect(x,y+11,64,2)
      }else if(random()<.23){
        c.fillStyle='#e0d7b944';c.fillRect(x,y,64,11+random()*15)
      }
    }
  })
  return new MeshStandardMaterial({name:'幕墙',map,roughness:.23,metalness:.21,emissive:0x181818,emissiveMap:map})
}

// In the same local frame as the lake-facing wall in buildTower. The two
// slit windows are one panel wide and six panels apart, with individual sills.
export function sideTower({B,C,glass,top,height}){
  const x=62.44,start=20.42,dz=.69,dy=1.86,base=height-11*dy
  const slot=(i,j)=>(i===6||i===12)&&(j===1||j===3||j===4||j===6||j===7||j===9||j===10)
  // The stone return owns the corner. Stop both the backing and the last
  // panel at its inner edge so neither shares an exposed face with it.
  const end=start-20*dz,returnDepth=.28,inner=end+returnDepth
  B(x-.65,(height+base)/2,(start+inner)/2,.37,height-base,start-inner,shade)
  for(let i=0;i<20;i++){
    const depth=i===19?dz-returnDepth:dz
    const z=start-i*dz-depth/2
    for(let j=0;j<11;j++){
      if(i>=15&&j>=5)continue
      const y=height-(j+.5)*dy
      if(slot(i,j)){
        singlePane(B(x-.28,y,z,.075,dy,dz,glass[j%2?2:0]),j%2?3:0)
        B(x-.23,y,z,.047,dy,.027,steel)
        B(x-.23,y+dy/2,z,.05,.052,dz,steel)
        if(!slot(i,j+1))B(x-.11,y-dy/2,z,.32,.092,dz,sill)
        continue
      }
      B(x-.14,y,z,.28,dy-.023,depth-.009,[stone,'#c9cece','#c7cccb','#cfd3d2'][(i+j*3+i*j)%4])
    }
  }
  B(x-.27,base/2,15.2,.54,base,10.44,stone)
  for(let i=1;i<15;i++)B(x,base/2,start-i*dz,.012,base,.016,joint)
  for(let j=1;j<=10;j++)B(x,base-j*dy,15.2,.014,.022,10.44,joint)
  // Close the return into the upper reading room. Leave daylight between
  // this wall and the detached lake screen, crossed by a short stone tie.
  B(59.1,34.51,end+returnDepth/2,6.68,9.58,returnDepth,stone)
  B(59.39,34.51,8.36,5.42,9.58,3.12,shade)
  B(62.31,34.55,21.35,.57,.77,1.88,stone)
  B(61.2,31.42,21.51,.12,3.3,.77,shade)
  singlePane(B(61.28,31.42,21.51,.08,3.03,.55,glass[1]))
  B(61.33,31.42,21.51,.04,3.03,.023,steel)
  for(let j=0;j<42;j++)B(62.75,.53+j*1.01,22.44,.02,.022,.48,joint)
  for(let i=0;i<10;i++)B(59.95,21+i*2.08,22.075,5.5,.025,.042,joint)
  // Three cylindrical posts along the outer edge. Round after the local
  // transform, which stretches the cross section of the stone tower.
  for(const u of [57.5,62.18])for(const z of [19.04,12.84,6.82]){
    const h=top-1.3-height
    C(u,height+h/2,z,.22,.22,h,steel,16).scale.x=1/towerScale
  }
  B(59.95,top-.65,9.12,5.6,1.3,8.04,stone)
  for(const u of [57.42,62.48])B(u,top-.65,17.64,.54,1.3,9.02,stone)
  for(const z of [15.36,17.62,19.88,22.03])B(59.95,top-.7,z,4.54,1.19,.26,steel)
  for(let j=1;j<24;j++)B(62.75,top-.65,5.1+j*.71,.022,1.29,.019,joint)
}

function strip(side,glass,i){
  const {part,w}=side
  for(const [lo,hi] of [[17.96,23.36],[24.58,29.92]]){
    part((lo+hi)/2,hi-lo,.2,glass[3],-.13,w+.033)
    for(let j=0;j<3;j++)part((lo+hi)/2,hi-lo,.13,steel,0,.041,j/3)
    for(const y of [lo+1.52,hi-1.65])part(y,.077,.15,steel)
    if((i===6&&lo>20)||(i===2&&lo<20)){
      const sash=singlePane(part(lo+.75,1.44,.063,glass[1],.135,w/3-.06,.5))
      sash.rotation.order='YXZ';sash.rotation.x=-.27
    }
  }
  part(23.97,1.22,.41,stone,-.06,w+.03)
  part(30.67,1.5,.41,stone,-.06,w+.03)
  part(23.52,.1,.14,shade,.12)
  for(let j=0;j<4;j++)for(const y of [24,30.67])part(y,1.16,.032,joint,.15,.018,j/4)
}

function podium({ribbon,slab,glass}){
  const top=18.45,lo=1.29,hi=16.45,panes=14,window=lowerGlass()
  // The outer wall bows slightly into the planting strip. Each bay shares
  // endpoints with the coping, the collision edge and the slab below it.
  const edge=[podiumEdge(0),...Array.from({length:panes+1},(_,i)=>podiumEdge(.11+.77*i/panes)),podiumEdge(1)]
  const sides=edge.slice(1).map((p,i)=>ribbon(...edge[i],...p))
  for(const [j,side] of sides.entries()){
    const {part,w}=side,i=j-1
    side.barrier(-.87,1.75)
    part(top+.028,.105,.51,coping,-.23,w+.014)
    if(i<0||i===panes){
      part(top/2,top,.48,basalt,-.24,w+.01)
      for(let n=1;n<12;n++)part(top*n/12,.028,.024,'#393d40')
      for(const t of [1/3,2/3])part(top/2,top,.022,'#393d40',0,.015,t)
      continue
    }
    part((top+hi)/2,top-hi,.48,basalt,-.24,w+.01)
    part(lo/2,lo,.48,coping,-.24,w+.01)
    part((top+hi)/2,top-hi,.022,'#393d40',0,.015,0)
    const pane=part((hi+lo)/2,hi-lo,.14,window,-.35)
    const uv=(pane.geometry=pane.geometry.clone()).attributes.uv
    for(let k=0;k<uv.count;k++)uv.setX(k,(i+uv.getX(k))/panes)
    part((hi+lo)/2,hi-lo,.24,steel,-.167,.054,0)
    for(let row=0;row<=12;row++)part(lo+(hi-lo)*row/12,.082,.21,steel,-.172)
    for(const y of [6.27,11.39,15.19])part(y,.23,.25,sill,-.2)
    if(i===0||i===panes-1)part((hi+lo)/2,hi-lo,.44,steel,-.21,.08,i===0?0:1)
    if(i===1||i===2||i===7||i===10||i===12){
      const pane=singlePane(part(12.77,1.21,.09,glass[3],-.02,w-.065),i%4)
      pane.rotation.order='YXZ';pane.rotation.x=-.31
      part(12.18,.047,.081,steel,.164,w-.057)
    }
  }
  const a=edge[0],b=edge.at(-1),end=point(64.16,podiumEnd),start=point(64.16,10.18),corner=point(62.36,10.18)
  const bow=Array.from({length:9},(_,i)=>sideCurve(i/8,-.17))
  const plan=depth=>[...sides.map(side=>side.xy(0,-depth)),sides.at(-1).xy(1,-depth),...bow,corner,start,end]
  slab(plan(.2),top-.015,.52,coping)
  slab(plan(.41),floorHeight,.54,basalt)
  for(const [u,v] of [[b,bow[0]],[corner,start],[start,end],[end,a]]){
    const wall=ribbon(...u,...v)
    wall.part(top/2,top,.28,basalt,0,wall.w+.04)
    wall.barrier(0,.28)
    for(let j=1;j<12;j++)wall.part(top*j/12,.028,.295,'#393d40')
    const count=Math.ceil(wall.w/1.06)
    for(let i=1;i<count;i++)wall.part(top/2,top,.296,'#3e4044',0,.014,i/count)
  }
  const rear=ribbon(...corner,...point(62.36,podiumEnd))
  rear.part((top+floorHeight)/2,top-floorHeight,2.72,basalt,-1.29)
  const parapet=ribbon(...b,...bow[0])
  parapet.part(top+.23,.48,.42,sill)
  for(const t of [.23,.47,.71]){
    const [x,z]=parapet.xy(t,-2.4)
    const p=ribbon(x,z,...parapet.xy(t,-9.5))
    p.part(top+.006,.046,.045,'#757a7b')
  }
  // Short sloping cheek and five parallel stainless rails returning across
  // the dark end pier beside the lowest stair flight (visible at 12.5 s).
  const {xy,w}=sides[0]
  const low=xy(0,.52),high=xy(2.27/w,.52),tip=xy(1,.52)
  const slope=ribbon(...low,...high),flat=ribbon(...high,...tip)
  for(const run of [slope,flat]){
    run.barrier(-.23,.67)
    const rise=run===slope?1.22:0
    const top=1.67-rise/2
    const wall=run.part(top/2,top,.65,basalt,-.22)
    const g=wall.geometry=wall.geometry.clone(),p=g.attributes.position
    for(let i=0;i<p.count;i++)if(p.getY(i)>0)p.setY(i,.5+p.getX(i)*rise/top)
    g.computeVertexNormals()
    for(let j=0;j<5;j++){
      const bar=run.part(top+.18+j*.25,j===4?.074:.04,.049,steel,0,Math.hypot(run.w,rise))
      bar.rotation.order='YXZ';bar.rotation.z=Math.atan2(rise,run.w)
    }
    for(const t of run===slope?[0,.5]:[0,1])run.part(top+(t-.5)*rise+.58,1.18,.045,steel,0,.045,t)
  }
}

// The stair runs across the end of the podium. Use the same stations for
// stepping, handrails and walking, including the two pauses in the climb.
const endZ=podiumEnd+1.21,foot=podiumFoot,stepWidth=2.12
const flights=[[0,2.14,12],[2.71,5.19,14],[5.76,7.9,12]]
export const stairPoint=(d,z=0)=>point(foot-d/towerScale,endZ+z)
const [ox,oz]=stairPoint(0),ca=Math.cos(towerTurn),sa=Math.sin(towerTurn)
const along=(x,z)=>(ox-x)*ca+(z-oz)*sa
const across=(x,z)=>(x-ox)*sa+(z-oz)*ca
function exteriorStair({box:B,cylinder:C,floor,block},{stainless,glass}){
  const at=stairPoint
  const angle=towerTurn,dh=floorHeight/38
  function box(d,y,z,w,h,t,m){
    const [x,v]=at(d,z)
    return B(x,y,v,w,h,t,m,angle)
  }
  function rail(a,b,low,high,z){
    for(const [y,t] of [[.23,.04],[.48,.04],[.73,.04],[1.01,.068]]){
      const bar=box((a+b)/2,(low+high)/2+y,z,Math.hypot(b-a,high-low),t,t*.72,stainless)
      bar.rotation.order='YXZ';bar.rotation.z=-Math.atan2(high-low,b-a)
    }
    const n=Math.ceil((b-a)/.83)
    for(let j=0;j<n;j++){
      const [x,v]=at(a+j*(b-a)/n,z)
      C(x,low+(high-low)*j/n+.48,v,.024,.024,1.08,stainless,8)
    }
  }
  floor((x,z)=>{
    if(x<ox-10||x>ox+1)return null
    const d=along(x,z),u=across(x,z)
    if(Math.abs(u)>stepWidth/2||d<0||d>9.45)return null
    let y=0
    for(const [a,b,n] of flights)y+=n*dh*Math.min(1,Math.max(0,(d-a)/(b-a)))
    return y
  },[0,9.45].flatMap(d=>[at(d,-stepWidth/2),at(d,stepWidth/2)]))
  let y=0
  for(const [i,[a,b,n]] of flights.entries()){
    const lo=y,tread=(b-a)/n,next=flights[i+1]?.[0]??9.45
    for(let j=0;j<n;j++){
      y+=dh
      box(a+(j+.5)*tread,y/2-.035,0,tread,y+.07,stepWidth,basalt)
      box(a+j*tread,y-.023,0,.023,.048,stepWidth,sill)
    }
    box((b+next)/2,y/2-.035,0,next-b,y+.07,stepWidth,basalt)
    for(const z of [-1.04,1.04]){
      rail(a,b,lo,y,z);rail(b,next,y,y,z)
    }
  }
  for(const z of [-1.04,1.04])block(...at(4.725,z),9.45,.09,angle)
  box(-1.12,.003,0,2.24,.022,2.88,sill)
  for(let i=1;i<4;i++)box(-.56*i,.015,0,.015,.005,2.88,shade)
  // The landing returns to the tower above the lakeside passage. Only the
  // end wall and its green spandrel reach the ground beside the steps.
  const back=(foot-62.35)*towerScale
  box((back+9.45)/2,floorHeight-.26,0,back-9.45,.52,2.36,stone)
  box((back+9.45)/2,9.59,0,back-9.45,.22,2.36,sill)
  for(const z of [-1.09,1.09])box((back+9.49)/2,7.92,z,back-9.49,3.2,.16,stone)
  box(9.58,3.14,.51,.32,6.28,3.14,'#70aaa0')
  block(...at(9.58,.51),.32,3.14,angle)
  for(let j=1;j<4;j++)box(9.4,1.56*j,.51,.05,.029,3.14,'#567f7b')
  for(const z of [1.06,2.06])box(9.4,3.14,z,.05,6.28,.026,'#567f7b')
  singlePane(box(9.47,7.94,0,.13,3.24,stepWidth,glass[0]),0)
  for(const y of [6.39,8.87,9.47])box(9.38,y,0,.07,.066,stepWidth,steel)
  for(const z of [-1,0,1])box(9.38,7.94,z,.06,3.24,.057,steel)
  for(const z of [-.12,.12])box(9.32,7.53,z,.095,.69,.042,stainless)
  box(9.1,9.62,0,.88,.16,stepWidth+.12,sill)
}

export function buildFlank(kit,materials){
  const {ribbon,glass}=materials
  for(let i=0;i<8;i++)strip(ribbon(...sideCurve((i+1)/8),...sideCurve(i/8)),glass,i)
  podium(materials)
  exteriorStair(kit,materials)
}
