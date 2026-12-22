import * as T from 'three'
import {canvasMap,planGeometry,indexedGeometry,rod as beam,surface} from './kit.js'
import {groundTools,ribbon,roundPaving,soften} from './ground.js'
import {arcSteps} from './ground-lines.js'
import {localUnits, METRES} from './scale.js'
import {mainTrack,southTrack,trackKerb,trackLaneWidth,trackStraight,sportsPoint} from './sports-layout.js'

const pi = Math.PI, tau = 2*pi
const white='#f1f0e8', alloy='#bac9cd', slate='#73858d', dark='#2d424c'
const windowBlue='#4a6976', ivory='#dee1d9', paved='#b8b6aa', red='#b14f39'
const signs='#f9eacf', accent='#8d3c33'

function prism(k,points,base,top,m,hole) {
  return k.mesh(planGeometry(points,top-base,hole),m,0,base)
}
function segment(k,a,b) {
  const dx=b[0]-a[0], dz=b[1]-a[1], yaw=-Math.atan2(dz,dx), w=Math.hypot(dx,dz)
  function xy(t,n) {return [a[0]+dx*t-n*dz/w,a[1]+dz*t+n*dx/w]}
  function wall(y,h,d,m,n=0,width=w,t=.5) {
    const [x,z]=xy(t,n)
    return k.box(x,y,z,width,h,d,m,yaw)
  }
  function collision(depth,n) {
    const [x,z]=xy(.5,n)
    k.block(x,z,w+.12,depth,yaw)
  }
  return {xy,wall,collision,w}
}
function quad(k,vertices,m) {
  const g=indexedGeometry({position:vertices.flat()},[0,1,2,2,3,0,0,2,1,2,0,3])
  // Double skin with independent normals for the fabric canopy.
  const flat=g.toNonIndexed()
  flat.computeVertexNormals()
  return k.mesh(flat,m)
}

function paint(k,w,d,y,shape,render,size=2048) {
  const scale=size/Math.max(w,d)
  const mat=new T.MeshStandardMaterial({
    map:canvasMap(Math.round(w*scale),Math.round(d*scale),(c,width,height)=>{
      c.translate(width/2,height/2)
      c.scale(scale,scale)
      c.lineCap='round'
      c.lineJoin='round'
      render(c)
    }),
    roughness:.98
  })
  if(!shape) {
    const g=new T.PlaneGeometry(w,d)
    g.rotateX(-pi/2)
    return k.mesh(g,mat,0,y)
  }
  const g=new T.ShapeGeometry(shape,40), p=g.attributes.position, uv=g.attributes.uv
  for(let i=0;i<p.count;i++) uv.setXY(i,.5+p.getX(i)/w,.5+p.getY(i)/d)
  g.rotateX(-pi/2)
  return k.mesh(g,mat,0,y)
}
function arc(c,x,z,r,a=0,b=tau,fill=false) {
  c.beginPath()
  c.arc(x,z,r,a,b)
  if(fill)c.fill()
  else c.stroke()
}
const trackRim=trackKerb+8*trackLaneWidth
const trackScale=localUnits(mainTrack.name)
const trackLength=2*(trackStraight+trackRim)+.3, trackWidth=2*trackRim+.3

function ovalShape(straight,r) {
  const shape=new T.Shape()
  shape.moveTo(-straight,-r)
  shape.lineTo(straight,-r)
  shape.absarc(straight,0,r,-pi/2,pi/2,false)
  shape.lineTo(-straight,r)
  shape.absarc(-straight,0,r,pi/2,pi*1.5,false)
  shape.closePath()
  return shape
}
function track(c,halfLength,halfWidth,turfInfield) {
  function oval(r,fill=false) {
    c.beginPath()
    c.moveTo(-trackStraight,-r)
    c.lineTo(trackStraight,-r)
    c.arc(trackStraight,0,r,-pi/2,pi/2)
    c.lineTo(-trackStraight,r)
    c.arc(-trackStraight,0,r,pi/2,pi*1.5)
    c.closePath()
    if(fill)c.fill()
    else c.stroke()
  }
  c.fillStyle='#b15b4a'
  c.fillRect(-trackLength/2,-trackWidth/2,trackLength,trackWidth)
  c.strokeStyle='#f5d9c3'
  c.lineWidth=.089
  for(let i=0;i<=8;i++) oval(trackKerb+trackLaneWidth*i)
  if(turfInfield){
    c.fillStyle='#49834e'
    oval(trackKerb-.09,true)
  }
  c.fillStyle='#f7e8cd'
  c.font='bold 0.64px sans-serif'
  c.textAlign='center'
  c.textBaseline='middle'
  for(let i=0;i<8;i++) {
    const r=trackKerb+trackLaneWidth*(i+.5)
    c.fillText(String(i+1),trackStraight-2.83,r)
    c.fillRect(trackStraight-2,r-trackLaneWidth/2,.105,trackLaneWidth)
    for(const x of [-25,-11,3,17]) c.fillRect(x,r-.32,.085,.32)
    c.save()
    c.translate(-trackStraight,0)
    c.rotate(i*.18)
    c.fillRect(-.07,r-trackLaneWidth/2,.12,trackLaneWidth)
    c.restore()
  }
  for(let i=0;i<14;i++) {
    c.fillStyle=i%2?'#609d58':'#589453'
    c.fillRect(-halfLength+i*halfLength/7,-halfWidth,halfLength/7+.02,2*halfWidth)
  }
  c.strokeStyle=c.fillStyle='#fcf6dc'
  c.lineWidth=.144
  c.strokeRect(-halfLength,-halfWidth,2*halfLength,2*halfWidth)
  c.fillRect(-.08,-halfWidth,.16,2*halfWidth)
  arc(c,0,0,6.14)
  arc(c,0,0,.2,0,tau,true)
  for(const s of [-1,1]) {
    c.save()
    c.scale(s,1)
    c.strokeRect(halfLength-11,-11.9,11,23.8)
    c.strokeRect(halfLength-4,-5.9,4,11.8)
    arc(c,halfLength-7.4,0,.17,0,tau,true)
    arc(c,halfLength-7.4,0,5.91,pi*.71,pi*1.29)
    arc(c,halfLength,-halfWidth,.71,pi/2,pi)
    arc(c,halfLength,halfWidth,.71,pi,pi*1.5)
    c.restore()
  }
  // Fine material variation in turf and rubber, baked once into the map.
  let seed=33
  const rng=()=>((seed=Math.imul(48271,seed)>>>0)/4294967296)
  for(let i=0;i<64000;i++) {
    c.fillStyle=i%2?'#2446331f':'#fffff614'
    c.fillRect((rng()-.5)*trackLength,(rng()-.5)*trackWidth,.095,.09)
  }
}

