import {crest} from '../identity.js'
import {canvasMap} from '../kit.js'
import {fitParts,METRES} from '../scale.js'
import {buildTerrace,terracePaving} from './terrace.js'
import {buildLakeWalk} from './walk.js'
import {buildColonnadeBay,column} from './colonnade.js'
import {floorHeight as level,hallHalfWidth as half,high} from './layout.js'
import * as THREE from 'three'

// The centre of the lake elevation is (0, 0). The plaza is on the negative Z side.
// The flared plan uses a separate radius for the outer (plaza) row of bays.
const silver = '#c5d0d1', trim = '#80929d', porcelain = '#e3e3dc', bronze = '#ab7641'
const ink = '#2f424c', soffit = '#a3adb0', granite = '#8e958f', oak = '#ae7b48'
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
function glazing(seed) {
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
  const top=high(26.8),rows=46,cols=10,dx=.54,dy=top/rows
  const openings=s<0?leftOpenings:rightOpenings
  const x0=s*59.95-cols*dx/2
  const stone=['#c5cbd0','#c2c8ca','#bfc5c7','#c4cace','#c3c8cb']
  const joint='#a6acac',shadow='#45525a',pale='#d9d8cf'
  block(58.65*s,16.3,8.2,12.8)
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
  const height=top-2.6
  B(58.57*s,height/2,15.3,7.48,height,10.8,shadow)
  B(59.95*s,height/2,21.36,5.44,height,1.44,'#7b8588')
  B(54.75*s,height/2,13.78,.4,height,7.76,pale)
  for(let i=1;i<21;i++)B(54.55*s,height*i/21,13.78,.024,.026,7.76,'#a6a8a5')
  for(let i=1;i<8;i++)B(54.55*s,height/2,9.9+i*.97,.026,height,.014,'#acafaa')
  B(55.32*s,height/2,19.67,1.05,height,1.55,'#c3c6c3')
  B(55.19*s,height/2,20.58,.82,height,.44,pale)
  B(55.38*s,height/2,20.83,.075,height,.09,trim)
  for(let i=0;i<7;i++){
    const y=height*i/7
    B(54.84*s,y+.69,18.28,.65,1.38,1.34,pale)
    B(54.49*s,y+1.48,18.28,.06,.14,1.32,silver)
    B(54.49*s,y+1.75,18.28,.017,.42,1.24,balustrade)
    B(54.49*s,y+1.98,18.28,.05,.055,1.32,trim)
    for(const z of [17.66,18.9])B(54.49*s,y+1.7,z,.05,.67,.05,trim)
  }
  for(const y of [3.65,top-7.1])B(56.25*s,y,21.2,2.1,.6,2.08,'#b5bab8')

  // The outside elevation steps back into an uninterrupted strip of side lights.
  for(const [z,d,x] of [[11.78,3.76,62.67],[19.25,5.69,62.75]]){
    B((x-.25)*s,height/2,z,.5,height,d,pale)
    for(let j=1;j<21;j++)B(x*s,height*j/21,z,.025,.027,d,'#9da4a4')
    for(let j=1;j<Math.round(d);j++)B(x*s,height/2,z+d*(j/Math.round(d)-.5),.027,height,.018,'#a7adad')
  }
  for(let i=0;i<5;i++){
    const y=high(3.3+i*4.6)
    B(62.33*s,y,14.75,.06,1.85,1.75,glass[2])
    B(62.46*s,y-1,15.03,.35,.18,2.79,silver)
    B(62.37*s,y,14.75,.09,1.85,.055,trim)
  }
  B(62.56*s,height/2,16.19,.49,height,.3,silver)
  // Detached steel cap over a visible band of sky, carried by round posts.
  B(58.65*s,top-.49,12.78,8.22,.98,18.66,'#bfc5c6')
  B(58.65*s,top-1.02,12.8,8.14,.1,18.52,'#59646a')
  for(const x of [55.07,62.14]){
    for(const z of [11,15.5,20.1])C(s*x,height+.77,z,.17,.17,1.54,silver,12)
    B(x*s,(top-1.05)/2,3.8,.46,top-1.05,.49,trim)
  }
}

