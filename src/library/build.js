import {canvasMap} from '../kit.js'
import {fitParts,METRES} from '../scale.js'
import {buildTerrace,terracePaving} from './terrace.js'
import {buildLakeWalk} from './walk.js'
import {buildColonnadeBay,column} from './colonnade.js'
import {floorHeight as level,floors,axis,towerHeight,towerPoint,towerScale,towerTurn,wingPlan,signReturnX,signReturnZ} from './layout.js'
import {buildHall} from './hall.js'
import {buildRoof} from './roof.js'
import {buildPlazaStairs} from './stairs.js'
import {buildFlank,sideTower} from './flank.js'
import * as THREE from 'three'

// The centre of the lake elevation is (0, 0). The plaza is on the negative Z side.
// The flared plan uses a separate radius for the outer (plaza) row of bays.
const silver = '#c5d0d1', trim = '#80929d', porcelain = '#e3e3dc', bronze = '#ab7641'
const ink = '#2f424c', granite = '#8e958f', oak = '#ae7b48'
const darkOak = '#68412b', birch = '#e2b77c', chalk = '#fff4d7'

function finish(w, h, draw, fallback, luminous = 0) {
  if (typeof document === 'undefined') return new THREE.MeshStandardMaterial({color:fallback})
  const map=canvasMap(w,h,draw)
  return new THREE.MeshStandardMaterial({
    map, roughness: .72, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: luminous
  })
}

// Glazing has a shadowed head, sky reflections, partly closed blinds and a fine frame.
// They share a small set of atlases so the whole envelope can be batched.
export function glazing(seed) {
  return finish(512, 384, c => {
    const g = c.createLinearGradient(0, 0, 0, 384)
    g.addColorStop(0, '#31424e')
    g.addColorStop(.18, ['#637477','#6b8492','#80959e','#5e809e'][seed])
    g.addColorStop(.6, ['#77817e','#94a4a7','#b0b8b5','#83a5b7'][seed])
    g.addColorStop(1, ['#364649','#586972','#788787','#678490'][seed])
    c.fillStyle = g
    c.fillRect(0, 0, 512, 384)
    // Eave shadow behind the mullions.
    c.fillStyle='#263d4c38'
    c.fillRect(0,0,512,52)
    for (let i = 0; i < 4; i++) {
      const x = i*128
      const blind = [0,72,302,0,206,256,0,115,0,298,243,0,0,48,0,0][seed*4+i]
      c.fillStyle = ['#e3eeff18','#172b3933','#b3daf121','#29303916'][(i+seed)%4]
      c.fillRect(x,0,128,384)
      c.fillStyle = seed<2?'#dbc8a693':'#e4ded28c'
      c.fillRect(x,0,128,blind)
      c.fillStyle = '#52606435'
      for(let u=6;u<128;u+=12)c.fillRect(x+u,0,4,blind)
      if((seed===1&&i===2)||(seed===2&&i===0)||(seed===0&&i===3)){
        c.fillStyle='#203139';c.fillRect(x,176,128,111)
        c.fillStyle='#82979b';c.fillRect(x,176,128,72)
        c.fillStyle='#d4e1e4';c.fillRect(x,247,128,4)
      }
    }
    for(const shift of [0,2]){
      c.fillStyle=shift?'#d5d9d3':'#384b52'
      const width=shift?3:7
      for(let x=0;x<512;x+=128)c.fillRect(x+shift,0,width,384)
      for(const y of [69,174,285])c.fillRect(0,y+shift,512,width)
    }
  },'#799298',.11)
}