const trackLocal=points=>points.map(point=>point.map(value=>value/trackScale))

function athleticsSurface(k,apron,fieldLength,fieldWidth,turfInfield=false) {
  prism(k,trackLocal(apron),-.12,.019,'#b15b4a')
  paint(k,trackLength,trackWidth,.035,ovalShape(trackStraight,trackRim),
    c=>track(c,fieldLength/2/trackScale,fieldWidth/2/trackScale,turfInfield))
}

function stadium(world) {
  const {x,z,angle,name}=mainTrack
  const k=world.kit(x,z,-angle,name)
  const {box:B,cylinder:C,block}=k
  athleticsSurface(k,[[-53,4],[-52,-5],[-49,-14],[-44,-21],[-36,-27],[-26,-32],[-15,-35],[-4,-36],
    [14,-36],[22,-34.5],[32,-31],[41,-26],[48,-19],[52,-12],[54,-4],[54,4],[55.5,20],
    [46,26],[38,30.5],[28,34],[16,36.5],[3,37.5],[-13,36.5],[-25,34],[-35,30],[-44,25],[-51,19],[-56,12]],60,39)
  const goal=30/trackScale
  for(const s of [-1,1]) {
    for(const j of [-1,1]){
      B(s*goal,1.13,j*3.14,.12,2.26,.12,white)
      B(s*(goal+.84),.07,j*3.14,1.81,.139,.12,white)
      beam(k,[s*goal,2.24,j*3.14],[s*(goal+1.73),.08,j*3.14],.052,white)
    }
    B(s*goal,2.25,0,.129,.134,6.41,white)
    B(s*(goal+1.73),.074,0,.089,.11,6.41,alloy)
    block(s*(goal+1.73),0,.11,6.3)
    for(let j=-13;j<=13;j++)beam(k,[s*goal,2.22,j*.231],[s*(goal+1.73),.085,j*.231],.011,ivory)
    for(let j=1;j<10;j++) B((goal+j*.173)*s,2.22-j*.214,0,.018,.021,6.31,ivory)
    // Slim floodlights outside the turns.
    for(let end of [-1,1]) {
      const x=s*53/trackScale,z=end*23/trackScale
      C(x,7.85,z,.12,.27,15.7,slate,12)
      C(x,.37,z,.49,.54,.76,alloy)
      block(x,z,.8,.8)
      B(x,15.93,z,3.76,1.47,.28,dark)
      for(let i=-2;i<=2;i++)for(const y of [15.59,16.23]) B(x+i*.71,y,z-end*.153,.61,.52,.12,signs)
    }
  }
  // Segmented tribune, sweeping around the two bends, with a folded membrane roof.
  const front=trackLocal([[-66,20],[-55,26],[-44,31],[-33,35],[-22,37],[-11,38],[0,38],
    [12,37.7],[24,36.7],[35,34.7],[47,31],[57,26.8],[67,21]])
  const rear=trackLocal([[-63,32],[-53,40],[-43,46],[-31,51],[-20,56],[-9,59],[4,60],
    [16,59],[28,57],[39,54],[50,48],[60,42],[69,32]])
  const palette=['#3b6c88','#4d819c','#993940','#aa4a4b','#c59c64','#c5a77d']
  for(let i=0;i<12;i++){
    const left=front[i], right=front[i+1], backL=rear[i], backR=rear[i+1]
    const band=segment(k,left,right)
    const zone=i<6?i:11-i
    const rearDepth=Math.abs(backL[1]+backR[1]-left[1]-right[1])/2
    band.collision(rearDepth,rearDepth/2)
    for(let r=0;r<9;r++) {
      const f=(r+.5)/9
      const v=segment(k,left.map((a,j)=>a*(1-f)+backL[j]*f),right.map((a,j)=>a*(1-f)+backR[j]*f))
      const y=.65+r*.5
      v.wall(y*.5,y,rearDepth/9+.12,ivory,0,v.w+.05)
      const color=palette[zone]
      v.wall(y+.135,.23,.46,color,-.07,v.w-.86)
      v.wall(y+.344,.36,.096,color,.159,v.w-.86)
      v.wall(y+.158,.036,.42,slate,-.075,.67,.944)
    }
  }
  // The membrane folds have their own spacing, independent of the seating bays.
  const lip=trackLocal([[-71.8,24.6],[-60.3,27.6],[-52.1,29.9],[-43.8,31.8],[-34.2,34.2],[-23.2,35.8],[-13.2,36.9],[-3.2,37.3],
    [6.7,37.6],[16.5,37.3],[26.6,36.4],[36.6,35.1],[47.7,33.2],[55.6,31.2],[63.3,28.6],[75.6,26]])
  const hem=trackLocal([[-71.8,24.6],[-65.7,33.3],[-61.7,35],[-59.8,39.6],[-54.9,40],[-53.1,45],[-45.9,45.5],[-42,51.9],[-34.6,50.8],
    [-30.1,57.4],[-23,54.7],[-18,61],[-10.8,57.3],[-5,63],[1.4,58.2],[7.9,63.3],[14,57.7],
    [20.8,61.7],[26,55.6],[33.4,58.3],[38.1,51.9],[45.5,52.9],[49.5,46.7],[56.3,46.8],[58.3,41.6],[62.6,40.5],
    [64.6,36.6],[68.6,34.6],[75.6,26]])
  const edge=hem.map(([x,z],i)=>{
    const t=i===0?0:i===hem.length-1?lip.length-1:(i+1)/2,j=Math.min(Math.floor(t),lip.length-2)
    const [u,v]=lip[j].map((a,d)=>a+(lip[j+1][d]-a)*(t-j))
    const inner=[u,i%2?9:8.51,v],outer=[x,i%2?10:8.7,z]
    if(i%2===1){
      const mast=[x,11.21,z]
      C(x,5.59,z,.12,.17,11.18,alloy,10)
      beam(k,mast,inner,.033,ivory)
    }
    beam(k,inner,outer,.081,alloy)
    return [inner,outer]
  })
  for(let i=1;i<edge.length;i++){
    const [a,b]=edge[i-1],[c,d]=edge[i]
    quad(k,[a,c,d,b],i%2?white:'#e5ded0')
    beam(k,a,c,.083,alloy)
    beam(k,b,d,.133,alloy)
  }
  const signZ=55/trackScale
  B(0,6.17,signZ,19.1,2.17,2.36,ivory)
  B(0,6.17,signZ-1.24,18.65,1.85,.18,dark)
  k.sign('西 南 交 通 大 学',0,6.16,signZ-1.37,10.87,1.19,white,null,pi)
  k.finish()
}

