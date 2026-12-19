import * as T from 'three'
import { METRES } from './scale.js'
import { floorHeight } from './library/layout.js'
import {libraryPoint,libraryYaw,libraryScale} from './library/placement.js'
import { torso,looks,pants,skin,sneaker,loft,model } from './life.js'
import {diningSite} from './survey.js'
import {classroomSite} from './teaching-sites.js'

const u=1/METRES, pi=Math.PI, sides=[-1,1]
const {sin,cos}=Math

// Reuse the outdoor characters without school bags. Split entire connected
// pieces at the neck, so glasses, ears and hair move with the head as a unit.
function jointed(index) {
  const body=torso(index,false)
  const p=body.getAttribute('position'), src=body.index.array
  const parent=Int32Array.from({length:p.count},(_,i)=>i)
  function root(i) {
    while(parent[i]!==i) i=parent[i]
    return i
  }
  for(let i=0;i<src.length;i+=3){
    const a=root(src[i])
    parent[root(src[i+1])]=a
    parent[root(src[i+2])]=a
  }
  const high=new Float32Array(p.count),low=new Float32Array(p.count).fill(1)
  for(let i=0;i<p.count;i++){
    const r=root(i)
    high[r]=Math.max(high[r],p.getY(i))
    low[r]=Math.min(low[r],p.getY(i))
  }
  const b=[],h=[]
  for(let i=0;i<src.length;i+=3) {
    const r=root(src[i])
    const head=high[r]>.625||low[r]>.55
    const list=head?h:b
    list.push(src[i],src[i+1],src[i+2])
  }
  const head=body.clone()
  head.setIndex(h)
  head.translate(0,-.538,-.018)
  body.setIndex(b)
  // Tuck the tails of the two longer coats over the lap when seated.
  for(const i of new Set(b))if(p.getY(i)<-.04){
    p.setY(i,-.04)
    p.setZ(i,p.getZ(i)+.032)
  }
  return {head,body}
}

function seating(){
  const [lx,lz]=libraryPoint(0,-11)
  const rooms=[
    {x:186,z:285,site:diningSite,floor:.10,actors:[]},
    {x:lx,z:lz,floor:floorHeight*libraryScale,actors:[]},
    {x:210,z:-46,site:classroomSite,floor:.08,actors:[]}
  ]
  let n=0
  const styles=[5,1,0,6,2,3]
  function add(room,task,a,b,dir,seat,accessory=false){
    const work=task==='serve'
    const look=work?(n%2?1:5):styles[n%styles.length]
    const {floor:base,site}=rooms[room]
    const [x,z]=(site?.point??libraryPoint)(a,b)
    const yaw=site?.yaw??libraryYaw
    rooms[room].actors.push({
      x,z,base,task,look,accessory,phase:n*2.375,speed:.793+.071*(n%7),
      center:new T.Vector3(x,(base+.89)*u,z),
      yaw:(dir===1?0:pi)+yaw,hip:work?.907:seat+.081,
      trouser:pants[(3*n+2)%pants.length]
    })
    n++
  }
  // The table's right half has a built-in orange tray. Seat pairs on the
  // other side, each with their own bowl and cutlery, clear of the centre aisle.
  for(const [s,i,j,pair] of [
    [1,0,3,1],[1,1,4,1],[1,2,3,0],[1,3,5,1],[-1,0,4,1],[-1,2,5,1],
    [-1,1,2,0],[1,2,1,1],[-1,0,1,1],[-1,3,0,0],[1,0,0,0]
  ]){
    const x=186+s*[2.23,4.04,6.67,8.37][i]-.43*u, z=285-6.84+j*1.963
    for(const dir of pair?sides:[s])add(0,'eat',x,z-dir*.664*u,dir,.487)
  }
  for(const i of [0,1,2,3,4,5])add(0,'serve',186-8.15+3.26*i,291.66,-1,0)
  // Match the calibrated chair centres and pre-existing open books.
  for(const [s,i,dx,dir] of [
    [-1,0,3.25,-1],[-1,1,6.6,-1],[-1,2,3.25,1],[-1,3,6.6,-1],
    [-1,4,3.25,-1],[-1,4,6.6,1],[-1,5,9.95,-1],[-1,5,3.25,1],[-1,6,6.6,-1],
    [1,0,6.6,1],[1,1,3.25,-1],[1,2,6.6,-1],[1,3,3.25,1],
    [1,3,9.95,-1],[1,4,3.25,-1],[1,5,6.6,-1],[1,5,3.25,-1],[1,6,9.95,1]
  ]){
    const offset=((i+(s>0?1:0))%3-1)*1.435
    add(1,'read',s*dx+offset*u,-2.7-i*2.64-dir*1.087*u,dir,.4985,dir===1)
  }
  // Teaching Building 2 faces the opposite direction to the library.
  for(const [x,row] of [
    [-4.18,0],[.96,0],[2.48,1],[-.96,1],[4.18,2],[-2.48,2],[-5.88,2],
    [.96,3],[-4.18,4],[2.48,4],[-.96,5],[4.18,5],[-2.48,6],[.96,6]
  ]){
    add(2,row===2&&x===-2.48?'ask':'study',210-x+Math.sign(x)*.45*u,-18-25.4-row*.86-.548*u,1,.494)
  }
  return rooms
}