function books(seed) {
  const colors = ['#a54c35','#3c7376','#be8d4f','#dbd6c0','#e0d9c9','#204257','#784657','#698693','#b5b8aa']
  let n = seed+14
  const rnd = () => (n = (n*16807)%2147483647) / 2147483647
  return finish(1024,128,c=>{
    c.fillStyle = '#2a1e17'
    c.fillRect(0,0,1024,128)
    for(let x=0; x < 1024;) {
      const height = Math.round(90 + rnd()*36), width = Math.round(8+rnd()*15)
      c.fillStyle = colors[Math.floor(rnd()*colors.length)]
      c.fillRect(x,128-height,width-1,height)
      c.fillStyle = '#ffffff55'
      c.fillRect(x+1,128-height,1,height)
      c.fillStyle = '#e9d3a8'
      c.fillRect(x,133-height,width-1,2)
      c.fillStyle = '#faf4df'
      c.fillRect(x+1,108,width-3,11)
      c.fillStyle = '#23292b99'
      c.fillRect(x+2,112,width-5,1)
      c.fillStyle = rnd()>.4?'#2a1c21af':'#f8f3e8'
      for(let j=0;j<7;j++) c.fillRect(x+3,145-height+j*5,width-6,2+rnd())
      x+=width
    }
  },darkOak,.09)
}

// Panel coordinates read left-to-right from the lake, starting at the parapet.
// Each entry is [column, row, width, height]. The two lower right openings are
// obscured by trees, so keep their approximate positions on the new grid.
const leftOpenings=[
  [2,7,2,2], [7,10,1,4], [5,22,2,1], [6,23,1,1],
  [2,28,1,3], [3,30,1,1], [9,31,1,2], [3,36,3,1], [6,41,1,3]
]
const rightOpenings=[
  [2,7,2,2], [6,11,1,4], [4,19,2,1], [5,20,1,1],
  [2,25,1,3], [3,27,1,1], [7,34,2,2], [7,41,2,2]
]