const arenaRadius=1.36,arenaAspect=.836

// Profile revolved around the vertical axis and scaled into the hall's ellipse.
function flyingDisc(k,profile,m) {
  const points=profile.map(([r,y])=>new T.Vector2(r,y))
  const shell=new T.LatheGeometry(points,80)
  shell.scale(arenaRadius,1,arenaRadius*arenaAspect)
  return k.mesh(shell,m)
}
function arena(world) {
  const site={x:23.42,z:137.7,angle:.606}
  const k=world.kit(site.x,site.z,-site.angle,'体育馆')
  const cx=0
  const B=(x,y,z,w,h,d,m)=>k.box(x*arenaRadius,y,z*arenaRadius,w*arenaRadius,h,d*arenaRadius,m)
  const C=k.cylinder
  const block=(x,z,w,d)=>k.block(x*arenaRadius,z*arenaRadius,w*arenaRadius,d*arenaRadius)
  const disc=(r,y,h,m)=>{
    const o=C(0,y,0,r*arenaRadius,r*arenaRadius,h,m,80)
    o.scale.z=arenaAspect
    return o
  }
  // The photographed silver dome has a dark raised circular skylight.
  disc(24.7,-.092,.22,paved).userData.surface={role:'plaza'}
  disc(18.3,5.38,10.8,windowBlue)
  disc(18.71,2.16,2.04,ivory)
  disc(18.93,3.23,.31,slate)
  disc(19.3,7.22,2.67,ivory)
  disc(19.5,8.45,.32,alloy)
  disc(21.4,10.37,1.13,ivory)
  disc(23.79,10.99,.84,alloy)
  disc(23.89,11.36,.17,white)
  flyingDisc(k,[[23.75,11.42],[20.5,12.74],[16,14.18],[11.55,15.26],[7.15,15.86],[0,16.04]],'#d4d9d8')
  disc(7.16,16.03,.62,slate)
  flyingDisc(k,[[7.17,16.29],[5.01,16.62],[2.9,16.83],[0,16.95]],'#8e8273')
  const pt=(r,t)=>[r*arenaRadius*Math.cos(t),r*arenaRadius*arenaAspect*Math.sin(t)]
  for(let i=0;i<48;i++){
    const t=i*tau/48, [x,z]=pt(18.46,t)
    const a=pt(18.73,t), b=pt(18.73,t+tau/48)
    segment(k,a,b).collision(1.48,.58)
    C(x,5.22,z,.095,.11,10.42,alloy,8)
    if(i%3===0) {
      const [x1,z1]=pt(19.24,t),[x2,z2]=pt(22.01,t)
      C(x1,4.95,z1,.22,.26,9.97,ivory,10)
      beam(k,[x1,7.45,z1],[x2,10.82,z2],.125,slate)
    }
    if(i%2===0) {
      const p=(r,y)=>[pt(r,t)[0],y,pt(r,t)[1]]
      const line=[p(23.75,11.47),p(20.5,12.79),p(16,14.23),p(11.55,15.31),p(7.15,15.91)]
      for(let j=0;j<4;j++)beam(k,line[j],line[j+1],.045,alloy)
    }
  }
  // Entrance landing with paired balustrades. The exterior stair is climbable.
  B(cx,-.07,-17.93,23,.154,11.8,paved).userData.surface={role:'apron'}
  for(let i=0;i<18;i++) {
    const h=3.38*(i+1)/18
    B(cx,h/2,-23.8+(i+.5)*.41,13.86,h,.41,ivory)
  }
  B(cx,1.69,-13.63,13.86,3.38,5.57,slate)
  B(cx,4.78,-11.67,13.94,2.92,.35,windowBlue)
  B(cx,6.57,-13.76,15.54,.45,5.09,ivory)
  B(cx,6.57,-16.39,14.79,.93,.22,dark)
  k.sign('体 育 馆   ·   G Y M N A S I U M',cx,6.57,-16.54*arenaRadius,9.83,.64,signs,null,pi)
  block(cx,-11.67,13.94,.38)
  for(let i=-5;i<=5;i++)B(cx+1.25*i,4.86,-11.93,.085,2.88,.12,alloy)
  for(const s of [-1,1]) {
    const x=cx+s*6.86
    block(x,-17.52,.16,12.31)
    C(x*arenaRadius,4.77,-16.04*arenaRadius,.23,.23,3.22,white,10)
    beam(k,[x*arenaRadius,.89,-23.8*arenaRadius],[x*arenaRadius,4.28,-16.42*arenaRadius],.063,alloy)
    for(let j=0;j<=6;j++)C(x*arenaRadius,.45+3.38*j/6,(-23.8+7.38*j/6)*arenaRadius,.05,.05,.91,alloy,7)
  }
  k.floor((x,z)=>{
    const u=x/arenaRadius,v=z/arenaRadius
    return Math.abs(u)<6.93&&v>=-23.8&&v<=-11.3?3.38*Math.min(1,(v+23.8)/7.38):null
  },[-6.93,-23.8,6.93,-11.3].map(t=>t*arenaRadius))
  const fromWorld=([x,z])=>sportsPoint({x:0,z:0,angle:-site.angle},x-site.x,z-site.z)
  for(const footprint of [
    [[55,119.6],[68.4,111],[79.6,124.5],[61.1,131.4]],
    [[61.8,134],[81.6,129.4],[88,146.9],[63.5,147]],
    [[63.4,149.4],[88.3,151.9],[87.2,181.1],[58.2,167.3]],
  ]) {
    const outline=footprint.map(fromWorld)
    prism(k,outline,0,8.81,ivory)
    const centre=outline.reduce(([x,z],[u,v])=>[x+u/4,z+v/4],[0,0])
    const peak=[centre[0],11.84,centre[1]]
    for(let i=0;i<4;i++) {
      const a=outline[i],b=outline[(i+1)%4],side=segment(k,a,b)
      side.collision(.82,0)
      side.wall(6.61,1.43,.16,windowBlue,.06)
      side.wall(8.62,.44,.28,alloy)
      for(let distance=1;distance<side.w;distance+=2)side.wall(6.62,1.45,.24,white,0,.127,distance/side.w)
      const u=[a[0],8.81,a[1]],v=[b[0],8.81,b[1]]
      quad(k,[u,v,peak,peak],white)
      beam(k,peak,u,.091,alloy)
    }
  }
  k.finish()
}