function equipment(){
  const bowl=model(),book=model(),utensil=model(),hat=model(),ladle=model()
  bowl.add(new T.CylinderGeometry(.102,.061,.078,12),0xfce3ab,0,.042,0)
  bowl.add(new T.CylinderGeometry(.091,.092,.012,12),0xf6f0da,0,.081,0)
  bowl.ball(0xbd542f,.036,.097,0,.068,.022,.058)
  bowl.ball(0x80a738,-.022,.098,.01,.072,.024,.042)
  for(const s of sides) {
    book.box(0x754331,.107*s,.005,0,.214,.011,.264)
    book.box(0xf4ead2,.106*s,.018,0,.204,.02,.257)
    for(let j=0;j<7;j++)book.box(0x929791,.106*s,.029,-.095+j*.024,.151,.001,.003)
    utensil.line([.012*s,0,-.028],[.003*s,0,.16],.006,0x845434)
  }
  hat.add(loft([[.194,.107,.122,-.012],[.262,.109,.122,-.012],[.306,.078,.099,-.012]],12),0xf1e9d8)
  hat.ball(0xba432d,0,.204,.127,.192,.016,.145)
  ladle.line([0,0,0],[0,0,.296],.015,0xb7c7c4)
  ladle.ball(0xaababf,0,0,.301,.112,.059,.104)
  return {bowl:bowl.finish(),book:book.finish(),utensil:utensil.finish(),hat:hat.finish(),ladle:ladle.finish()}
}