function buildTower({box:B,cylinder:C,block,group,mat},s,glass,balustrade){
  const first=group.children.length
  const top=towerHeight,rows=46,cols=10,dx=.54,dy=top/rows
  const openings=s<0?leftOpenings:rightOpenings
  const x0=s*59.95-cols*dx/2
  const stone=['#c5cbd0','#c2c8ca','#bfc5c7','#c4cace','#c3c8cb']
  const joint='#a6acac',shadow='#45525a',pale='#d9d8cf'
  block(...towerPoint(s,58.65,16.3),8.2*towerScale,12.8,s*towerTurn)
  // Keep solid returns around the openings. Elsewhere a shared sheet of
  // coloured quads preserves the panel joints without hundreds of hidden boxes.
  B(s*59.95,top/2,22.16,5.6,top,.16,joint)
  for(const edge of [-1,1])B(s*59.95+edge*2.75,top/2,22.47,.1,top,.46,stone[2])
  const positions=[],colors=[],indices=[]
  const open=(i,j)=>openings.some(([x,y,w,h])=>i>=x&&i<x+w&&j>=y&&j<y+h)
  for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
    if(open(col,row))continue
    const color=stone[(col*7+row*13+col*row)%stone.length]
    const x=col*dx,y=top-row*dy
    if(!row||row===rows-1||open(col-1,row)||open(col+1,row)||open(col,row-1)||open(col,row+1)){
      B(x0+x+dx/2,y-dy/2,22.47,dx-.022,dy-.032,.46,color)
      continue
    }
    const i=positions.length/3,l=x+.003,r=x+dx-.003,t=y-.009,b=y-dy+.009
    positions.push(l,b,0, r,b,0, r,t,0, l,t,0)
    const tint=mat(color).color
    for(let j=0;j<4;j++)tint.toArray(colors,colors.length)
    indices.push(i,i+1,i+2,i,i+2,i+3)
  }
  const panels=new THREE.BufferGeometry()
  panels.setAttribute('position',new THREE.Float32BufferAttribute(positions,3))
  panels.setAttribute('color',new THREE.Float32BufferAttribute(colors,3))
  panels.setIndex(indices)
  panels.computeVertexNormals()
  const facade=new THREE.Mesh(panels,mat(joint))
  facade.position.set(x0,0,22.7)
  group.add(facade)
  for(const [x,y,w,h] of openings){
    const cx=x0+(x+w/2)*dx,cy=top-(y+h/2)*dy
    B(cx,cy,22.26,w*dx,h*dy,.04,'#23343f')
    B(cx,cy,22.287,w*dx-.065,h*dy-.09,.018,'#465965')
    for(let i=x;i<x+w;i++){
      const continues=openings.some(([u,v,width])=>v===y+h&&i>=u&&i<u+width)
      if(!continues)B(x0+(i+.5)*dx,cy-h*dy/2+.024,22.47,dx,.05,.42,'#899597')
    }
  }

  // Recessed stair core and the two ribs either side of the landings.
  const height=top-(s>0?4.15:3.75)
  // Carry the dark roof finish above the intersecting wall and rib heads.
  const coreTop=height+.12
  B(s>0?58.36:-58.57,coreTop/2,15.3,s>0?7.06:7.48,coreTop,10.8,shadow)
  if(s>0)B(59.2,height/2,21.34,3.94,height,1.48,'#707c82')
  else B(-59.95,height/2,21.36,5.44,height,1.44,'#707c82')
  const endWall=s<0?17.66:20.58
  const length=endWall-9.9,mid=9.9+length/2
  B(54.75*s,height/2,mid,.4,height,length,pale)
  for(let i=1;i<21;i++)B(54.55*s,height*i/21,mid,.024,.026,length,'#a6a8a5')
  for(let i=1;i<length;i++)B(54.55*s,height/2,9.9+i,.026,height,.014,'#acafaa')
  B(55.32*s,height/2,19.67,1.05,height,1.55,'#c3c6c3')
  B(55.19*s,(height-.08)/2,20.58,.82,height-.08,.44,pale)
  B(55.38*s,height/2,20.83,.075,height,.09,trim)
  if(s<0)for(let i=0;i<7;i++){
    const y=height*i/7
    B(54.84*s,y+.69,18.28,.65,1.38,1.34,pale)
    B(54.49*s,y+1.48,18.28,.06,.14,1.32,silver)
    B(54.49*s,y+1.75,18.28,.017,.42,1.24,balustrade)
    B(54.49*s,y+1.98,18.28,.05,.055,1.32,trim)
    for(const z of [17.66,18.9])B(54.49*s,y+1.7,z,.05,.67,.05,trim)
  }
  for(const y of [4.65,top-8.6])B(56.25*s,y,21.2,2.1,.76,2.08,'#b5bab8')
  // Set the landings back from the edge of the wall. Only the two ties
  // reach through the vertical slot to the stone screen on the lake side.
  for(let i=0;i<7;i++){
    const y=i*height/7
    B(56.2*s,y+.91,20.815,1.86,1.82,.19,pale)
    B(56.2*s,y+.24,19.75,1.86,.48,2.1,pale)
    B(56.2*s,y+1.91,20.815,1.86,.07,.1,trim)
  }

  if(s>0)sideTower({B,C,glass,top,height})
  else oppositeSide({B,C,block,glass,pale,height,top})
  for(const part of group.children.slice(first)){
    const [x,z]=towerPoint(s,s*part.position.x,part.position.z)
    part.position.set(x,part.position.y,z)
    part.rotation.y=s*towerTurn
    part.scale.x*=towerScale
  }
}