function innovation(world) {
  const k=world.kit(-100,150,0,'大学生创新创业教育中心')
  const {box:B,cylinder:C,block}=k
  const auditorium=[[-5.83,5.9],[5.64,-22.15],[18.58,-30.1],[36.84,-20.16],[34.56,-5.8],[32.83,4.29],[15,18.85]]
  const courtyard=[[[12.7,-4.9],[17,-14.58],[21.1,-16.5],[26.5,-14.1],[29.35,-10.73],[28.7,-7.16],[22.1,1.1]],
    [[6.65,6.15],[11.35,-1.25],[19.8,4.1],[14.92,11.94]]]
  const studio=[[-34.8,-14.8],[-25.8,-9.6],[-26.2,21.7],[-8.1,28.4],[-13.4,37.6],[-34.5,30.6]]
  // Round the end of the planted verge back onto the lake sidewalk.
  const plaza=[...soften([[-37,-35],[-21,-38.83],[-21,-40.33],[-24,-40.3]],.74),
    [-24,-41],[-14,-41],[34,-52],[49,-47],[42,13],[30,18],[12,29],[-11,43],[-38,37]]
  prism(k,plaza,-.15,.026,paved).userData.surface={role:'plaza'}
  function body(points,top,hole) {
    prism(k,points,0,top-.18,windowBlue,hole)
    prism(k,points,3.73,4.12,dark,hole)
    prism(k,points,top-.3,top+.23,white,hole)
    for(let i=0;i<points.length;i++) {
      const a=points[i],b=points[(i+1)%points.length],e=segment(k,a,b)
      const n=Math.round(e.w/1.3)
      e.collision(.8,.21)
      e.wall(top-.1,.76,1.43,white,-.58,e.w+.48)
      e.wall(3.87,.27,.71,slate,-.26)
      const glassWall=i===0||i===3||i===6
      if(!glassWall)e.wall((top+4)*.5,top-4,.81,'#d9d6c8',-.48,e.w+.22)
      for(let j=0;j<n;j++){
        const u=(j+.5)/n
        e.wall((top+4)*.5,top-4,.82,ivory,glassWall?-.44:-.64,.092,u)
        e.wall(1.87,3.74,.36,alloy,-.12,.075,u)
        if(j%5===0) {
          const [x,z]=e.xy(u,-.49)
          C(x,1.98,z,.219,.25,3.97,white,10)
        }
      }
      if(i===2||i===5)e.wall((top+4)/2,top-4,1.24,red,-.6,.8,.88)
    }
  }
  body(auditorium,14.6,courtyard)
  body(studio,12.2)
  const lantern=[[9,-21],[18.8,-26],[32,-19],[33.5,-14],[22.8,-19],[13,-16]]
  prism(k,lantern,14.8,16.79,slate)
  prism(k,lantern,16.79,17.09,alloy)
  const entry=segment(k,auditorium[1],auditorium[2])
  entry.wall(3.95,1.21,.34,accent,-.43,12)
  const [signX,signZ]=entry.xy(.5,-.63)
  k.sign('大学生创新创业教育中心',signX,3.96,signZ,11,.86,signs,null,pi+.422)
  const link=segment(k,[-25.5,22.67],[3,12.2])
  link.wall(9.86,4.71,4.56,windowBlue)
  link.wall(12.16,.56,5.1,white)
  link.wall(7.51,.44,5.1,white)
  for(let i=0;i<12;i++)link.wall(9.86,4.63,4.73,white,0,.12,(i+.5)/12)
  for(let j=0;j<3;j++) {
    const z=-12+j*7
    B(-16,.25,z,2.56,.53,4.16,ivory)
    B(-16,.61,z,2.38,.26,3.94,'#54804c')
    B(-17.47,.47,z,.52,.12,3.86,'#98633d')
    block(-16.21,z,3,4.26)
  }
  k.finish()
}

