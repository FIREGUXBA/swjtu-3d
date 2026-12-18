import * as T from 'three'
import {canvasMap} from './kit.js'

// The stadium, the gym and the innovation centre follow the three separate
// footprints on the Xipu plan. Local Z runs from the lake towards the stands.
const pi = Math.PI, tau = 2*pi
const white='#f1f0e8', alloy='#bac9cd', slate='#73858d', dark='#2d424c'
const windowBlue='#4a6976', ivory='#dee1d9', paved='#b8b6aa', red='#b14f39'
const signs='#f9eacf', accent='#8d3c33'

function mesh(k, geometry, material, x=0,y=0,z=0) {
  const o=new T.Mesh(geometry,k.mat(material))
  o.position.set(x,y,z)
  k.group.add(o)
  return o
}
function beam(k,a,b,r,m) {
  const p=new T.Vector3(...a), q=new T.Vector3(...b), u=q.clone().sub(p)
  const rod=k.cylinder(...p.lerp(q,.5).toArray(),r,r,u.length(),m,6)
  rod.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),u.normalize())
}
function prism(k,points,base,top,m) {
  const profile=new T.Shape(points.map(([x,z])=>new T.Vector2(x,-z)))
  const body=new T.ExtrudeGeometry(profile,{depth:top-base,bevelEnabled:false})
  body.rotateX(-pi*.5)
  return mesh(k,body,m,0,base)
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
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(vertices.flat(),3))
  g.setIndex([0,1,2,2,3,0,0,2,1,2,0,3])
  // Double skin with independent normals for the fabric canopy.
  const flat=g.toNonIndexed()
  flat.computeVertexNormals()
  return mesh(k,flat,m)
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
    return mesh(k,g,mat,0,y)
  }
  const g=new T.ShapeGeometry(shape,40), p=g.attributes.position, uv=g.attributes.uv
  for(let i=0;i<p.count;i++) uv.setXY(i,.5+p.getX(i)/w,.5+p.getY(i)/d)
  g.rotateX(-pi/2)
  return mesh(k,g,mat,0,y)
}
function arc(c,x,z,r,a=0,b=tau,fill=false) {
  c.beginPath()
  c.arc(x,z,r,a,b)
  if(fill)c.fill()
  else c.stroke()
}
function track(c) {
  function oval(r,fill=false) {
    c.beginPath()
    c.moveTo(-32,-r)
    c.lineTo(32,-r)
    c.arc(32,0,r,-pi/2,pi/2)
    c.lineTo(-32,r)
    c.arc(-32,0,r,pi/2,pi*1.5)
    c.closePath()
    if(fill)c.fill()
    else c.stroke()
  }
  c.fillStyle='#b15b4a'
  c.fillRect(-64,-32,128,64)
  c.strokeStyle='#f5d9c3'
  c.lineWidth=.089
  for(let i=0;i<=8;i++) oval(23.8+.85*i)
  c.fillStyle='#49834e'
  oval(23.61,true)
  c.fillStyle='#f7e8cd'
  c.font='bold 0.64px sans-serif'
  c.textAlign='center'
  c.textBaseline='middle'
  for(let i=0;i<8;i++) {
    const r=24.225+i*.85
    c.fillText(String(i+1),29.17,r)
    c.fillRect(30,r-.425,.105,.85)
    for(const x of [-25,-11,3,17]) c.fillRect(x,r-.32,.085,.32)
    c.save()
    c.translate(-32,0)
    c.rotate(i*.18)
    c.fillRect(-.07,r-.425,.12,.85)
    c.restore()
  }
  // The field is intentionally scaled to the same compressed plan as the campus.
  for(let i=0;i<14;i++) {
    c.fillStyle=i%2?'#609d58':'#589453'
    c.fillRect(-39+i*78/14,-21,78/14+.02,42)
  }
  c.strokeStyle=c.fillStyle='#fcf6dc'
  c.lineWidth=.144
  c.strokeRect(-39,-21,78,42)
  c.fillRect(-.08,-21,.16,42)
  arc(c,0,0,6.14)
  arc(c,0,0,.2,0,tau,true)
  for(const s of [-1,1]) {
    c.save()
    c.scale(s,1)
    c.strokeRect(28,-11.9,11,23.8)
    c.strokeRect(35,-5.9,4,11.8)
    arc(c,31.6,0,.17,0,tau,true)
    arc(c,31.6,0,5.91,pi*.71,pi*1.29)
    arc(c,39,-21,.71,pi/2,pi)
    arc(c,39,21,.71,pi,pi*1.5)
    c.restore()
  }
  // Fine material variation in turf and rubber, baked once into the map.
  let seed=33
  const rng=()=>((seed=Math.imul(48271,seed)>>>0)/4294967296)
  for(let i=0;i<64000;i++) {
    c.fillStyle=i%2?'#2446331f':'#fffff614'
    c.fillRect(rng()*128-64,rng()*64-32,.095,.09)
  }
}