export function buildLibrary(kit) {
  const {group, box:B, cylinder:C, block, floor, sign} = kit
  const glass = [0,1,2,3].map(glazing)
  for(const m of glass){m.roughness=.21;m.metalness=.2;m.envMapIntensity=.9}
  const stacks = [0,1,2,3].map(books)
  const light = new THREE.MeshBasicMaterial({color:'#ffefc8'})
  const mist = new THREE.MeshStandardMaterial({
    transparent:true, opacity:.17, color:'#a9d7e3', depthWrite:false, roughness:.24
  })
  const balustrade = new THREE.MeshStandardMaterial({
    color:'#8caca9',transparent:true,opacity:.3,depthWrite:false,side:THREE.DoubleSide,roughness:.17
  })
  const stainless = new THREE.MeshStandardMaterial({color:'#d3dbdf',metalness:.48,roughness:.32})
  const paving=terracePaving()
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
    // Extrusions have baked vertices. Scale both faces like the adjacent boxes
    // so that the railing feet and furniture land exactly on the upper face.
    obj.position.y = y-h
    obj.scale.y = (high(y)-high(y-h))/h
    obj.castShadow = obj.receiveShadow = true
    group.add(obj)
  }
  function louver(side,y,h,width,depth=.78) {
    const bronzeTrim='#aa8458',blade='#d6b17c'
    side.part(y,h,.085,'#87755e',depth-.12,width)
    for(const dir of [-1,1]){
      const edge=.5+dir*(width-.08)/(2*side.w)
      side.part(y,h,depth,bronzeTrim,depth/2,.08,edge)
      side.part(y+dir*h/2,.09,depth,bronzeTrim,depth/2,width)
    }
    const rows=Math.round(h/.15)
    for(let j=0;j<rows;j++)side.part(y-h/2+(j+.5)*h/rows,.072,.18,blade,depth,width)
    for(const t of [-.25,0,.25])side.part(y,h,.08,bronzeTrim,depth+.03,.039,.5+t*width/side.w)
  }
  function balconyEdge(edge,y){
    const count=Math.ceil(edge.w/.95)
    edge.part(y-.3,.59,.15,'#e5e4db')
    edge.part(y-.62,.052,.12,'#8c9698')
    edge.part(y-.69,.09,.068,'#c0c4c3')
    edge.part(y+.048,.083,.09,trim)
    edge.part(y+.51,.89,.018,balustrade)
    edge.part(y+.99,.07,.08,stainless)
    edge.part(y+.94,.032,.042,ink)
    for(let i=0;i<=count;i++){
      edge.part(y+.49,.99,.045,stainless,0,.039,i/count)
      if(i>0&&i<count)edge.part(y-.3,.59,.16,'#b1b6b6',0,.013,i/count)
    }
  }
  function readingBalconies(s,front,offset){
    // One continuous slab follows the two curved bays and turns back to the
    // stair wall. The rails meet at the same corners as the fascia.
    const a=front[6],b=front[7],c=front[8]
    const rim=[a,offset(a,3.48),offset(b,3.48),[s*52.14,19.28],[s*54.6,16.74]]
    const plan=[...rim,[s*54.6,14.22],c,b]
    const sides=rim.slice(1).map((p,i)=>ribbon(...rim[i],...p))
    column(kit,51.5*s,18.04,stainless)
    column(kit,53.61*s,16.3,stainless)
    for(let j=1;j<=5;j++){
      const y=j*level
      slab(plan,y,.58,porcelain)
      slab(plan,y-.58,.093,'#afb3af')
      for(const side of sides){
        if(j===5)side.part(y-.28,.57,.16,porcelain)
        else balconyEdge(side,y)
      }
      // Small timber reading tables and paired chairs behind the glass.
      if(j>=4)continue
      // Stop short of the round column at the outer corner.
      for(const [i,seats] of [[1,[.25,.75]],[2,[.21,.53]],[3,[.5]]]){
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
  function face(side,bay,lake,sign) {
    const {w,part}=side
    for(let f=0; f<5;f++) {
      const band=f*level
      const glazingIndex=f===4?3:f===0?0:1+(f+bay)%2
      part(band+2.1,4.14,.32,glass[glazingIndex],-.14,w+.13)
      part(band+.23,.46,.46,porcelain,0,w+.09)
      part(band+.47,.07,.48,trim)
      part(band+3.82,.11,.4,trim)
      if(!lake) {
        part(band+3.45,.12,1.02,silver,.38)
        part(band+3.12,.065,.75,soffit,.38)
      }
    }
    part(10.5,21,.62,silver,0,.25,0)
    part(10.5,21,.48,porcelain,.02,.105)
    if(lake) {
      buildColonnadeBay(kit,{side,bay,s:sign,level,stainless,balustrade})
    } else if (bay%3===1) {
      part(10.5,21,1.42,porcelain,0,1.25,.09)
    }
    part(20.83,.58,1.08,porcelain,2.42,w+.12)
    part(21.06,.15,1.22,trim,2.47,w+.15)
    part(21.83,1.74,.44,porcelain,-1.25,.45)
    part(22.52,.42,.38,silver,-.84,w+.09)
  }
  for(const s of [-1,1]) {
    const front=[],back=[]
    const offset=([x,z],distance)=>{
      const slope=(Math.abs(x)-half)*.02
      const depth=distance/Math.hypot(1,slope)
      return [x-s*slope*depth,z+depth]
    }
    for(let i=0;i<=8;i++) {
      const dx=4.95*i, db=6.58*i
      front.push([s*(half+dx),dx*dx*.01])
      back.push([s*(half+db),db*db*.01-24])
    }
    for(let i=0;i<8;i++) {
      const a=front[i], b=front[i+1], d=back[i], e=back[i+1]
      const lake = s>0?ribbon(...a,...b):ribbon(...b,...a)
      const plaza = s>0?ribbon(...e,...d):ribbon(...d,...e)
      face(lake,i,true,s)
      // Set the clerestory back under a second, thinner roof on short posts.
      lake.part(21.75,1.5,.15,glass[1],-1.56)
      lake.part(20.46,.12,.34,'#858989',2.51)
      lake.part(22.63,.24,3.32,'#d1d1c6',-.1,lake.w+.13)
      lake.part(22.7,.2,.24,silver,1.55,lake.w+.13)
      lake.part(22.48,.07,.32,trim,1.42,lake.w+.1)
      const [px,pz]=lake.xy(.5,.98)
      C(px,21.77,pz,.17,.17,1.54,stainless,12)
      face(plaza,i,false,s)
      lake.barrier(-1.15,2.5,lake.w+.3)
      plaza.barrier(-1.15,2.5,plaza.w+.3)
      const joint=[offset(a,2.94),offset(b,2.94),offset(e,-2.94),offset(d,-2.94)]
      slab([a,b,e,d],level,.25,porcelain)
      slab([a,b,e,d],.1,.64,granite)
      slab(joint,21.04,.34,porcelain)
      slab([a,b,e,d],22.68,.3,silver)
    }
    buildLakeWalk(kit,{s,front,offset,ribbon,slab,stainless,balustrade,paving})
    readingBalconies(s,front,offset)
    // Glazed end bays behind the service towers.
    const end=s>0?ribbon(...back[8],...front[8]):ribbon(...front[8],...back[8])
    end.barrier(-.8,1.8)
    for(let i=0;i<5;i++) {
      const y=i*level
      for(let j=0;j<3;j++) end.part(y+2.1,4.2,.32,glass[(i+j)%4],-.14,end.w/3,(j+.5)/3)
      end.part(y+.18,.36,.72,porcelain,0,end.w+.1)
    }
    for(let i=0;i<4;i++)end.part(10.5,21,.45,silver,0,.24,i/3)
  }

  // Broad shallow steps with flush nosings and narrow planted side strips.
  const TAU = Math.PI*2, stairHalf = 11.5
  const stone = '#b8bab6'
  const nSteps = 30
  for(let i=0;i<nSteps;i++) {
    const y=level*(i+1)/nSteps, z=-39+(i+.5)*.4
    B(0,y/2-.09,z,23,y+.18,.4,stone)
    B(0,y-.045,z-.198,23,.065,.024,trim)
    for(const s of [-1,1]) {
      B(s*stairHalf,y/2+.13,z,.47,y+.39,.4,granite)
      if(i>2 && i<nSteps-2) {
        B(s*11.52,y+.51,z,.48,.35,.41,i%3?'#70804e':'#6a7952')
      }
    }
  }
  for (const s of [-1,1]) {
    block(s*stairHalf,-33,.47,12)
    B(s*12.7,2.06,-25.5,1.61,4.28,3,granite)
    block(s*12.7,-25.5,1.61,3)
    C(s*11.37,9.54,-25.68,.64,.64,19.08,porcelain,24)
    block(s*11.37,-25.68,1.25,1.25)
    B(s*12.4,10.9,-26.28,1.41,21.8,1.61,porcelain)
    block(s*12.4,-26.28,1.4,1.61)
    for(let i=0;i<16;i++) B(s*12.4,i*1.18+.65,-27.086,1.42,.024,.04,soffit)
    B(s*12.36,2,-22.65,2.24,4.25,2.73,granite)
  }
  // The plaza, main hall and belvedere form one uninterrupted floor.
  floor((x,z)=>{
    const a=Math.abs(x)
    if(a<=stairHalf && z>=-39 && z< -27)return level*(z+39)/12
    if(a<=half && z>=-27 && z<=0)return level
    return null
  })
  B(0,1.79,-13.5,27,4.31,27,granite)
  B(0,4.065,-13.5,27,.27,27,'#d8d1bd')
  // Side boundaries and continuous floor trim.
  for(const s of [-1,1]) {
    block(s*12.78,-23.61,1.08,7.05)
    B(s*13.48,10.44,-12,.32,20.92,24,porcelain)
    block(s*13.48,-12,.32,24)
    B(s*13.28,4.44,-10.5,.12,.48,21,darkOak)
    B(s*13.23,8.03,-10.5,.18,.36,21,oak)
    B(s*13.26,11.65,-10.5,.18,.27,21,oak)
    for(let i=0;i<8;i++)B(s*13.23,9.91,-1.4-i*2.61,.13,3.45,.12,soffit)
    B(s*3.09,4.206,-12,.078,.012,24,oak)
    for(let j=0;j<8;j++) B(s*8.12,4.204,-1.5-j*2.98,10.1,.009,.019,'#a9a395')
  }
  // The lake entrance sits in a tall opening. Clear centre aisle aligned with the stair.
  for(const z of [-21,0]) {
    const dir=z<0?-1:1
    const span=z<0?13.5:10
    const door=3.1
    for(const s of [-1,1]) {
      const w=span-door, x=s*(door+w/2)
      B(x,8.41,z,w,8.3,.054,mist).castShadow=false
      block(x,z,w,.18)
      B(x,4.3,z,w,.18,.22,silver)
      B(x,8.53,z,w,.16,.19,silver)
      const n=Math.round(w/1.86)
      for(let i=0;i<=n;i++)B(s*(door+w*i/n),8.41,z,.111,8.42,.33,silver)
      B(s*door,6.17,z,.22,3.95,.44,trim)
      B(s*door,5.45,z+dir*.26,.066,1.28,.11,ink)
    }
    B(0,8.25,z,6.2,.49,.45,trim)
    B(0,10.38,z,6.2,3.76,.33,glass[3])
    B(0,12.61,z,27,.54,.65,porcelain)
    for(let floorIndex=0; floorIndex<2; floorIndex++) {
      const y=12.75+floorIndex*4.2
      for(let i=-2;i<=2;i++) B(5.4*i,y+2.1,z,5.4,4.2,.31,glass[(floorIndex+i+4)%4])
      for(let j=-2.5;j<=2.5;j++) B(5.4*j,y+2.1,z,.19,4.2,.55,porcelain)
      B(0,y+.15,z,27,.35,.57,porcelain)
      B(0,y+.37,z,27,.08,.6,trim)
    }
  }
  // Recessed coffers over the entry, and a warm clerestory behind the shield.
  for(let x=-3;x<=3;x++)for(let j=0;j<3;j++){
    const z=-21.99-1.54*j
    B(3.36*x,12.343,z,3.14,.11,1.39,trim)
    B(3.36*x,12.279,z,2.97,.059,1.22,'#889393')
    B(3.36*x,12.243,z,2.66,.052,1.02,'#e3dfcd')
  }
  for(let x=-9;x<=9;x++){
    if(x===0)continue
    B(x*1.09,11.76,-21.512,1.02,.105,.083,light)
    B(x*1.09,10.69,-21.515,.036,2.87,.038,trim)
  }
  // Portal over the plaza-side canopy.
  B(0,15.54,-25.25,28.8,5.8,1.24,silver)
  B(0,16.77,-25.94,24.5,1.14,.19,glass[2])
  B(0,18.34,-25.97,28.85,.29,.33,trim)
  B(0,17.78,-26.94,28.85,1.12,.84,porcelain)
  B(0,15.6,-25.51,27.2,2.5,.86,silver)
  B(0,10.38,-21.48,2.09,3.95,.25,trim)
  const seal=new THREE.Mesh(new THREE.PlaneGeometry(1.98,3.21),crest())
  seal.position.set(0,10.38,-21.623);seal.rotation.y=Math.PI;group.add(seal)
  B(0,8.17,-21.39,17.9,.47,.3,ink)
  sign('西南交通大学图书馆',0,15.09,-25.993,13.5,1.47,'#203d54',null,Math.PI)
  sign('SOUTHWEST  JIAOTONG  UNIVERSITY   ·   LIBRARY',0,14.015,-25.993,11.8,.39,'#365463',null,Math.PI)
  sign('阅  读  大  厅     /     R E A D I N G   H A L L',0,8.17,-21.56,5.45,.32,chalk,null,Math.PI)
  for(const s of [-1,1]) {
    C(7.94*s,8.45,-22.59,.45,.45,8.5,porcelain,24)
    block(7.94*s,-22.59,.91,.91)
    C(7.94*s,12.43,-22.59,.49,.49,.28,silver,20)
    C(7.94*s,4.33,-22.59,.52,.52,.26,trim,20)
    B(s*8.05,10.45,-21.4,9.9,4.12,.12,glass[s+1])
    B(s*11.8,10.12,.01,3.4,12,.45,porcelain)
    B(s*11.8,2.05,.01,3.4,4.11,.45,granite)
    block(s*11.8,.03,3.4,.6)
    const shade=ribbon(s*11.8-1.74,.1,s*11.8+1.74,.1)
    louver(shade,7.67,12.01,3.53)
    louver(shade,17.66,6.5,3.53)
    for(const y of [4.55,8.59,12.85,14.08])shade.part(y,.17,.23,porcelain,.88)
    B(s*9.92,10.1,.69,.37,20.2,.53,porcelain)
    // Pale stone returns frame the recessed lake entrance and upper gallery.
    B(s*10.1,8.84,1.45,.49,9.42,2.72,porcelain)
    for(let j=1;j<9;j++)B(s*10.1,4.2+j,2.814,.488,.021,.015,'#abaea8')
    C(s*9.47,10.37,2.17,.36,.36,20.74,silver,20)
    block(s*9.47,2.17,.73,.73)
  }
  B(0,13.54,1.49,20.75,.53,2.71,porcelain)
  B(0,13.23,1.51,20.21,.09,2.63,trim)
  B(0,8.26,1.04,19.84,.53,2.05,'#b8b8ad')
  B(0,7.95,1.01,19.84,.12,2.07,'#636861')
  B(0,8.99,1.94,19.84,.91,.016,balustrade)
  B(0,9.46,1.94,19.84,.057,.06,stainless)
  for(let i=-10;i<=10;i++){
    B(i*.95,8.98,1.94,.039,.96,.042,trim)
    B(i*.95,13.54,2.85,.015,.51,.016,'#b7b9b8')
  }
  sign('图  书  馆',0,15.44,.35,5.8,1.5,'#fff2cd')
  sign('S W J T U    L I B R A R Y',0,14.41,.35,5.78,.34,chalk)
  // Continuous roof, thin floating cap and two glazed clerestories.
  B(0,20.95,-11.95,27,.43,29.71,porcelain)
  B(0,21.07,2.97,27.44,.2,.34,trim)
  B(0,20.96,-26.98,27.44,.69,.52,silver)
  B(0,21.84,-12.11,22.52,1.37,20.99,glass[3])
  B(0,22.55,-11.85,27.25,.43,24.78,silver)
  for(const s of [-1,1]) {
    B(8.45*s,23,-11.75,4.33,.58,13.56,soffit)
    B(8.45*s,23.31,-11.75,4.07,.08,13.13,glass[2])
    for(let j=0;j<7;j++)B(8.45*s,23.41,-17.84+2.04*j,4.16,.12,.12,silver)
  }
  // Suspended ceiling and warm reading lights.
  B(0,12.64,-13.1,27,.48,26.2,porcelain)
  for(let i=0;i<8;i++) {
    const z=-1.5-i*3.26
    B(0,12.23,z-1.52,27,.36,.26,stone)
    for(let j=-2;j<=2;j++)B(5*j,12.34,z+1.12,3.32,.12,.14,light)
  }
  for(let i=-2;i<=2;i++) B(i*5,12.21,-13.09,.23,.39,26.18,stone)
  buildTerrace(kit,{level,ribbon,slab,glass,stainless,balustrade,paving})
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
      B(x+s*1.56,9.64,z,.025,5.57,.025,trim)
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
  // Keep reader, stairs and handrails at human height. Raise upper glazing,
  // roof plant and parapets to match the proportions of the lakeside photograph.
  for(const mesh of group.children){
    const {y}=mesh.position,{type,parameters}=mesh.geometry
    // Only upright parts span their local height along the building's Y axis.
    if((type==='BoxGeometry'||type==='CylinderGeometry')&&!mesh.rotation.x&&!mesh.rotation.z){
      const halfHeight=parameters.height*mesh.scale.y/2
      const top=high(y+halfHeight),bottom=high(y-halfHeight)
      mesh.position.y=(top+bottom)/2
      mesh.scale.y=(top-bottom)/parameters.height
    }else mesh.position.y=high(y)
  }
  // Tile courses stay uniform across the change in floor scale at the hall.
  for(const s of [-1,1])buildTower(kit,s,glass,balustrade)
}