const courtColours={
  west:['#47917b','#b57358','#b57358'],
  yellow:['#416aad','#e6c965'],
  south:['#b57358','#485980','#b9694f'],
}

function course(c,tennis,style) {
  const [border,surface,key]=courtColours[style]
  c.fillStyle=border
  c.fillRect(-10,-17,20,34)
  c.strokeStyle='#fcf8e9'
  c.lineWidth=.102
  if(tennis) {
    c.fillStyle=surface
    c.fillRect(-5.48,-11.89,10.96,23.78)
    c.strokeRect(-5.48,-11.89,10.96,23.78)
    c.strokeRect(-4.115,-11.89,8.23,23.78)
    c.strokeRect(-4.115,-6.4,8.23,12.8)
    c.fillStyle='#fcf8e9'
    c.fillRect(-.05,-6.4,.1,12.8)
    return
  }
  c.fillStyle=surface
  c.fillRect(-7.5,-14,15,28)
  c.strokeRect(-7.5,-14,15,28)
  c.fillStyle='#fcf8e9'
  c.fillRect(-7.5,-.05,15,.1)
  arc(c,0,0,1.8)
  for(const s of [-1,1]){
    c.save()
    c.scale(1,s)
    c.fillStyle=key
    c.fillRect(-2.45,8.21,4.9,5.79)
    c.strokeRect(-2.45,8.21,4.9,5.79)
    arc(c,0,8.21,1.8)
    arc(c,0,12.4,6.74,pi,2*pi)
    c.fillStyle='#fcf8e9'
    for(const side of [-1,1])c.fillRect(6.74*side-.05,12.4,.1,1.6)
    c.restore()
  }
}
function courts(world,site,cells,tennis,style) {
  const name=tennis?'网球场':'篮球场'
  const k=world.kit(site.x,site.z,-site.angle,name)
  let surface
  for(const [u,v,width,length,heading=0] of cells) {
    const sx=width*METRES/20,sz=length*METRES/34
    const c=Math.cos(heading),s=Math.sin(heading)
    const point=(x,z)=>[u*METRES+x*sx*c+z*sz*s,v*METRES+z*sz*c-x*sx*s]
    const B=(x,y,z,w,h,d,m)=>{
      const [a,b]=point(x,z)
      return k.box(a,y,b,w*sx,h,d*sz,m,heading)
    }
    const block=(x,z,w,d)=>k.block(...point(x,z),w*sx,d*sz,heading)
    B(0,-.074,0,20,.184,34,paved)
    const slab=surface?surface.clone():paint(k,20,34,.052,null,c=>course(c,tennis,style),512)
    if(surface)k.group.add(slab)
    else surface=slab
    const [slabX,slabZ]=point(0,0)
    slab.position.set(slabX,.052,slabZ)
    slab.rotation.y=heading
    slab.scale.set(sx,1,sz)
    if(tennis) {
      for(let j=0;j<10;j++)B(0,.14+j*.092,0,12.93,.028,.025,dark)
      B(0,1.01,0,12.93,.062,.062,white)
      for(const side of [-1,1]){
        const [x,z]=point(6.38*side,0)
        k.cylinder(x,.58,z,.065,.065,1.15,dark,8)
      }
      block(0,0,13,.082)
    } else for(const s of [-1,1]) {
      B(0,.25,s*14.73,.83,.45,1.34,'#275b69')
      B(0,1.83,s*14.97,.22,3.27,.22,'#275b69')
      block(0,s*14.73,.88,1.4)
      B(0,3.27,s*14.02,.16,.16,2.1,slate)
      B(0,3.38,s*13.09,1.84,1.12,.146,ivory)
      B(0,3.38,s*13.09,1.67,.94,.17,windowBlue)
      B(0,3.24,s*13.09,.6,.45,.179,white)
      B(0,3.24,s*13.09,.518,.37,.191,windowBlue)
      const [x,z]=point(0,s*12.76)
      k.mesh(new T.TorusGeometry(.231,.025,5,20),red,x,3.05,z).rotation.x=pi/2
    }
  }
  k.finish()
}