export function addStudents(scene) {
  const group=new T.Group()
  group.name='室内师生'
  group.userData.dynamic=true
  scene.add(group)
  const rooms=seating(),bins=[],styles=new Map()
  const colored=new T.MeshStandardMaterial({vertexColors:true,roughness:.84})
  const plain=new T.MeshStandardMaterial({roughness:.79})
  const capacity=Math.max(...rooms.map(r=>r.actors.length))
  function batch(name,geometry,count=capacity,material=colored) {
    const m=new T.InstancedMesh(geometry,material,count)
    m.name=name
    m.frustumCulled=false
    m.instanceMatrix.setUsage(T.DynamicDrawUsage)
    m.count=0
    m.visible=false
    group.add(m)
    bins.push(m)
    return m
  }
  for(const room of rooms)for(const a of room.actors){
    if(!styles.has(a.look)){
      const {head,body}=jointed(a.look)
      styles.set(a.look,{head:batch('头部',head),body:batch('衣着',body)})
    }
  }
  const limb=batch('四肢',loft([[-.55,.286,.29],[-.435,.498,.49],[.34,.46,.46],[.56,.256,.25]],7),capacity*8,plain)
  const hand=batch('手掌',new T.SphereGeometry(.5,7,5),capacity*2,plain)
  const shoe=batch('鞋',sneaker(),capacity*2)
  const props=Object.fromEntries(Object.entries(equipment()).map(([key,g])=>[key,batch(key,g)]))
  const transform=new T.Matrix4(),hipFrame=new T.Matrix4(),headFrame=new T.Matrix4(),offset=new T.Matrix4()
  const facing=new T.Quaternion(),rot=new T.Quaternion(),angle=new T.Euler()
  const point=new T.Vector3(),extent=new T.Vector3(),up=new T.Vector3(0,1,0),delta=new T.Vector3()
  const frustum=new T.Frustum(),clip=new T.Matrix4(),bounds=new T.Sphere(new T.Vector3(),.681)
  const color=new T.Color()
  const one=new T.Vector3(1,1,1)
  let elapsed=0

  function put(m,matrix,c){
    m.setMatrixAt(m.count,matrix)
    if(c!==undefined)m.setColorAt(m.count,color.set(c))
    m.count++
  }
  function place(m,x,y,z,rx=0,ry=0) {
    rot.setFromEuler(angle.set(rx,ry,0,'YXZ'))
    offset.compose(point.set(x,y,z),rot,one).premultiply(transform)
    put(m,offset)
  }
  function link(x,y,z,X,Y,Z,r,c) {
    delta.set(X-x,Y-y,Z-z)
    const len=delta.length()
    rot.setFromUnitVectors(up,delta.normalize())
    offset.compose(point.set((x+X)*.5,(y+Y)*.5,(z+Z)*.5),rot,extent.set(r,len,r)).premultiply(transform)
    put(limb,offset,c)
  }
  function person(a){
    const {x,z,base,yaw,look,phase,task,hip}=a
    const eat=task==='eat',work=task==='serve',read=task==='read'
    const t=elapsed*a.speed+phase
    const bite=eat?Math.pow(.5+.5*cos(t*1.42),4):0
    const raise=task==='ask'?Math.pow(.5+.5*cos(t*.817),3):0
    const nod=.025*sin(2.21*t)+.028*sin(1.7*t)
    const lean=(work?.036:read?.249:eat?.162+.036*bite:.112)+.012*sin(t)
    const turn=(work?.19:read?.044:.1)*sin(.883*t)
    const tilt=nod+(work?.124:read?.291:eat?.236-.193*bite:.095+.17*sin(t*.623))
    const {head,body}=styles.get(look)
    facing.setFromAxisAngle(up,yaw)
    transform.compose(point.set(x,base*u,z),facing,extent.setScalar(read?u*libraryScale:u))
    rot.setFromAxisAngle(delta.set(1,0,0),lean)
    hipFrame.compose(point.set(0,hip,0),rot,one).premultiply(transform)
    put(body,hipFrame)
    rot.setFromEuler(angle.set(tilt,turn,0,'YXZ'))
    headFrame.compose(point.set(0,.538,.018),rot,one).premultiply(hipFrame)
    put(head,headFrame)
    if(work)put(props.hat,headFrame)
    if(eat)place(props.bowl,0,.78,.478)
    if(a.accessory)place(props.book,0,.794,.557)
    const col=looks[look][0],sy=hip+.438*cos(lean),sz=.438*sin(lean)
    for(const s of sides) {
      const kx=s*.104, ky=work?.486:hip-.047, kz=work?.016:.402
      const az=work?.012:.408
      link(kx,hip,.016,kx,ky,kz,.153,a.trouser)
      link(kx,ky,kz,kx,.077,az,.115,a.trouser)
      place(shoe,kx,.077,az)
      let ex=s*.241,ey=.833,ez=.237,wx=s*.126,wy=.879,wz=.49
      if(work) {
        ey=1.096+.022*sin(t)
        ez=.16
        wx=s*.17
        wy=1.15+(s<0?.092*(1+sin(t*1.55)):0)
        wz=.394+.047*cos(t*1.79)
        if(s<0)place(props.ladle,wx,wy,wz,.288,.183*sin(t))
      } else if(eat) {
        wx=s*.127
        wy=.876
        wz=.436
        if(s<0){
          ex-=bite*.041
          ey+=bite*.044
          ez+=bite*.046
          wx+=.066*bite
          wy+=.193*bite
          wz-=.059*bite
          place(props.utensil,wx,wy,wz,.245-.647*bite,.65+2.06*bite)
        }
      } else if(read) {
        ey=.861
        ez=.304
        wx=s*(.121+.034*sin(t*1.12))
        wy=.888
        wz=.53+.018*sin(t*.93)
      } else {
        ey=.875
        ez=.218
        wy=.862
        wz=.473+.022*sin(t*1.51)
        if(s<0){
          ex-=raise*.072
          ey+=raise*.245
          wx-=raise*.135
          wy+=raise*.548
          wz-=raise*.313
        }
      }
      link(s*.171,sy,sz,ex,ey,ez,.122,col)
      link(ex,ey,ez,wx,wy,wz,.096,col)
      offset.compose(point.set(wx,wy,wz),rot.identity(),extent.set(.073,.069,.108)).premultiply(transform)
      put(hand,offset,skin)
    }
  }
  function update(dt,camera){
    if(!group.visible)return
    elapsed+=Math.max(0,Math.min(dt,.16))
    for(const m of bins)m.count=0
    clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    frustum.setFromProjectionMatrix(clip)
    const {x,y,z}=camera.position
    for(const room of rooms) {
      const [a,b]=room.site?room.site.local(x,z):[x,z]
      if(Math.abs(a-room.x)>30||Math.abs(b-room.z)>32||Math.abs(y-room.floor*u)>6.4)continue
      for(const a of room.actors){
        bounds.center.copy(a.center)
        if(a.center.distanceToSquared(camera.position)>27*27||!frustum.intersectsSphere(bounds))continue
        person(a)
      }
    }
    for(const m of bins){
      m.visible=m.count>0
      if(!m.visible)continue
      for(const attribute of [m.instanceMatrix,m.instanceColor])if(attribute){
        attribute.clearUpdateRanges()
        attribute.addUpdateRange(0,m.count*attribute.itemSize)
        attribute.needsUpdate=true
      }
    }
  }
  return {group,update}
}