function stadium(world) {
  const k=world.kit(-30,218,-.28,'南区体育场')
  const {box:B,cylinder:C,block}=k
  const outline=new T.Shape()
  outline.moveTo(-32,-31.4)
  outline.lineTo(32,-31.4)
  outline.absarc(32,0,31.4,-pi/2,pi/2,false)
  outline.lineTo(-32,31.4)
  outline.absarc(-32,0,31.4,pi/2,pi*1.5,false)
  outline.closePath()
  paint(k,128,64,.035,outline,track)
  for(const s of [-1,1]) {
    C(s*32,-.105,0,32.55,32.55,.208,paved,78)
    for(const j of [-1,1]){
      B(s*39,1.13,j*3.14,.12,2.26,.12,white)
      B(s*39.84,.07,j*3.14,1.81,.139,.12,white)
      beam(k,[s*39,2.24,j*3.14],[s*40.73,.08,j*3.14],.052,white)
    }
    B(s*39,2.25,0,.129,.134,6.41,white)
    B(s*40.73,.074,0,.089,.11,6.41,alloy)
    block(s*40.73,0,.11,6.3)
    for(let j=-13;j<=13;j++)beam(k,[s*39,2.22,j*.231],[s*40.73,.085,j*.231],.011,ivory)
    for(let j=1;j<10;j++) B((39+j*.173)*s,2.22-j*.214,0,.018,.021,6.31,ivory)
    // Slim floodlights outside the turns.
    for(let end of [-1,1]) {
      const x=s*44.5, z=end*31.34
      C(x,7.85,z,.12,.27,15.7,slate,12)
      C(x,.37,z,.49,.54,.76,alloy)
      block(x,z,.8,.8)
      B(x,15.93,z,3.76,1.47,.28,dark)
      for(let i=-2;i<=2;i++)for(const y of [15.59,16.23]) B(x+i*.71,y,z-end*.153,.61,.52,.12,signs)
    }
  }
  B(0,-.114,0,64,.244,65.1,paved)
  // Segmented tribune, sweeping around the two bends, with a folded membrane roof.
  const front=[],rear=[]
  for(let i=-6;i<=6;i++) {
    const bend=Math.max(0,Math.abs(i)-3)
    front.push([i*7.2,32.36-bend*bend*.27])
    rear.push([i*7.72,40.46-bend*bend*.45])
  }
  const palette=['#3b6c88','#4d819c','#993940','#aa4a4b','#c59c64','#c5a77d']
  for(let i=0;i<12;i++){
    const left=front[i], right=front[i+1], backL=rear[i], backR=rear[i+1]
    const band=segment(k,left,right)
    const topLeft=8.51+.49*(i%2),topRight=8.51+.49*((i+1)%2)
    const roofL=[left[0],topLeft,left[1]-.83],roofR=[right[0],topRight,right[1]-.83]
    const aftL=[backL[0],8.93,backL[1]+.28],aftR=[backR[0],8.93,backR[1]+.28]
    const zone=i<6?i:11-i
    band.collision(8.08,4.06)
    for(let r=0;r<9;r++) {
      const f=(r+.5)/9
      const v=segment(k,left.map((a,j)=>a*(1-f)+backL[j]*f),right.map((a,j)=>a*(1-f)+backR[j]*f))
      const y=.65+r*.5
      v.wall(y*.5,y,.985,ivory,0,v.w+.05)
      const color=palette[zone]
      v.wall(y+.135,.23,.46,color,-.07,v.w-.86)
      v.wall(y+.344,.36,.096,color,.159,v.w-.86)
      v.wall(y+.158,.036,.42,slate,-.075,.67,.944)
    }
    quad(k,[roofL,roofR,aftR,aftL],i%2?white:'#e5ded0')
    beam(k,roofL,roofR,.083,alloy)
    beam(k,roofL,aftL,.081,alloy)
    beam(k,aftL,aftR,.133,alloy)
    for(const j of i===11?[i,i+1]:[i]) {
      const [x,z]=rear[j], mast=[x,11.21,z-.81]
      C(x,5.59,z-.81,.12,.17,11.18,alloy,10)
      beam(k,mast,j===i?roofL:roofR,.033,ivory)
      beam(k,mast,[x,5.03,z+.24],.036,alloy)
    }
  }
  B(0,6.17,39.3,19.1,2.17,2.36,ivory)
  B(0,6.17,38.06,18.65,1.85,.18,dark)
  k.sign('西 南 交 通 大 学',0,6.16,37.93,10.87,1.19,white,null,pi)
  k.finish()
}