function oppositeSide({B,C,block,glass,pale,height,top}){
  const s=-1
  // The opposite tower retains the narrow landing windows.
  for(const [z,d,x] of [[11.78,3.76,62.67],[19.25,5.69,62.75]]){
    B((x-.25)*s,height/2,z,.5,height,d,pale)
    for(let j=1;j<21;j++)B(x*s,height*j/21,z,.025,.027,d,'#9da4a4')
    for(let j=1;j<Math.round(d);j++)B(x*s,height/2,z+d*(j/Math.round(d)-.5),.027,height,.018,'#a7adad')
  }
  for(let i=0;i<5;i++){
    const y=4+i*7.7
    B(62.33*s,y,14.75,.06,1.85,1.75,glass[2])
    B(62.46*s,y-1,15.03,.35,.18,2.79,silver)
    B(62.37*s,y,14.75,.09,1.85,.055,trim)
  }
  B(62.56*s,height/2,16.19,.49,height,.3,silver)
  // Detached steel cap over a visible band of sky, carried by round posts.
  B(59.95*s,top-.65,8.51,5.6,1.3,10.12,'#bfc5c6')
  B(59.95*s,top-.65,22.18,5.6,1.3,.25,silver)
  for(const x of [57.42,62.48])B(x*s,top-.65,17.85,.54,1.3,8.56,silver)
  for(let i=1;i<=4;i++)B(59.95*s,top-.77,13.51+i*2.09,4.52,.97,.25,trim)
  for(let i=1;i<14;i++)B(57.15*s,top-.65,3.45+i*1.32,.015,1.3,.024,trim)
  for(const x of [57.45,62.42]){
    for(const z of [11,15.5,20.1])C(s*x,height+1.23,z,.17,.17,2.46,silver,12)
    B(x*s,(top-1.3)/2,3.8,.46,top-1.3,.49,trim)
    block(...towerPoint(s,x,3.8),.46*towerScale,.49,s*towerTurn)
  }
}