function southField(world){
  const {x,z,angle,name}=southTrack
  const k=world.kit(x,z,-angle,name)
  athleticsSurface(k,[[-39.5,-30.5],[40.5,-30.5],[40.5,-20],[45,-14],[48,-7],[49,0],[48,8],
    [44,16],[39,22],[32,28],[-34,28],[-42,27.5],[-42,21],[-47,14],[-50,6],[-50,-3],
    [-48,-10],[-44,-16],[-39.5,-20]],62,38,true)
  for(const s of [-1,1]){
    const goalX=s*31/trackScale
    k.box(goalX,2.42,0,.095,.1,7.32,white)
    for(const t of [-1,1]){
      const poleX=s*36.5/trackScale,poleZ=t*30.5/trackScale
      k.box(goalX,1.2,3.61*t,.095,2.4,.095,white)
      k.block(goalX,3.61*t,.1,.1)
      k.cylinder(poleX,6.6,poleZ,.12,.18,13.2,slate,8)
      k.box(poleX,13.21,poleZ,2.91,1.18,.29,slate)
      k.box(poleX,13.21,poleZ-.17*t,2.62,1,.12,ivory)
    }
  }
  for(const s of [-1,1]){
    const standX=s*20/trackScale
    for(let j=0;j<7;j++){
      const standZ=(29+j*.98)/trackScale
      k.box(standX,j*.34+.14,standZ,26.4/trackScale,.32,1/trackScale,paved)
      for(let i=-2;i<=2;i++)k.box(standX+i*5.2/trackScale,j*.34+.32,standZ,4.9/trackScale,.08,.74/trackScale,
        ['#b66777','#7198ac','#ded7ce'][j%3])
    }
    k.block(standX,32.2/trackScale,26.4/trackScale,6.6/trackScale)
  }
  const boothX=.4/trackScale,boothZ=33/trackScale
  k.box(boothX,1.27,boothZ,11.5/trackScale,2.54,6.7/trackScale,ivory)
  k.box(boothX,2.64,boothZ,12.2/trackScale,.26,7.3/trackScale,white)
  k.box(boothX,2.61,28.83/trackScale,7.8/trackScale,.2,1.05/trackScale,white)
  k.block(boothX,boothZ,11.5/trackScale,6.7/trackScale)
  k.finish()
}

const westCourts={x:-112,z:255,angle:0}
const eastCourts={x:61,z:267,angle:.595}