// Profile revolved around the vertical axis and scaled into the hall's ellipse.
function flyingDisc(k,x,z,profile,m) {
  const points=profile.map(([r,y])=>new T.Vector2(r,y))
  const shell=new T.LatheGeometry(points,80)
  shell.scale(1,1,.79)
  const top=mesh(k,shell,m,x,0,z)
  return top
}
function arena(world) {
  const k=world.kit(36,153,0,'体育馆')
  const {box:B,cylinder:C,block}=k
  const cx=-6,cz=2.5
  const disc=(r,y,h,m)=>{
    const o=C(cx,y,cz,r,r,h,m,80)
    o.scale.z=.79
  }
  // The photographed silver dome has a dark raised circular skylight.
  disc(24.7,-.092,.22,paved)
  disc(18.3,5.38,10.8,windowBlue)
  disc(18.71,2.16,2.04,ivory)
  disc(18.93,3.23,.31,slate)
  disc(19.3,7.22,2.67,ivory)
  disc(19.5,8.45,.32,alloy)
  disc(21.4,10.37,1.13,ivory)
  disc(23.79,10.99,.84,alloy)
  disc(23.89,11.36,.17,white)
  flyingDisc(k,cx,cz,[[23.75,11.42],[20.5,12.74],[16,14.18],[11.55,15.26],[7.15,15.86],[0,16.04]],'#d4d9d8')
  disc(7.16,16.03,.62,slate)
  flyingDisc(k,cx,cz,[[7.17,16.29],[5.01,16.62],[2.9,16.83],[0,16.95]],'#8e8273')
  const pt=(r,t)=>[cx+r*Math.cos(t),cz+r*.79*Math.sin(t)]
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
  B(cx,-.07,-17.93,23,.154,11.8,paved)
  for(let i=0;i<18;i++) {
    const h=3.38*(i+1)/18
    B(cx,h/2,-23.8+(i+.5)*.41,13.86,h,.41,ivory)
  }
  B(cx,1.69,-13.63,13.86,3.38,5.57,slate)
  B(cx,4.78,-11.67,13.94,2.92,.35,windowBlue)
  B(cx,6.57,-13.76,15.54,.45,5.09,ivory)
  B(cx,6.57,-16.39,14.79,.93,.22,dark)
  k.sign('体 育 馆   ·   G Y M N A S I U M',cx,6.57,-16.54,9.83,.64,signs,null,pi)
  block(cx,-11.67,13.94,.38)
  for(let i=-5;i<=5;i++)B(cx+1.25*i,4.86,-11.93,.085,2.88,.12,alloy)
  for(const s of [-1,1]) {
    const x=cx+s*6.86
    block(x,-17.52,.16,12.31)
    C(x,4.77,-16.04,.23,.23,3.22,white,10)
    beam(k,[x,.89,-23.8],[x,4.28,-16.42],.063,alloy)
    for(let j=0;j<=6;j++)C(x,.45+3.38*j/6,-23.8+7.38*j/6,.05,.05,.91,alloy,7)
  }
  k.floor((x,z)=>Math.abs(x-cx)<6.93&&z>=-23.8&&z<=-11.3?3.38*Math.min(1,(z+23.8)/7.38):null)
  // Satellite halls to the east, with shallow folded roofs.
  for(let i=0;i<3;i++) {
    const z=-14+14.2*i, x=i===1?23.19:21.04
    B(x,4.35,z,15.48,8.78,12.51,ivory)
    block(x,z,15.48,12.51)
    B(x,6.61,z,15.73,1.43,12.72,windowBlue)
    B(x,8.62,z,16.24,.44,13.15,alloy)
    for(let j=-3;j<=3;j++) {
      B(x+j*2,6.62,z,.127,1.45,12.85,white)
      B(x,6.62,z+j*1.7,15.82,1.45,.135,white)
    }
    const a=[x-8.12,8.81,z-6.56], b=[x+8.12,8.81,z-6.56], c=[x+8.12,8.81,z+6.56], d=[x-8.12,8.81,z+6.56]
    const peak=[x-1.83,11.84,z-2.21]
    for(const [u,v] of [[a,b],[b,c],[c,d],[d,a]]) {
      quad(k,[u,v,peak,peak],white)
      beam(k,peak,u,.091,alloy)
    }
  }
  k.finish()
}