export function buildLibrary(kit) {
  const {group, box:B, cylinder:C, block, sign} = kit
  const glass = [0,1,2,3].map(glazing)
  for(const m of glass){m.name='幕墙';m.roughness=.21;m.metalness=.2;m.envMapIntensity=.9}
  const stacks = [0,1,2,3].map(books)
  const light = new THREE.MeshBasicMaterial({color:'#ffefc8'})
  const mist = new THREE.MeshStandardMaterial({
    name:'门厅玻璃',transparent:true, opacity:.17, color:'#a9d7e3', depthWrite:false, roughness:.24
  })
  const balustrade = new THREE.MeshStandardMaterial({
    color:'#8caca9',transparent:true,opacity:.3,depthWrite:false,side:THREE.DoubleSide,roughness:.17
  })
  const stainless = new THREE.MeshStandardMaterial({color:'#d3dbdf',metalness:.48,roughness:.32})
  const paving=terracePaving()
  paving.name='临湖铺装'
  balustrade.name='临湖栏板'
  stainless.name='临湖不锈钢'
  function ribbon(x0,z0,x1,z1) {
    const dx=x1-x0, dz=z1-z0, w=Math.hypot(dx,dz), yaw=-Math.atan2(dz,dx)
    const xy=(t,n)=>[x0+t*dx-n*dz/w,z0+t*dz+n*dx/w]
    function part(y,h,d,m,n=0,width=w,t=.5) {
      const [x,z]=xy(t,n)
      return B(x,y,z,width,h,d,m,yaw)
    }
    function barrier(n=0,thick=.2,width=w) {
      const [x,z]=xy(.5,n)
      block(x,z,width,thick,yaw)
    }
    return {xy,part,barrier,w}
  }
  function slab(points,y,h,m) {
    // Exact polygonal slabs keep the lake and plaza curves continuously joined.
    const shape = new THREE.Shape(points.map(([x,z])=>new THREE.Vector2(x,-z)))
    const geo = new THREE.ExtrudeGeometry(shape,{depth:h,bevelEnabled:false})
    geo.rotateX(-Math.PI/2)
    if(m===paving){
      const {position,uv}=geo.attributes
      for(let i=0;i<uv.count;i++)uv.setXY(i,position.getX(i)/4,position.getZ(i)/4)
    }
    const obj = new THREE.Mesh(geo,kit.mat(m))
    obj.position.y = y-h
    obj.castShadow = obj.receiveShadow = true
    group.add(obj)
  }
  function balconyEdge(edge,y){
    const count=Math.ceil(edge.w/.95)
    edge.part(y-.47,.94,.15,'#e5e4db')
    edge.part(y-.97,.052,.12,'#8c9698')
    edge.part(y-1.04,.09,.068,'#c0c4c3')
    edge.part(y+.048,.083,.09,trim)
    edge.part(y+.51,.89,.018,balustrade)
    edge.part(y+.99,.07,.08,stainless)
    edge.part(y+.94,.032,.042,ink)
    for(let i=0;i<=count;i++){
      edge.part(y+.49,.99,.045,stainless,0,.039,i/count)
      if(i>0&&i<count)edge.part(y-.47,.94,.16,'#b1b6b6',0,.013,i/count)
    }
  }
  function readingBalconies(s,front,offset){
    // Each projecting floor wraps the glass corner and returns to the stair wall.
    const [b,c]=front.slice(-2)
    const corner=[axis+s*39.85,27.24]
    const outer=towerPoint(s,54.69,15.06)
    const rim=[b,offset(b,3.39),corner,outer]
    const plan=[...rim,towerPoint(s,54.7,10.85),c]
    const sides=rim.slice(1).map((p,i)=>ribbon(...rim[i],...p))
    for(const [x,z] of [[39.9,26.54],[44.3,23.84]])column(kit,axis+s*x,z,stainless)
    for(let j=1;j<=5;j++){
      const y=floors[j]
      if(j===5){
        const tip=[axis+s*38.17,27.04]
        slab([offset(b,3),tip,outer,towerPoint(s,54.7,10.85),c,b],y,.98,porcelain)
        continue
      }
      slab(plan,y,.94,porcelain)
      slab(plan,y-.94,.14,'#afb3af')
      for(const side of sides)balconyEdge(side,y)
      // Small timber reading tables and paired chairs behind the glass.
      if(j>=4)continue
      // Stop short of the round column at the outer corner.
      for(const [i,seats] of [[1,[.25,.55,.8]],[2,[.14,.38,.63,.86]]]){
        const side=sides[i],depth=s*.84
        for(const t of seats){
          side.part(y+.65,.074,.54,'#ab7850',-depth,.69,t)
          side.part(y+.32,.64,.1,ink,-depth,.1,t)
          for(const dir of [-1,1]){
            const u=t+dir*.55/side.w
            side.part(y+.38,.085,.36,oak,-depth,.32,u)
            side.part(y+.6,.42,.38,'#9e6c49',-depth,.06,u+dir*.15/side.w)
            for(const leg of [-1,1])side.part(y+.18,.36,.04,ink,-depth+leg*.14,.04,u)
          }
        }
      }
    }
  }
  function face(side,bay,lake) {
    const {w,part}=side
    // Terminate the upper mullions and glass inside the terrace slab.
    const head=floors[5]-(lake?.15:0)
    for(let f=0; f<5;f++) {
      const band=floors[f],h=Math.min(floors[f+1],head)-band
      const glazingIndex=f===4?3:f===0?0:1+(f+bay)%2
      part(band+h/2,h,.32,glass[glazingIndex],-.14,w+.13)
      part(band+.25,.5,.46,porcelain,0,w+.09)
      part(band+.52,.07,.48,trim)
      part(band+h-.38,.11,.4,trim)
      if(lake&&f>0){
        for(let i=1;i<8;i++)if(i!==4)part(band+h/2,h,.11,silver,.075,.036,i/8)
        part(band+h-.19,.38,.48,porcelain,0,w+.09)
      }
    }
    part(head/2,head,.62,silver,0,.19,0)
    part(head/2,head,.48,porcelain,.02,.092)
  }
  function plazaBay({part,w},bay,count=5){
    // On the convex side the structural columns are behind the glass.
    // Thin vertical mullions cross the windows, leaving continuous spandrels.
    for(let f=0;f<count;f++){
      // The first bay turns inward behind the recessed entrance wing.
      if(!bay&&(f===1||f===2))continue
      // The first ground-floor window terminates inside the sign landing.
      const y=floors[f],h=floors[f+1]-y-(!bay&&!f?.12:0)
      part(y+h/2,h,.28,glass[f?3:0],-.13,w+.11)
      part(y+.37,.74,.38,'#acb7b9',-.075,w+.095)
      part(y+.81,.14,.34,trim,-.025,w+.095)
      part(y+h-.19,.38,.38,'#b9c1c2',-.074,w+.095)
      part(y+h-.45,.145,.31,trim,0,w+.095)
      for(let j=0;j<6;j++)part(y+h/2+.15,h-.94,.105,silver,.054,.041,j/6)
      if(f>0&&(bay+f)%3===0){
        const awning=part(y+1.53,1.21,.06,glass[1],.18,w/6-.03,.75)
        awning.rotation.order='YXZ';awning.rotation.x=-.3
      }
    }
  }
  for(const s of [-1,1]) {
    const {front,back,offset}=wingPlan(s)
    for(let i=0;i<front.length-1;i++) {
      const a=front[i], b=front[i+1], d=back[i], e=back[i+1]
      const lake = s>0?ribbon(...a,...b):ribbon(...b,...a)
      const plaza = s>0?ribbon(...e,...d):ribbon(...d,...e)
      face(lake,i,true)
      buildColonnadeBay(kit,{side:lake,bay:i,s,level,stainless,balustrade,offset,last:front.length-2})
      plazaBay(plaza,i,s>0&&i>=5?3:5)
      lake.barrier(-1.15,2.5,lake.w+.3)
      plaza.barrier(-1.15,2.5,plaza.w+.3)
      // Cut the landing out of the first bay along the sloping facade.
      const plan=[a,b,e]
      if(i===0){
        const x=s*signReturnX,z=d[1]+(e[1]-d[1])*(x-d[0])/(e[0]-d[0])
        plan.push([x,z],[x,signReturnZ],[d[0],signReturnZ])
      }else plan.push(d)
      slab(plan,level,.25,porcelain)
      slab([a,b,e,d],.1,.64,granite)
    }
    buildLakeWalk(kit,{s,front,offset,ribbon,slab,stainless,balustrade,paving})
    readingBalconies(s,front,offset)
    // Glazed end bays behind the service towers.
    const end=[back.at(-1),towerPoint(s,62.65,10.1),towerPoint(s,54.57,10.5),front.at(-1)]
    slab(end,.1,.64,granite)
    for(let i=1;i<end.length;i++){
      const edge=s>0?ribbon(...end[i-1],...end[i]):ribbon(...end[i],...end[i-1])
      edge.barrier(-.35,.84)
      if(s<0||i!==1)face(edge,i,i===3)
    }
  }
  buildRoof(kit,{ribbon,slab,glass,stainless})
  buildFlank(kit,{ribbon,slab,glass,stainless})

  buildPlazaStairs(kit,stainless)
  const TAU = Math.PI*2
  const stone = '#b8bab6'
  B(0,level/2-.32,-13.5,27,level+.1,27,granite)
  B(0,level-.135,-13.5,27,.27,27,'#d8d1bd')
  // Side boundaries and continuous floor trim.
  for(const s of [-1,1]) {
    block(s*12.78,-23.61,1.08,7.05)
    B(s*13.48,15.25,-10.5,.32,30.5,21,porcelain)
    block(s*13.48,-12,.32,24)
    B(s*13.28,level+.24,-10.5,.12,.48,21,darkOak)
    B(s*13.23,level+3.83,-10.5,.18,.36,21,oak)
    B(s*3.09,level+.006,-12,.078,.012,24,oak)
    for(let j=0;j<8;j++) B(s*8.12,level+.004,-1.5-j*2.98,10.1,.009,.019,'#a9a395')
  }
  buildHall(kit,{glass,balustrade,stainless,mist,light,ribbon,slab})
  // Suspended ceiling and warm reading lights.
  for(let i=0;i<7;i++) {
    const z=-1.5-i*3.26
    B(0,10.67,z,27,.36,.26,stone)
    for(let j=-2;j<=2;j++)B(5*j,10.78,z+1.12,3.32,.12,.14,light)
  }
  for(let i=-2;i<=2;i++) B(i*5,10.65,-10.5,.23,.39,21,stone)
  buildTerrace(kit,{level,ribbon,slab,glass,stainless,balustrade,paving})
  const furniture=group.children.length
  function shelving(s,z,i) {
    const x=12.75*s
    B(x,5.68,z,.8,2.96,3.74,darkOak)
    for(let j=0;j<6;j++) {
      B(x-.42*s,4.61+j*.419,z,.16,.38,3.54,stacks[(i+3*j)%4])
      B(x-.25*s,4.403+j*.419,z,.59,.052,3.65,oak)
    }
    for(const gap of [-1.81,0,1.81])B(x-.27*s,5.68,z+gap,.63,2.95,.066,oak)
    B(x-.18*s,6.98,z,.86,.2,3.74,oak)
    B(x-.18*s,7.17,z,.91,.12,3.74,birch)
    B(x-.635*s,7.07,z,.03,.044,3.44,light)
    block(x-.11*s,z,1.02,3.74)
  }
  function chair(x,z,d) {
    for(const side of [-1,1]) {
      B(x+side*.243,4.418,z,.047,.424,.45,ink)
      B(x+side*.243,4.85,z+d*.215,.047,.51,.055,ink)
    }
    B(x,4.657,z,.568,.083,.489,'#456568')
    B(x,4.98,z+d*.254,.584,.29,.083,birch)
  }
  function desk(x,z,i) {
    B(x,4.95,z,4.72,.087,1.62,birch)
    B(x,4.872,z,4.62,.104,1.52,oak)
    for(const s of [-1,1]) {
      B(x+s*2.17,4.54,z,.125,.68,1.43,ink)
      B(x+s*1.56,5.224,z,.058,.48,.058,ink)
      B(x+s*1.56,7.9,z,.025,1.85,.025,trim)
      for(const offset of [-1.435,0,1.435]) chair(x+offset,z+s*1.087,s)
    }
    B(x,5.44,z,3.73,.093,.193,ink)
    B(x,5.377,z,3.64,.047,.16,light)
    B(x,5.087,z,3.3,.19,.057,'#72817d')
    B(x,7.072,z,3.8,.17,.24,bronze)
    B(x,6.96,z,3.71,.055,.22,light)
    // Leave an open book and two bound volumes on the surface.
    const bx=x+(i%3-1)*1.47
    B(bx,5.005,z+.475,.51,.02,.337,'#7a4a36')
    for(const s of [-1,1]) B(bx+s*.121,5.023,z+.475,.23,.024,.31,chalk)
    B(bx-.48,5.034,z+.41,.22,.081,.326,'#456568',.16)
    B(bx-.48,5.106,z+.41,.24,.064,.33,'#a5583e',-.11)
    block(x,z,4.77/METRES,2.77/METRES)
  }
  for(let s of [-1,1]) {
    for(let i=0;i<5;i++) shelving(s,-2.78-3.86*i,i)
    for(let i=0;i<7;i++)for(const dx of [3.25,6.6,9.95]){
      const x=s*dx,z=-2.7-i*2.64,first=group.children.length
      desk(x,z,i+(s>0?1:0))
      fitParts(group,first,x,z)
    }
    const yaw=-s*Math.PI/2
    const title=s===1?'交 通 运 输   /   R A I L W A Y   E N G I N E E R I N G':'人 文 艺 术   /   A R T S   &   H U M A N I T I E S'
    sign(title,s*13.19,7.6,-10.5,9.4,.45,ink,null,yaw)
    for(const z of [-19.8,-1.29]) {
      const x=4.78*s
      C(x,4.56,z,.409,.284,.72,porcelain)
      C(x,4.925,z,.387,.374,.023,darkOak)
      block(x,z,.81,.81)
      for(let i=0;i<13;i++) {
        const angle=i*TAU/13
        const leaf=B(x+Math.sin(angle)*.246,5.34+.12*Math.cos(i*3),z+Math.cos(angle)*.246,.104,.95,.071,i%3?'#5e8154':'#385c48',angle)
        leaf.rotation.order='YXZ'
        leaf.rotation.x=.15+.62*(i%4)/4
      }
    }
  }
  // Rebase the existing room set without stretching desks or readers.
  for(const part of group.children.slice(furniture))part.position.y+=level-4.2
  for(const s of [-1,1])buildTower(kit,s,glass,balustrade)
}