function pedestrianLinks(world) {
  const k=world.kit(0,0,0,'体育区步道')
  const {area}=groundTools(k)
  function path(id,points,width,top=.011,material=paved,role='path',axis=points) {
    const strip=area(roundPaving(ribbon(points,width),width*1.35),material,top)
    strip.userData.surface={role,id:'sports-'+id,points:axis,width}
    strip.userData.walkway=true
  }
  const place=(site,points)=>points.map(([u,v])=>sportsPoint(site,u,v))
  function plaza(points,top=.017,hole) {
    area(points,paved,top,hole).userData.surface={role:'plaza'}
  }

  // Athletic concourse, approaches from the lake and the paved spectator apron.
  // The outer drive follows the construction fence and flares east of the bend.
  const stadiumFork=[-94.7,201]
  path('outer-drive',[[-94,213],[-95,203],stadiumFork,[-94,196],[-91,189],[-86,182],[-78,176],[-69,172],
    [-60,169],[-49,167.5],[-39,167.5],[-29,168],[-19,170],[-9,173],[2,177.5],
    [12,183.5],[22,191.5],[30,200],[36,209],[39.5,218],[40.5,227],[39,236],
    [35,245],[29,252],[22,255],[15,256],[11,259]],5.8,.011,paved,'internal')
  // Narrow inner walk between the planted verge and the rubber apron.
  const innerWalk=place(mainTrack,[[-57,16],[-60,4],[-60,-4],[-57,-13],[-51,-21],[-43,-27],[-33,-32],
    [-22,-36],[-10,-38],[8,-38.5],[19,-37],[30,-34],[41,-29],[50,-23],[57,-15],[61,-7],
    [62,0],[60,9],[57,16],[55.65,21.5]])
  path('inner-walk',innerWalk,2.3,.012,paved)
  // Street approaches sit above the footway but below the carriageway.
  path('stadium-drive',[[-150,197],[-139,199],[-124,201],stadiumFork],5.4,-.018,paved,'internal')
  // Follow the bend beyond both short tangents of the automatic junction.
  area([...soften([[-104,203.7],[-99.85,203.7],[-98.44,206.85],[-97,209.55]],2.4),
    [-96,202],[-96,195],...soften([[-96.36,194.8],[-98.18,198.3],[-104,198.3]],2.4)],paved,.011)
    .userData.surface={role:'internal'}
  path('lake-approach',[[-34,171],[-31,160],[-28,144],[-25,126],[-22,109],[-19,94]],5.2,-.018,paved,'access')
  const arenaTurn=[47,155],arenaFork=[47,161]
  path('arena-walk',[[-13+4.7*Math.sin(.13),91.8+4.7*Math.cos(.13)],[-14,102],[-17,122],[-17,139],[-13,153],[-5,163],[4,168],[17,171],[28,170],[41,163],arenaTurn],4.2,-.018)
  path('arena-entry',[[19,89],[19,103],[23,112]],5.1,-.018,paved,'access')
  path('lake-corner',[[60,103],[67,95],[73,93],[83,93],[90,96],[94,100],[98,102]],3.2,-.018)
  // The two roof gaps open onto the narrow verge walk west of the avenue.
  const annexFork=[58.4,147.8]
  const annexNorthExit=[90.4,126.4],annexSouthExit=[91,149.6]
  path('annex-drive',[[59,102],[51.5,110],[50.5,114.5],[54.8,123],[59,133],[59,146],annexFork,[56,155],[52,163],
    [63,170],[76,177],[90.8,187]],4.2,-.021,'#787b7a','internal')
  path('annex-1-2',[[59,133],[68,130.5],[79.5,126.5],[85,126],annexNorthExit],2.35,.011,paved,'access')
  path('annex-2-3',[annexFork,[70,149],[82,149.75],annexSouthExit],1.85,.011,paved,'access')
  const standEntry=[[-117,201],[-114,208],[-109,213.6],[-101,212.85],[-96,211.25],innerWalk[0]]
  path('stand-entry',[...standEntry,[-87,212]],4.1,.013,paved,'access',standEntry)
  path('court-walk',[[-117,201],[-116,216],[-114,233],[-112.8,241.7],[-110,244],[-105,244.25],[-99.4,248],[-99,259],[-97.7,263.9],[-94,265],[-89,264.7],[-80,258]],3.35,-.02)
  path('court-perimeter',[[-140,199],[-139,224],[-139,296]],3.1,-.02,
    paved,'path',[[-140,199],[-139,224],[-139,293.07]])
  // One continuous forecourt around the stair landing and the entrance walk.
  plaza(roundPaving([[42,89],[69,89],[65,101],[56,107],[50,117],[45,118],[19,112],[13,108.1],
    [18.3,107.65],[16.45,102],[16.45,96],[21.55,96],[21.55,102.4],[32,101.4]],3),-.017)
  plaza(roundPaving([[-13,150],[-5,153],[9,163],[22,169],[20,175],[11,178],[-4,172],[-17,168]],4))
  path('annex-approach',[[52.5,162],arenaFork,[45.65,165],[42,174],[34,187],[32,198],[32,203]],5.4,.011,paved,'access')
  path('arena-link',[arenaTurn,arenaFork],4.2,-.018,paved,'apron')
  path('west-gate-drive',[[37,231],[47,237],[64,239.3],[78,241.75],[87,242],[98,240]],6.4,-.018,'#787b7a','internal')
  // The spectator plaza takes over at the outer corner of the last seating bay.
  path('tennis-approach',[[45,236],[42,249],[37,259],[32,265]],5.15,.011,paved,'access')
  const avenueWalk=[[88,95],[88,112],annexNorthExit,[91,130],annexSouthExit,[91,179],[91,202],[93,226]]
  path('avenue-walk',[...avenueWalk,[93,241]],3.5,-.019,paved,'sidewalk',[...avenueWalk,[93,237]])
  // Close the taper between the two walks below the last row of trees.
  plaza([...soften([[89.8,111],[90.48,116],[91.86,116],[91.78,111]],.68),
    [93,111],[93,126],[89,126],[89,111]])
  area(roundPaving([[-58,110],[-49,110],[-44,115],[-44,123],[-48,138],[-57,137],[-54,124]],2.25),'#a98a62',-.024).userData.surface={role:'soil'}
  area(roundPaving([[42,242],[51,244],[47,254],[40,263],[33,260],[33,254],[38,248]],2.3),'#a98a62',.014).userData.surface={role:'soil'}
  const segments=arcSteps(8.1,tau)
  const arrivalIsland=Array.from({length:segments},(_,i)=>{
    const a=i*tau/segments
    return sportsPoint({x:-52.5,z:284.3,angle:.34},8.1*Math.cos(a),5.4*Math.sin(a))
  })
  area(roundPaving([[-105,212],[-94,210],[-87,209],[-85,215],[-96,221],[-103,220]],1.1),paved,.021).userData.surface={role:'apron'}
  plaza(roundPaving([[-105,212],[-87,209],[-78,228],[-63,242],[-46,250],[-24,257],[2,259],[27,256],
    [32,254],[34,260],[36,267],[21,281],[4,283],[-5,284],[-12,286],[-28,286],[-30,294],
    [-69,294],[-70,270],[-81,260],[-91,243],[-102,228]],2.2),.017,arrivalIsland)

  // Match the painted rubber without the extra ground darkening of batched solid colours.
  area([[-137,226.5],[-115,226.5],[-115,245],[-101,246.5],[-101,267],[-91,267],[-91,276],
    [-69.5,276],[-69.5,288],[-137,288]],surface(courtColours.west[0],null),.013)
  area(place(eastCourts,[[-10,-15],[7,-15],[7,-13],[22,-13],[22,14],[7,14],[7,23.5],[-10,23.5]]),'#416aad',.013)

  // Internal south-field paving, inside the surrounding public roads.
  area(place(southTrack,[[-40,-78.5],[-39,-83],[-32,-83],[-30,-78.5],[-15,-78.5],[-7,-88],[10,-88],[28,-67],
    [43.5,-50],[43.5,-35],[-40,-35]]),'#b57358',.014)
  // Only fragments of the northern practice area are visible below the trees.
  area(place(southTrack,[[-1,-87.5],[6.5,-87.5],[6.5,-79.5],[-1,-79.5],[-1,-82],[2,-82],[2,-85],[-1,-85]]),courtColours.south[1],.018)
  area(place(southTrack,[[8,-87],[10,-87],[16,-79],[8,-79]]),courtColours.south[1],.018)
  path('south-track',place(southTrack,[[-43,26],[-49,17],[-52,7],[-52,-4],[-50,-14],[-46,-24],[-42,-31],[-39.8,-33.8],[41,-34],[42.7,-31.8],
    [43.25,-28],[46,-23],[51,-20]]),2.5,.011,paved)
  area(place(southTrack,[[-40,-33],[-40,-21],[-46,-14],[-50,-6],[-51,3],[-49,13],[-43,23],
    [-43,28],[-49,20],[-53,9],[-54,-3],[-52,-16],[-48,-26],[-44,-31]]),'#71874c',.006).userData.surface={role:'green',id:'sports-south-track-verge'}
  plaza(roundPaving(place(southTrack,[[-35,38],[-12,38],[0,39],[14,38],[32,38],[24,45],[20,45],
    [10,55],[-4,62],[-17,62],[-18,46],[-25,46],[-34,44],[-37,45],[-36,43],[-34.6,41]]),3))
  // Keep the paved entrance flares. The campus walks already supply their shared axes.
  const [southStandDoor]=place(southTrack,[[-25,42]])
  path('south-stand-entry',[[434,269],[439,269],[445.9,269.4],southStandDoor],4.6,-.014,paved,'apron')
  const southStandLink=[[527,302],[531,303],[537,302]]
  path('south-stand-link',[[522,298.8],...southStandLink],4.1,-.018,paved,'apron')
  k.finish()
}
export function buildSports(world) {
  stadium(world)
  arena(world)
  innovation(world)
  courts(world,westCourts,[
    ...[-19.5,-8.5].map(x=>[x,-18.5,10.6,18.8]),
    ...[-19.5,-8.5,5.5].map(x=>[x,2,10.6,18.6]),
    ...[-19.5,-8.5,5.5,16.25].map(x=>[x,22.8,10.6,17.9]),
    [32.2,27,10.7,17.4,pi/2],
  ],false,'west')
  courts(world,eastCourts,[
    ...[-10.25,-.75,8.75,18.25].map(v=>[-1.9,v,9.45,14.8,pi/2]),
    ...[-10.25,-.75,8.75].map(v=>[15,v,9.45,14.8,pi/2]),
  ],true,'yellow')
  courts(world,southTrack,[-30.25,-12,6.25].flatMap(u=>
    [-73.25,-62.5,-51.5,-40.75].map(v=>[u,v,10.6,18.2,pi/2])),false,'south')
  courts(world,southTrack,[
    ...[-63.5,-55.5,-47.5,-39.5].map(v=>[22.75,v,7.9,13.9,pi/2]),
    ...[-47.5,-39.5].map(v=>[36.6,v,7.9,13.6,pi/2]),
  ],true,'south')
  southField(world)
  pedestrianLinks(world)
}