function innovation(world) {
  const k=world.kit(-88,149,0,'大学生创新创业教育中心')
  const {box:B,cylinder:C,block}=k
  // Two angular volumes open onto a courtyard. The north face looks over the lake.
  const auditorium=[[-15,-6],[-1,-20],[28,-20],[36,-13],[36,1],[10,14],[-6,14],[-15,6]]
  const studio=[[-36,-20],[-25,-20],[-25,9],[-17,16],[6,16],[6,21],[-25,21],[-36,12]]
  const plaza=[[-39,-24],[31,-24],[38,-15],[38,5],[8,23],[-28,23],[-39,14]]
  prism(k,plaza,-.15,.045,paved)
  function body(points,top) {
    prism(k,points,0,top-.18,windowBlue)
    prism(k,points,3.73,4.12,dark)
    prism(k,points,top-.3,top+.23,white)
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
  body(auditorium,14.6)
  body(studio,12.2)
  const lantern=[[-10,-5],[2,-16],[24,-16],[29,-11],[27,0],[12,9],[-3,8],[-10,3]]
  prism(k,lantern,14.8,16.79,slate)
  prism(k,lantern,16.79,17.09,alloy)
  B(13.6,3.95,-21.17,21.5,1.21,.34,accent)
  k.sign('大学生创新创业教育中心',13.6,3.96,-21.37,18.7,.97,signs,null,pi)
  B(-19.8,9.86,4.56,10.41,4.71,5.12,windowBlue)
  B(-19.8,12.16,4.56,11.3,.56,6.28,white)
  B(-19.8,7.51,4.56,11.3,.44,6.13,white)
  for(let i=0;i<7;i++)B(-24.5+1.52*i,9.86,4.56,.12,4.63,5.44,white)
  for(let j=0;j<3;j++) {
    const z=-13+j*7
    B(-20,.25,z,2.56,.53,4.16,ivory)
    B(-20,.61,z,2.38,.26,3.94,'#54804c')
    B(-21.47,.47,z,.52,.12,3.86,'#98633d')
    block(-20.21,z,3,4.26)
  }
  k.finish()
}

function course(c,tennis) {
  c.fillStyle=tennis?'#47917b':'#b57358'
  c.fillRect(-10,-17,20,34)
  c.strokeStyle='#fcf8e9'
  c.lineWidth=.102
  if(tennis) {
    c.fillStyle='#4887a1'
    c.fillRect(-5.48,-11.89,10.96,23.78)
    c.strokeRect(-5.48,-11.89,10.96,23.78)
    c.strokeRect(-4.115,-11.89,8.23,23.78)
    c.strokeRect(-4.115,-6.4,8.23,12.8)
    c.fillStyle='#fcf8e9'
    c.fillRect(-.05,-6.4,.1,12.8)
    return
  }
  c.fillStyle='#72988c'
  c.fillRect(-7.5,-14,15,28)
  c.strokeRect(-7.5,-14,15,28)
  c.fillStyle='#fcf8e9'
  c.fillRect(-7.5,-.05,15,.1)
  arc(c,0,0,1.8)
  for(const s of [-1,1]){
    c.save()
    c.scale(1,s)
    c.fillStyle='#b9694f'
    c.fillRect(-2.45,8.21,4.9,5.79)
    c.strokeRect(-2.45,8.21,4.9,5.79)
    arc(c,0,8.21,1.8)
    arc(c,0,12.4,6.74,pi,2*pi)
    c.fillStyle='#fcf8e9'
    for(const side of [-1,1])c.fillRect(6.74*side-.05,12.4,.1,1.6)
    c.restore()
  }
}
function courts(world,centre,base,cols,tennis) {
  const k=world.kit(centre,base,0,tennis?'网球场':'篮球场')
  const {box:B,cylinder:C,block}=k
  const length=cols*19
  B(0,-.074,0,length+.3,.184,32.26,paved)
  const mat=paint(k,18.64,31.63,.052,null,c=>course(c,tennis),512)
  for(let i=0;i<cols;i++) {
    const x=19*(i-(cols-1)/2)
    if(i===0)mat.position.x=x
    else {
      const copy=mat.clone()
      copy.position.x=x
      k.group.add(copy)
    }
    if(tennis) {
      for(let j=0;j<10;j++)B(x,.14+j*.092,0,12.93,.028,.025,dark)
      B(x,1.01,0,12.93,.062,.062,white)
      for(let s of [-1,1])C(x+6.38*s,.58,0,.065,.065,1.15,dark,8)
      block(x,0,13,.082)
    } else for(const s of [-1,1]) {
      B(x,.25,s*14.73,.83,.45,1.34,'#275b69')
      B(x,1.83,s*14.97,.22,3.27,.22,'#275b69')
      block(x,s*14.73,.88,1.4)
      B(x,3.27,s*14.02,.16,.16,2.1,slate)
      B(x,3.38,s*13.09,1.84,1.12,.146,ivory)
      B(x,3.38,s*13.09,1.67,.94,.17,windowBlue)
      B(x,3.24,s*13.09,.6,.45,.179,white)
      B(x,3.24,s*13.09,.518,.37,.191,windowBlue)
      const hoop=mesh(k,new T.TorusGeometry(.231,.025,5,20),red,x,3.05,s*12.76)
      hoop.rotation.x=pi/2
    }
    for(let s of [-1,1]){
      const z=15.92*s
      block(x,z,19,.12)
      for(const y of [.35,1.07,2.02,3.05])B(x,y,z,19,.052,.052,'#296455')
      for(let j=-2;j<=2;j++)C(x+j*3.8,1.57,z,.058,.058,3.16,'#296455',7)
    }
  }
  k.finish()
}

function southField(world){
  const k=world.kit(484,247,-.54,'南区运动场')
  const outline=new T.Shape()
  outline.moveTo(-32,-31.4);outline.lineTo(32,-31.4)
  outline.absarc(32,0,31.4,-pi/2,pi/2,false)
  outline.lineTo(-32,31.4)
  outline.absarc(-32,0,31.4,pi/2,pi*1.5,false)
  outline.closePath()
  paint(k,128,64,.04,outline,track)
  for(const s of [-1,1]){
    k.box(39*s,2.42,0,.095,.1,7.32,white)
    for(const t of [-1,1]){
      k.box(39*s,1.2,3.61*t,.095,2.4,.095,white)
      k.block(39*s,3.61*t,.1,.1)
      k.cylinder(s*52,6.6,31*t,.12,.18,13.2,slate,8)
      k.box(s*52,13.21,31*t,2.91,1.18,.29,slate)
      k.box(s*52,13.21,30.83*t,2.62,1,.12,ivory)
    }
  }
  for(let j=0;j<7;j++){
    k.box(0,j*.34+.14,34+j*.77,47.8,.32,.8,paved)
    for(let s=-3;s<=3;s++)k.box(s*6.8,j*.34+.32,34+j*.77,6.31,.08,.57,j%3?'#789f9b':'#91bab8')
  }
  k.block(0,36.28,48,5.55)
  k.finish()
}

function pedestrianLinks(world) {
  const k=world.kit(0,0,0,'体育区步道')
  const {box:B, cylinder:C, block}=k
  function path(points,width,top=-.011) {
    for(let i=1;i<points.length;i++){
      const section=segment(k,points[i-1],points[i])
      // Trim the short overlap to keep the district inside its reserved site.
      const overlap=Math.min(width*.43,2*Math.max(0,135-Math.max(Math.abs(points[i][0]),Math.abs(points[i-1][0]))))
      section.wall(top-.043+i*.001,.086,width,'#c7c4b8',0,section.w+overlap)
    }
  }
  path([[-134,124],[0,124],[81,124],[134,124]],6)
  path([[0,123],[0,183],[-4,192]],7,-.009)
  path([[30,124],[30,130]],13,-.005)
  path([[-70,124],[-70,127]],14)
  path([[-112,170],[-112,222]],6)
  path([[-87,174],[-111,181],[-135,181]],5)
  path([[0,184],[52,184],[80,184],[80,202],[134,202]],5,-.009)
  path([[52,184],[52,287],[134,287]],6,-.016)
  path([[52,244],[134,244]],5)
  path([[46,287],[-79,253],[-84,250],[-84,222],[-135,222]],5,-.013)
  path([[-134,297],[-84,297],[-84,250]],5)
  path([[36,287],[52,287]],6,-.009)
  for(let i=0;i<8;i++){
    const z=189+i*13
    for(const x of i<3?[48,-108]:[48]){
      C(x,2.45,z,.066,.123,4.9,slate,8)
      C(x,4.94,z,.39,.31,.22,white,8)
      block(x,z,.24,.24)
    }
    if(i%2===0)continue
    for(let j=0;j<4;j++)B(56+j*.13,.46,z,.112,.084,3.17,'#a97749')
    for(const j of [-1,1])B(56.2,.21,z+j*1.3,.5,.42,.12,dark)
    block(56.2,z,.5,3.2)
  }
  k.finish()
}
export function buildSports(world) {
  stadium(world)
  arena(world)
  innovation(world)
  for(let j=0;j<2;j++){
    courts(world,92,215+19*j,6,false)
    courts(world,92,255+19*j,6,true)
  }
  courts(world,-111,238,3,true)
  courts(world,-111,258,3,false)
  courts(world,-111,278,3,false)
  courts(world,524,177,6,false)
  courts(world,529,197,6,false)
  courts(world,545,217,3,true)
  southField(world)
  pedestrianLinks(world)
}
